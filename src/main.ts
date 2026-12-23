import type { AgentWorkflowCheckpoint } from "@future-agi/omega-core";
import { Store } from "./store.ts";
import { buildGraph } from "./graph.ts";
import { createTools } from "./tools.ts";
import { locked } from "./lock.ts";

async function runCycle(dir: string, cycle: number): Promise<void> {
  const store = new Store(dir);
  const checkpoint = store.read<AgentWorkflowCheckpoint>("checkpoint.json");

  if (checkpoint?.phase === "finished") return;

  process.env["OMEGA_TOOL_JOURNAL_DIR"] = dir;
  const { runner, workflow } = buildGraph(
    createTools(store, cycle),
    (cp, runId) => {
      store.write("checkpoint.json", cp);
      store.event("checkpoint", {
        runId,
        phase: cp.phase,
        step: cp.superstep,
        completed: cp.completedNodeIds,
        next: cp.nextNodeIds,
      });
    },
  );

  const input = checkpoint ? checkpoint.state["input"] : { cycle };
  if (input === undefined) throw new Error("Missing checkpoint input");
  if (checkpoint) store.event("resume", { next: checkpoint.nextNodeIds });
  const result = checkpoint
    ? await runner.resume(workflow, { input }, { checkpoint })
    : await runner.run(workflow, { input });
  if (result.status !== "succeeded") {
    store.write("failure.json", result);
    throw new Error("Cycle failed with status " + result.status);
  }
}

async function shift(root: Store, overnight: boolean): Promise<void> {
  const start = performance.now();
  const cursor = root.read<{ cycle: number; done: boolean }>("cursor.json");
  if (cursor?.done) return;
  let cycle = cursor?.cycle ?? 1;
  root.event("boot", { cycle, overnight });
  const heartbeat = setInterval(() => {
    root.event("heartbeat", { cycle, elapsedMs: performance.now() - start });
  }, 60_000);
  heartbeat.unref();
  let done = false;
  do {
    await runCycle(root.dir + "/" + cycle, cycle);
    const elapsedMs = performance.now() - start;
    root.event("cycle_complete", { cycle, elapsedMs });
    done = !overnight || elapsedMs >= 6 * 60 * 60 * 1000;
    cycle++;
    root.write("cursor.json", { cycle, done });
  } while (!done);
  clearInterval(heartbeat);
  root.event("end", { elapsedMs: performance.now() - start });
}

const [id, mode, ...extra] = process.argv.slice(2);
if (
  !id ||
  !/^[a-z0-9][a-z0-9-]{0,39}$/.test(id) ||
  (mode !== undefined && mode !== "--shift") ||
  extra.length
) {
  throw new Error("Usage: node src/main.ts run-id [--shift]");
}

const root = new Store("runs/" + id);
await locked(root.dir, async () => {
  const overnight = mode === "--shift";
  const config = root.read<{ overnight: boolean }>("config.json");
  if (config && config.overnight !== overnight)
    throw new Error("Run mode mismatch");
  if (!config) root.write("config.json", { overnight });
  await shift(root, overnight);
});
