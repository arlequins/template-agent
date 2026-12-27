import assert from "node:assert/strict";
import test from "node:test";
import { fixture, runLab } from "./engine.mjs";

test("starts both writers before either finishes and preserves task order", async () => {
  const waiting = [];
  const run = runLab({
    profile: "careful",
    worker: (ctx) =>
      new Promise((resolve) => waiting.push(() => resolve(fixture(ctx)))),
    approve: () => true,
  });
  assert.equal(waiting.length, 2);
  for (const done of waiting.reverse()) done();
  assert.match((await run).answer, /hours.*access/);
});

test("only the failed task retries and both attempts count", async () => {
  const result = await runLab({ approve: () => true });
  assert.equal(result.status, "approved");
  assert.equal(result.firstPass, 1);
  assert.equal(result.attempts, 3);
  assert.equal(result.microUSD, 360);
  assert.deepEqual(
    result.events.filter((e) => e.action === "retry").map((e) => e.task),
    ["access"],
  );
  assert.equal(
    result.events.some((e) => e.action === "wrong source"),
    true,
  );
});

test("no retry on a clean run", async () => {
  const r = await runLab({ profile: "careful", approve: () => true });
  assert.equal(r.firstPass, 2);
  assert.equal(r.microUSD, 990);
});

test("repeat mismatch stops before approval", async () => {
  let count = 0;
  const r = await runLab({
    question: "access",
    worker: async (c) => ({ ...(await fixture(c)), text: "unsupported" }),
    approve: () => {
      count++;
      return true;
    },
  });
  assert.equal(r.status, "failed");
  assert.equal(r.attempts, 2);
  assert.equal(count, 0);
  assert.equal(r.answer, "");
});

test("missing or ambiguous consent cannot approve", async () => {
  for (const approve of [undefined, () => false, () => "yes"]) {
    const r = await runLab({ approve });
    assert.equal(r.status, "rejected");
    assert.equal(r.answer, "");
  }
});

test("stop while waiting overrides a late approval", async () => {
  const c = new AbortController();
  const r = await runLab({
    signal: c.signal,
    approve: () => {
      c.abort();
      return true;
    },
  });
  assert.equal(r.status, "stopped");
  assert.equal(r.answer, "");
});

test("stop during generation prevents retry and review", async () => {
  const c = new AbortController();
  const r = await runLab({
    signal: c.signal,
    worker: (ctx) => {
      c.abort();
      return fixture(ctx);
    },
  });
  assert.equal(r.status, "stopped");
  assert.equal(
    r.events.some((e) => e.role === "reviewer"),
    false,
  );
});

test("invalid usage and worker errors fail without leaking content", async () => {
  for (const worker of [
    () => ({ tokens: -1 }),
    () => {
      throw new Error("sensitive fixture");
    },
  ]) {
    const r = await runLab({ worker });
    assert.equal(r.status, "failed");
    assert.ok(!JSON.stringify(r).includes("sensitive fixture"));
  }
  await assert.rejects(runLab({ profile: "constructor" }));
  await assert.rejects(runLab({ question: "none" }));
});
