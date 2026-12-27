import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import test from "node:test";
import baseline from "./baseline.json" with { type: "json" };
import { regressions, summarize, validate } from "./report.mjs";
import { cases, evaluate, parseReply, requestFor, sources } from "./suite.mjs";

test("the measured prompts and labels stay pinned until a new suite is measured", () => {
  const payload = cases.map((c) => [
    c,
    requestFor(c.question, "model"),
    requestFor(c.question, "model", "A"),
  ]);
  assert.equal(
    createHash("sha256").update(JSON.stringify(payload)).digest("hex"),
    "6c745384d5965fa85efd18b6bf8d5f33e5ff6113f172ecaf892b7a8f959d052a",
  );
  for (const language of ["ko", "ja", "en"]) {
    const group = cases.filter((c) => c.language === language);
    assert.equal(group.length, 4);
    assert.equal(group.filter((c) => c.expected === "X").length, 1);
  }
});

test("published usage deltas come from the recorded attempts", async () => {
  const totals = (retry) =>
    baseline.runs.reduce(
      (s, run) => {
        const r = summarize(run, retry);
        return {
          ms: s.ms + r.ms,
          tokens: s.tokens + r.input + r.output,
          calls: s.calls + r.calls,
          hits: s.hits + r.correct,
        };
      },
      { ms: 0, tokens: 0, calls: 0, hits: 0 },
    );
  const a = totals(false),
    b = totals(true);
  assert.deepEqual(
    [b.ms - a.ms, b.tokens - a.tokens, b.calls - a.calls, b.hits - a.hits],
    [11959, 2622, 15, 0],
  );
  const readme = await readFile(
    new URL("./README.md", import.meta.url),
    "utf8",
  );
  assert.ok(
    readme.includes(
      `${(b.tokens - a.tokens).toLocaleString("en-US")} more tokens`,
    ),
  );
  assert.ok(
    readme.includes(`${((b.ms - a.ms) / 1000).toFixed(2)} extra seconds`),
  );
});

test("replay every recorded choice through the scoring and retry loop", async () => {
  for (const run of validate(baseline).runs) {
    const queue = run.rows.flatMap((row) =>
      row.attempts.map((a, i) => ({
        a,
        task: cases[row.id - 1],
        previous: i ? row.attempts[0].source : undefined,
      })),
    );
    const measured = await evaluate((question, previous) => {
      const { a, task, previous: last } = queue.shift();
      assert.equal(question, task.question);
      assert.equal(previous, last);
      return { source: a.source, input: a.input, output: a.output };
    }, new AbortController().signal);
    assert.equal(queue.length, 0);
    assert.equal(summarize(measured).correct, summarize(run).correct);
  }
});

test("retry recovers one task without exposing the label to the worker", async () => {
  let index = 0;
  const run = await evaluate((question, previous, signal) => {
    assert.equal(signal.aborted, false);
    assert.equal(typeof question, "string");
    if (index === 0 && !previous) return { source: "A" };
    if (index === 0) assert.equal(previous, "A");
    return { source: cases[index++].expected };
  }, new AbortController().signal);
  assert.equal(summarize(run).recovered, 1);
  assert.equal(summarize(run, false).correct, 11);
  assert.equal(summarize(run).correct, 12);
});

test("stop and provider failures prevent partial reports", async () => {
  const c = new AbortController();
  let calls = 0;
  await assert.rejects(
    evaluate(() => {
      calls++;
      c.abort();
      return { source: "A" };
    }, c.signal),
  );
  assert.equal(calls, 1);
  await assert.rejects(
    evaluate(() => {
      throw new Error("unavailable");
    }, new AbortController().signal),
  );
});

test("refuse truncated, unknown, extra, and unmetered completions", () => {
  const value = {
    model: "local",
    choices: [
      { finish_reason: "stop", message: { content: '{"source":"X"}' } },
    ],
    usage: { prompt_tokens: 144, completion_tokens: 6, total_tokens: 150 },
  };
  assert.deepEqual(parseReply(value, "local"), {
    source: "X",
    input: 144,
    output: 6,
  });
  for (const edit of [
    (r) => {
      r.model = "other";
    },
    (r) => {
      r.choices[0].finish_reason = "length";
    },
    (r) => {
      r.choices[0].message.content = "bad json";
    },
    (r) => {
      r.choices[0].message.content = '{"source":"A","note":"extra"}';
    },
    (r) => {
      r.choices[0].message.content = '{"source":"constructor"}';
    },
    (r) => {
      r.usage.completion_tokens = 21;
    },
    (r) => {
      r.usage.total_tokens = 0;
    },
    (r) => {
      r.usage = null;
    },
  ]) {
    const reply = structuredClone(value);
    edit(reply);
    assert.throws(() => parseReply(reply, "local"));
  }
});

test("an incomplete or expanded report is never a public baseline", () => {
  for (const edit of [
    (r) => {
      r.runs.pop();
    },
    (r) => {
      r.runs[0].rows.reverse();
    },
    (r) => {
      r.runs[0].rows[0].attempts.pop();
    },
    (r) => {
      r.runs[0].rows[0].attempts[0].debug = "private";
    },
    (r) => {
      r.runs[0].wallMs = 1;
    },
    (r) => {
      r.runs[0].rows[0].attempts[0].source = "Y";
    },
  ]) {
    const copy = structuredClone(baseline);
    edit(copy);
    assert.throws(() => validate(copy));
  }
});

test("guard individual cases, retries and token usage independently of timing", () => {
  const copy = structuredClone(baseline);
  assert.deepEqual(regressions(baseline, copy), []);
  const run = copy.runs[1];
  const [a] = run.rows[0].attempts;
  const wrong = Object.keys(sources).find((k) => k !== a.source);
  run.rows[0].attempts.unshift({ ...a, source: wrong });
  run.wallMs += a.ms;
  const issues = regressions(baseline, copy);
  assert.ok(issues.some((e) => e.includes("first lost case 1")));
  assert.ok(!issues.some((e) => e.includes("retry lost")));
  assert.ok(issues.some((e) => e.endsWith("more calls")));
  a.input = 512;
  assert.ok(
    regressions(baseline, copy).some((e) => e.includes("token growth")),
  );
});

test("measured accuracy includes unanswerable tasks, latency includes retries", () => {
  const expected = [
    [2, 22, 3382, 244, 1561],
    [7, 17, 2641, 190, 1951],
  ];
  baseline.runs.forEach((run, i) => {
    const v = summarize(run);
    assert.deepEqual(
      [v.correct, v.calls, v.input, v.output, v.p95],
      expected[i],
    );
    assert.equal(v.missing, 3);
    assert.equal(v.abstained, 0);
    assert.equal(v.providerUSD, 0);
    assert.equal(v.recovered, 0);
    assert.ok(summarize(run, false).ms < v.ms);
  });
});
