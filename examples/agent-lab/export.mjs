import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { validate } from "./report.mjs";

// Static allowlist. The executable, prompts supplied by users and .env files
// never enter this bundle. Use .js for static hosts with no .mjs MIME mapping.
const files = [
  "replay.html",
  "replay.css",
  "replay.mjs",
  "copy.mjs",
  "report.mjs",
  "suite.mjs",
  "baseline.json",
];
const target = process.argv[2];
if (!target || process.argv.length !== 3)
  throw new Error("Pass one new directory path");
const output = resolve(target);
const entries = await Promise.all(
  files.map(async (name) => {
    const raw = await readFile(new URL(name, import.meta.url), "utf8");
    if (name === "baseline.json") validate(JSON.parse(raw));
    const data = raw.replaceAll("\r\n", "\n").replaceAll('.mjs"', '.js"');
    return [name.replace(/\.mjs$/, ".js"), data];
  }),
);
await mkdir(output);
for (const [file, data] of entries)
  await writeFile(join(output, file), data, { flag: "wx" });
console.log("Exported seven browser assets.");
