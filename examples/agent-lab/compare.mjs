import { readFile } from "node:fs/promises";
import { regressions, summarize, validate } from "./report.mjs";

const read = async (file) => validate(JSON.parse(await readFile(file, "utf8")));
const baseline = await read(new URL("./baseline.json", import.meta.url));
const candidate = process.argv[2] ? await read(process.argv[2]) : baseline;
for (const run of candidate.runs) {
  for (const retry of [false, true]) {
    const { rows, ...values } = summarize(run, retry);
    console.log(JSON.stringify({ retry, ...values }));
  }
}
const errors = regressions(baseline, candidate);
if (errors.length) {
  console.error(errors.join("\n"));
  process.exitCode = 1;
}
