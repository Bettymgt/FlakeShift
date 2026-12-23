import { once } from "node:events";
import { createInterface } from "node:readline";
import { createHash } from "node:crypto";
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const workspaceRoot = join(__dirname, "..");

test("SIGKILL and resume workflow", async () => {
  const workflowId = `crash-${Date.now()}`;
  const runsDir = join(workspaceRoot, "runs", workflowId);
  const started = new Date().toISOString();
  console.log(started, "crash test", workflowId);
  // Start the Omega workflow
  const mainTsPath = join(workspaceRoot, "src", "main.ts");
  const child = spawn(process.execPath, [mainTsPath, workflowId], {
    stdio: ["ignore", "pipe", "inherit"],
  });

  child.stdout.pipe(process.stdout);
  const rl = createInterface({ input: child.stdout });
  rl.on("line", (line) => {
    const event = JSON.parse(line);
    if (event.kind === "checkpoint" && event.next.includes("diagnostician")) {
      setTimeout(() => {
        console.log(new Date().toISOString(), "SIGKILL", child.pid);
        child.kill("SIGKILL");
      }, 350);
    }
  });
  const [, signal] = await once(child, "exit");
  assert.strictEqual(signal, "SIGKILL", "Expected SIGKILL signal");
  const killed = new Date().toISOString();
  // Wait for checkpoint.json to be created
  const checkpointPath = join(runsDir, "1", "checkpoint.json");
  assert.ok(existsSync(checkpointPath), "checkpoint.json should exist");

  const checkpointJson = JSON.parse(readFileSync(checkpointPath, "utf-8"));
  assert.ok(
    checkpointJson.nextNodeIds?.includes("diagnostician"),
    "checkpoint should include diagnostician in nextNodeIds",
  );

  const digest = () =>
    createHash("sha256")
      .update(readFileSync(join(runsDir, "1", "baseline.json")))
      .digest("hex");
  const before = digest();
  writeFileSync(
    join(runsDir, "at-interruption.json"),
    JSON.stringify(checkpointJson, null, 2),
  );
  const resumeChild = spawn(process.execPath, [mainTsPath, workflowId], {
    stdio: "inherit",
  });
  const [code] = await once(resumeChild, "exit");
  assert.strictEqual(code, 0, "Resume should exit with code 0");
  assert.strictEqual(digest(), before);
  // Wait for events.jsonl to be created
  const eventsPath = join(runsDir, "1", "events.jsonl");
  assert.ok(existsSync(eventsPath), "events.jsonl should exist");

  const eventsContent = readFileSync(eventsPath, "utf-8");
  const events = eventsContent.split("\n").filter((line) => line.trim());
  const resumes = events.filter((e) => JSON.parse(e).kind === "resume");
  assert.strictEqual(resumes.length, 1);
  assert.deepEqual(JSON.parse(resumes[0] ?? "{}").next, ["diagnostician"]);
  assert.equal(
    events.filter(
      (e) =>
        JSON.parse(e).kind === "checkpoint" &&
        JSON.parse(e).step === 2 &&
        JSON.parse(e).phase === "after_superstep",
    ).length,
    1,
  );
  // Check for done events for baseline, patch, checks, report
  const doneEvents = events.filter((e) => JSON.parse(e).kind === "done");
  assert.equal(doneEvents.length, 23);
  assert.equal(new Set(doneEvents.map((e) => JSON.parse(e).name)).size, 23);
  const expectedNames = ["baseline", "patch", "checks", "report"];

  for (const name of expectedNames) {
    const nameEvents = doneEvents.filter((e) => JSON.parse(e).name === name);
    assert.strictEqual(
      nameEvents.length,
      1,
      `Should have exactly one done event for ${name}`,
    );
  }

  // Check checks.json
  const checksPath = join(runsDir, "1", "checks.json");
  assert.ok(existsSync(checksPath), "checks.json should exist");

  const checksJson = JSON.parse(readFileSync(checksPath, "utf-8"));
  assert.ok(checksJson.verified, "checks should be verified");
  const evidence = {
    started,
    killed,
    ended: new Date().toISOString(),
    signal,
    first: child.pid,
    resumed: resumeChild.pid,
    code,
    next: checkpointJson.nextNodeIds,
    baselineSHA256: before,
    completed: doneEvents.map((e) => JSON.parse(e).name),
  };
  writeFileSync(
    join(runsDir, "recovery.json"),
    JSON.stringify(evidence, null, 2),
  );
  console.log(JSON.stringify(evidence));
});
