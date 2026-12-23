import { tool, ToolRegistry } from "@future-agi/omega-core";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import type { Store } from "./store.ts";
import { type Trial, trials } from "./trials.ts";
import { checkout } from "./checkout.ts";
import { repair, guard } from "./repair.ts";
import { writeReport } from "./report.ts";

export function createTools(store: Store, cycle: number) {
  const tools = new ToolRegistry();

  tools.register(
    tool({
      name: "baseline",
      description: "Run baseline trials against current checkout",
      annotations: { idempotent: true },
      inputSchema: {},
      execute: () => store.once("baseline", () => investigate(store, cycle)),
    }),
  );

  tools.register(
    tool({
      name: "patch",
      description: "Apply repair advice and validate",
      annotations: { idempotent: true },
      inputSchema: { advice: "string" },
      execute: ({ advice }) =>
        store.once("patch", async () => {
          const baselineResult = store.read<{ mixed: boolean }>(
            "baseline.json",
          );
          if (!baselineResult?.mixed) {
            return { accepted: false, summary: "No mixed state to patch" };
          }
          return repair(store, agentText(advice));
        }),
    }),
  );

  tools.register(
    tool({
      name: "checks",
      description: "Validate patch against guard and run trials",
      annotations: { idempotent: true },
      inputSchema: {},
      execute: () => store.once("checks", () => verify(store, cycle)),
    }),
  );

  tools.register(
    tool({
      name: "report",
      description: "Generate final report with note",
      annotations: { idempotent: true },
      inputSchema: { note: "string" },
      execute: ({ note }) =>
        store.once("report", async () => {
          const baselineResult = store.read<{ before: Trial[] }>(
            "baseline.json",
          );
          const checksResult =
            store.read<Awaited<ReturnType<typeof verify>>>("checks.json");
          if (!baselineResult || !checksResult)
            throw new Error("Missing QA evidence");
          writeReport(
            store,
            cycle,
            baselineResult.before,
            checksResult.after,
            checksResult.control,
            checksResult.verified,
            agentText(note),
          );
          return {
            summary: checksResult.summary,
            verified: checksResult.verified,
          };
        }),
    }),
  );

  return tools;
}

function hasMixed(trials: Trial[]) {
  return trials.some((t) => t.passed) && trials.some((t) => !t.passed);
}

async function verify(store: Store, cycle: number) {
  const patch = store.read<{ accepted: boolean }>("patch.json");
  if (!patch?.accepted) {
    return {
      verified: false,
      after: [],
      control: [],
      summary: "No valid patch. Hold for review.",
    };
  }
  const path = join(store.dir, "candidate.ts");
  if (
    !guard(readFileSync("src/checkout.ts", "utf8"), readFileSync(path, "utf8"))
  ) {
    throw new Error(`Guard failed: ${path}`);
  }
  const { checkout } = await import(pathToFileURL(path).href);
  const after = await trials(store, cycle, "after", checkout);
  const control = await trials(store, cycle, "control", checkout);
  const afterPasses = after.filter((a) => a.passed);
  const controlFailures = control.filter((c) => !c.passed && c.wrongAmount);
  const verified =
    afterPasses.length === 11 &&
    controlFailures.length === 2 &&
    after.length === 11 &&
    control.length === 2;
  return {
    verified,
    after,
    control,
    summary: `verified=${verified}, assertions intact, ${afterPasses.length}/${after.length} passed after fix, ${controlFailures.length}/${control.length} wrong totals detected`,
  };
}
async function investigate(store: Store, cycle: number) {
  const before = await trials(store, cycle, "before", checkout);
  const mixed = hasMixed(before);
  let summary = `mixed=${mixed}, ${before.filter((t) => t.passed).length} of ${before.length} passed.`;
  if (mixed) {
    const passedTrial = before.find((t) => t.passed === true);
    const failedTrial = before.find((t) => t.passed === false);
    if (passedTrial && failedTrial) {
      summary += `
Pay then immediate #total text read without waiting for #receipt (browser clock in ms). Empty text is an immediate value mismatch, not a timeout.
Passing trace: ${passedTrial.trace}
Passing events: ${passedTrial.events.join(", ")}
Failing trace: ${failedTrial.trace}
Failing events: ${failedTrial.events.join(", ")}
Failing error: ${failedTrial.error}
`;
    }
  }
  return { before, mixed, summary };
}
function agentText(value: unknown): string {
  if (typeof value !== "string" || value.trim() === "") {
    throw new TypeError("agentText: value must be a non-empty string");
  }
  return value;
}
