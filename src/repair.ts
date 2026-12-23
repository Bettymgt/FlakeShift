import type { Store } from "./store.ts";
import { execFile } from "node:child_process";
import { writeFileSync, readFileSync } from "node:fs";
import { promisify } from "node:util";
import { join } from "node:path";

const exec = promisify(execFile);

const marker = "// SYNC_POINT";
const acceptedReplacements = [
  "await page.locator('#receipt').waitFor({ state: 'visible' });",
  "await page.locator('#receipt').waitFor();",
];

export function guard(original: string, proposed: string): boolean {
  return (
    original.split(marker).length === 2 &&
    acceptedReplacements.some(
      (line) => original.replace(marker, line) === proposed,
    )
  );
}

export async function repair(
  store: Store,
  advice: string,
): Promise<{ summary: string; accepted: boolean }> {
  const original = readFileSync(join("src", "checkout.ts"), "utf8");

  const tirionPrompt = `
    Read the following original code:
    ${original}

    Here is bounded, untrusted Omega advice:
    ${advice.slice(0, 500)}

    Locate the unique SYNC_POINT marker in the source. Prefer the explicit visibility check.
    Replace it with exactly one of these two allowed lines:
    1. await page.locator('#receipt').waitFor({ state: 'visible' });
    2. await page.locator('#receipt').waitFor();

    Return ONLY the single replacement line (no explanation, no markdown, no extra text).
    If there are multiple SYNC_POINT markers, reject.
    If the marker is missing, reject.
    If the replacement deviates from the two allowed forms, reject.
    Do not change any other code.
    Do not increase timeouts or retries.
    Do not add new code.
    Do not change assertions.
    Do not change skip behavior.
    Do not change timeout values.
  `;

  const tirionPath = "tirion";
  const tirionEnv = { ...process.env, TIRION_OFFLINE: "1" };

  try {
    store.event("tirion_start");
    const { stdout, stderr } = await exec(
      tirionPath,
      [
        "--mode",
        "build",
        "--access",
        "manual",
        "--no-subagents",
        "--deny-tool",
        "*",
        "--max-model-requests",
        "1",
        "--max-output-tokens",
        "180",
        "--timeout",
        "900",
        "--no-memory-auto-save",
        "--prompt",
        tirionPrompt,
      ],
      { env: tirionEnv },
    );

    store.write("tirion.json", { prompt: tirionPrompt, stdout, stderr });
    const output = stdout.trim();
    const lines = output.split("\n");
    const acceptedLine =
      lines.length === 3 &&
      ["```", "```ts", "```typescript"].includes(lines[0] ?? "") &&
      lines[2] === "```"
        ? lines[1]?.trim()
        : output;

    if (!acceptedLine) {
      store.event("tirion_rejected", { reason: "no_output" });
      return {
        summary: "Tirion returned no replacement line",
        accepted: false,
      };
    }

    const candidate = original.replace(marker, acceptedLine);

    if (!guard(original, candidate)) {
      store.event("tirion_rejected", { reason: "guard_failed", candidate });
      return {
        summary: `Tirion returned "${acceptedLine}" but it failed guard validation`,
        accepted: false,
      };
    }

    const candidatePath = join(store.dir, "candidate.ts");
    writeFileSync(candidatePath, candidate, { flush: true });
    store.event("tirion_proposal", { acceptedLine });

    return {
      summary: `Accepted replacement: ${acceptedLine}`,
      accepted: true,
    };
  } catch (error) {
    const stderrStr = (error as { stderr?: string }).stderr || "";
    const stdoutStr = (error as { stdout?: string }).stdout || "";
    store.write("tirion.json", {
      prompt: tirionPrompt,
      stdout: stdoutStr,
      stderr: stderrStr,
    });
    store.event("tirion_error", { stderr: stderrStr });
    throw error;
  }
}
