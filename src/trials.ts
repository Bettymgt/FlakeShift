import { chromium, type Page, type Browser } from "@playwright/test";
import { mount } from "./sample.ts";
import type { Store } from "./store.ts";
import { join } from "node:path";

export type Trial = {
  name: string;
  delay: number;
  quantity: number;
  broken: boolean;
  passed: boolean;
  error: string;
  wrongAmount: boolean;
  trace: string;
  events: string[];
  elapsedMs: number;
};

export type Scenario = (page: Page, quantity: number) => Promise<void>;

const DELAYS_BEFORE = [0, 300, 0, 500, 0, 700];
const DELAYS_AFTER = [180, 380, 650, 850];
const DELAYS_CONTROL = [0, 350];

async function runTrial(
  store: Store,
  browser: Browser,
  delay: number,
  cycle: number,
  phase: "before" | "after" | "control",
  scenario: Scenario,
  index: number,
): Promise<Trial> {
  const name = `${phase}-${index}`;
  const quantity = ((cycle + index) % 5) + 1;
  const broken = phase === "control";
  const started = performance.now();

  const context = await browser.newContext();
  const page = await context.newPage();

  const events: string[] = [];
  const trace = name + ".zip";
  let error = "";
  let wrongAmount = false;

  try {
    await context.tracing.start({
      snapshots: true,
      screenshots: true,
      sources: false,
    });
    page.on("console", (msg) => {
      events.push(msg.text());
    });
    await mount(page, delay, broken, quantity);
    try {
      await scenario(page, quantity);
    } catch (err) {
      if (!(err instanceof Error) || !("matcherResult" in err)) throw err;
      error = err.message;
      const match = err.matcherResult as {
        name: string;
        actual: unknown;
        expected: unknown;
      };
      wrongAmount =
        match.name === "toBe" &&
        match.expected === String(quantity * 12) &&
        match.actual === String(quantity * 12 + 1);
      await page.evaluate(() =>
        console.info("Assertion failed at " + performance.now() + "ms"),
      );
    }
    // Record eventual completion only after capturing the assertion verdict.
    await page.locator("#receipt").waitFor();
    await context.tracing.stop({ path: join(store.dir, trace) });
  } finally {
    await context.close();
  }

  return {
    name,
    delay,
    quantity,
    broken,
    passed: error === "",
    error,
    wrongAmount,
    trace,
    events,
    elapsedMs: Math.round(performance.now() - started),
  };
}

export async function trials(
  store: Store,
  cycle: number,
  phase: "before" | "after" | "control",
  scenario: Scenario,
): Promise<Trial[]> {
  const trials: Trial[] = [];
  const executablePath = process.env["CHROMIUM_PATH"];
  const browser = await chromium.launch(
    executablePath ? { executablePath } : {},
  );
  const delays = {
    before: DELAYS_BEFORE,
    after: [...DELAYS_BEFORE, ...DELAYS_AFTER, 100 + ((cycle * 37) % 800)],
    control: DELAYS_CONTROL,
  }[phase];

  try {
    for (const [i, delay] of delays.entries()) {
      const trial = await store.once(phase + "-" + i, () =>
        runTrial(store, browser, delay, cycle, phase, scenario, i),
      );
      trials.push(trial);
    }
  } finally {
    await browser.close();
  }

  return trials;
}
