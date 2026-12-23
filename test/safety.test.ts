import { test } from "node:test";
import { strict as assert } from "node:assert";
import { guard } from "../src/repair.ts";
import { Store } from "../src/store.ts";
import { tmpdir } from "node:os";
import { mkdtempSync, rmSync, readFileSync, appendFileSync } from "node:fs";
import { join } from "node:path";

import { locked } from "../src/lock.ts";
import type { TestContext } from "node:test";

const original = readFileSync("src/checkout.ts", "utf8");
const candidate = original.replace(
  "// SYNC_POINT",
  "await page.locator('#receipt').waitFor({ state: 'visible' });",
);

test("guard permits only the receipt readiness change", () => {
  assert.strictEqual(guard(original, candidate), true);
  assert.strictEqual(
    guard(original, candidate.replace("{ state: 'visible' }", "")),
    true,
  );
  assert.strictEqual(guard(candidate, candidate), false);
  assert.strictEqual(
    guard(original + "// SYNC_POINT", candidate + "// SYNC_POINT"),
    false,
  );
});

const bad = {
  "unchanged no repair": original,
  "removed assertion": candidate
    .split("\n")
    .filter((line) => !line.includes("toBeDisabled"))
    .join("\n"),
  "test.skip": "test.skip();" + candidate,
  "extra sleep": candidate.replace(
    "waitFor(",
    'waitForTimeout(1000); await page.locator("#receipt").waitFor(',
  ),
  "timeout inflation": candidate.replace(
    "state: 'visible'",
    "state: 'visible', timeout: 50000",
  ),
  "sneaky comments": candidate.replace("expect(", "//expect("),
  "altered expected value": candidate.replace("12 * quantity", "14 * quantity"),
};
for (const [label, proposal] of Object.entries(bad)) {
  test("guard rejects " + label, () => {
    assert.notEqual(proposal, candidate);
    assert.strictEqual(guard(original, proposal), false);
  });
}

function temp(t: TestContext) {
  const dir = mkdtempSync(join(tmpdir(), "flakeshift-test-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
}

test("Store once caches result including false across fresh instances", async (t) => {
  const dir = temp(t);
  const store = new Store(dir);
  const key = "test-key";
  const value = false;
  await store.once(key, async () => value);
  const instance1 = new Store(dir);
  const instance2 = new Store(dir);
  assert.strictEqual(instance1.read(key + ".json"), value);
  assert.strictEqual(
    await instance2.once(key, async () => assert.fail()),
    value,
  );
});

test("Store once retries after thrown failure", async (t) => {
  const dir = temp(t);
  const store = new Store(dir);
  const key = "test-key-fail";
  let callCount = 0;
  await assert.rejects(
    store.once(key, async () => {
      callCount++;
      throw new Error("test interruption");
    }),
    /test interruption/,
  );
  const instance = new Store(dir);
  assert.strictEqual(instance.read(key + ".json"), undefined);
  await instance.once(key, async () => ++callCount);
  assert.strictEqual(callCount, 2);
});

test("Store rejects path traversal", (t) => {
  const instance = new Store(temp(t));
  assert.throws(() => instance.read("../outside"), /Invalid artifact/);
  assert.throws(
    () => instance.write("dir/../../outside", 0),
    /Invalid artifact/,
  );
});

test("journal preserves prior records after an incomplete write", (t) => {
  const dir = temp(t);
  const file = join(dir, "events.jsonl");
  new Store(dir).event("first");
  appendFileSync(file, "{");
  new Store(dir).event("second");
  assert.deepEqual(
    readFileSync(file, "utf8")
      .trim()
      .split("\n")
      .map((line) => JSON.parse(line).kind),
    ["first", "second"],
  );
});

test("one live writer per run and release on exception", async (t) => {
  const dir = temp(t);
  await assert.rejects(
    locked(dir, async () => locked(dir, async () => assert.fail())),
    /locked/,
  );
  await locked(dir, async () => {});
});

import { reviewAction } from "../src/report.ts";
test("reporter commentary cannot rewrite the verdict or metrics", () => {
  assert.match(reviewAction("REVIEW_PATCH", true), /three assertions/);
  assert.match(reviewAction("CHECK_CONTROL", false), /overcharge/);
  assert.match(reviewAction("REVIEW_PATCH", false), /Inspect the payment/);
  assert.doesNotMatch(reviewAction("9999 tests passed", true), /9999/);
});
