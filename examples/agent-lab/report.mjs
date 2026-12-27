import { cases, checkUsage, sources } from "./suite.mjs";

const models = ["Qwen2.5-0.5B-Instruct", "Qwen3-0.6B"];

function shape(value, keys) {
  if (
    !value ||
    typeof value !== "object" ||
    Object.keys(value).length !== keys.length ||
    !keys.every((k) => Object.hasOwn(value, k))
  )
    throw new Error("Unexpected report fields");
}

// Reject partial runs, unverifiable retries and unreviewed public fields.
export function validate(report) {
  shape(report, ["suite", "runs"]);
  if (
    report.suite !== "library-1" ||
    !Array.isArray(report.runs) ||
    report.runs.length !== models.length
  )
    throw new Error("Expected the paired suite");
  report.runs.forEach((run, i) => {
    shape(run, ["model", "rows", "wallMs"]);
    if (
      run.model !== models[i] ||
      !Array.isArray(run.rows) ||
      run.rows.length !== cases.length
    )
      throw new Error("Wrong model or sample count");
    checkUsage(run.wallMs, 180000);
    let sum = 0;
    run.rows.forEach((row, j) => {
      shape(row, ["id", "attempts"]);
      const task = cases[j];
      if (
        row.id !== task.id ||
        !Array.isArray(row.attempts) ||
        row.attempts.length !==
          (row.attempts[0]?.source === task.expected ? 1 : 2)
      )
        throw new Error("Wrong case or attempt count");
      for (const item of row.attempts) {
        shape(item, ["source", "input", "output", "ms"]);
        if (
          typeof item.source !== "string" ||
          !Object.hasOwn(sources, item.source)
        )
          throw new Error("Unknown evidence");
        checkUsage(item.input, 512);
        checkUsage(item.output, 20);
        sum += checkUsage(item.ms, 21000);
      }
    });
    if (Math.abs(sum - run.wallMs) > run.rows.length + 100)
      throw new Error("Inconsistent sequential time");
  });
  return report;
}

export function summarize(run, retry = true) {
  const rows = run.rows.map(({ id, attempts }) => {
    const task = cases[id - 1];
    const used = retry ? attempts : attempts.slice(0, 1);
    return {
      ...task,
      attempts: used,
      correct: used.at(-1).source === task.expected,
      ms: used.reduce((sum, a) => sum + a.ms, 0),
    };
  });
  const calls = rows.flatMap((r) => r.attempts);
  const sorted = rows.map((r) => r.ms).sort((a, b) => a - b);
  const percentile = (p) => sorted[Math.ceil(sorted.length * p) - 1];
  return {
    model: run.model,
    total: rows.length,
    correct: rows.filter((r) => r.correct).length,
    recovered: rows.filter((r) => r.correct && r.attempts.length === 2).length,
    missing: rows.filter((r) => r.expected === "X").length,
    abstained: rows.filter((r) => r.expected === "X" && r.correct).length,
    calls: calls.length,
    input: calls.reduce((s, a) => s + a.input, 0),
    output: calls.reduce((s, a) => s + a.output, 0),
    ms: calls.reduce((s, a) => s + a.ms, 0),
    p50: percentile(0.5),
    p95: percentile(0.95),
    providerUSD: 0,
    rows,
  };
}

export function regressions(reference, candidate) {
  validate(reference);
  validate(candidate);
  const failures = [];
  for (const retry of [false, true]) {
    candidate.runs.forEach((run, i) => {
      const before = summarize(reference.runs[i], retry);
      const after = summarize(run, retry);
      const tag = after.model + (retry ? " retry" : " first");
      for (const row of after.rows) {
        if (before.rows[row.id - 1].correct && !row.correct)
          failures.push(`${tag} lost case ${row.id}`);
      }
      if (after.calls > before.calls) failures.push(`${tag} more calls`);
      if (after.input + after.output > (before.input + before.output) * 1.1)
        failures.push(`${tag} token growth over 10%`);
    });
  }
  return failures;
}
