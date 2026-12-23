import type { Store } from "./store.ts";
import type { Trial } from "./trials.ts";
import * as fs from "node:fs";
import * as path from "node:path";

export function writeReport(
  store: Store,
  cycle: number,
  before: Trial[],
  after: Trial[],
  control: Trial[],
  verified: boolean,
  note: string,
): void {
  const storeDir = store.dir;
  const reportPath = path.join(storeDir, "QA.md");

  const beforePass = before.filter((t) => t.passed).length;
  const beforeFail = before.filter((t) => !t.passed).length;
  const afterPass = after.filter((t) => t.passed).length;
  const afterFail = after.filter((t) => !t.passed).length;
  const beforeTotal = before.length;
  const afterTotal = after.length;
  const controlTotal = control.length;

  const beforePct =
    beforeTotal > 0 ? ((beforePass / beforeTotal) * 100).toFixed(1) : "0.0";
  const afterPct =
    afterTotal > 0 ? ((afterPass / afterTotal) * 100).toFixed(1) : "0.0";

  const mutationDetected = control.filter(
    (t) => t.broken && !t.passed && t.wrongAmount,
  ).length;
  const failingTrial = before.find((t) => !t.passed);

  let content = `# FlakeShift · QA handoff\n\n`;
  content += `**${verified ? "Candidate verified, pending human review" : "Hold for investigation"}**\n\n`;
  content += `Cycle ${cycle} · ${new Date().toISOString()} · No merge performed\n\n`;

  content += `## Measurements\n\n`;
  content += `- Before — ${beforePct}% passed (${beforePass}/${beforeTotal}), ${beforeFail} failed\n`;
  content += afterTotal
    ? `- After — ${afterPct}% passed (${afterPass}/${afterTotal}), ${afterFail} failed\n`
    : "- After — no approved change to run\n";
  content += controlTotal
    ? `- Negative control — ${mutationDetected}/${controlTotal} one-euro overcharges caught by the amount assertion\n\n`
    : "- Negative control — not run\n\n";

  content += `## Failure timeline\n\n`;
  if (failingTrial) {
    content += `[${failingTrial.name}](${failingTrial.trace}) · browser clock in milliseconds\n\n`;
    content += failingTrial.events.map((e) => "    " + e).join("\n") + "\n\n";
    content +=
      failingTrial.error
        .split("\n")
        .map((e) => "    " + e)
        .join("\n") + "\n\n";
  } else {
    content += `No failing baseline trial observed.\n\n`;
  }

  content += `## Omega Reporter · human review\n\n`;
  content += reviewAction(note, verified) + "\n\n";

  content += `## Trial Details\n\n`;
  content += `| Trial Name | Trace ZIP | Delay (ms) | Quantity | Observed | Duration (ms) |\n`;
  content += `|------------|-----------|------------|----------|----------|---------------|\n`;

  const allTrials = [...before, ...after, ...control];
  for (const trial of allTrials) {
    const traceLink = trial.trace;
    content += `| ${trial.name} | [${traceLink}](${traceLink}) | ${trial.delay} | ${trial.quantity} | ${trial.passed ? "Pass" : "Fail"} | ${trial.elapsedMs} |\n`;
  }

  content += `\n---\n`;
  content += `Independent SonarQube Cloud Quality Gate verification required before merge.\n`;
  if (fs.existsSync(path.join(storeDir, "candidate.ts")))
    content += `
[Review the candidate](./candidate.ts)\n`;

  fs.writeFileSync(reportPath, content);
}

// The model can prioritize a review action. It cannot supply counts or promote a failed repair.
export function reviewAction(note: string, verified: boolean) {
  const action = note.trim();
  if (verified && action === "REVIEW_PATCH")
    return "Review the single receipt wait against the original test. Confirm the three assertions remain unchanged.";
  if (action === "CHECK_CONTROL")
    return "Inspect the overcharge controls. Both must fail on the total amount.";
  return "Inspect the payment, assertion and receipt order in the browser trace before deciding on a change.";
}
