import { spawn } from "node:child_process";
import { createHash, randomBytes } from "node:crypto";
import { createReadStream } from "node:fs";
import { access } from "node:fs/promises";
import { createServer } from "node:net";
import { resolve } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { validate } from "./report.mjs";
import { evaluate, parseReply, requestFor } from "./suite.mjs";

const weights = [
  [
    "Qwen2.5-0.5B-Instruct",
    "qwen2.5-0.5b-instruct-q8_0.gguf",
    "ca59ca7f13d0e15a8cfa77bd17e65d24f6844b554a7b6c12e07a5f89ff76844e",
  ],
  [
    "Qwen3-0.6B",
    "Qwen3-0.6B-Q8_0.gguf",
    "9465e63a22add5354d9bb4b99e90117043c7124007664907259bd16d043bb031",
  ],
];
async function portNumber() {
  const socket = createServer();
  await new Promise((ok, fail) =>
    socket.once("error", fail).listen(0, "127.0.0.1", ok),
  );
  const port = socket.address().port;
  await new Promise((done) => socket.close(done));
  return port;
}
async function run(executable, path, model, signal) {
  const port = String(await portNumber());
  const base = `http://127.0.0.1:${port}`;
  const key = randomBytes(24).toString("hex");
  const env = { LLAMA_API_KEY: key };
  for (const k of [
    "PATH",
    "SystemRoot",
    "TEMP",
    "TMP",
    "HOME",
    "USERPROFILE",
    "LD_LIBRARY_PATH",
  ])
    if (process.env[k]) env[k] = process.env[k];
  const child = spawn(
    executable,
    [
      "--host",
      "127.0.0.1",
      "--port",
      port,
      "-m",
      path,
      "-a",
      model,
      "-c",
      "2048",
      "-np",
      "1",
      "-t",
      "4",
      "-tb",
      "4",
      "-ngl",
      "0",
      "--no-webui",
      "--no-slots",
      "--reasoning",
      "off",
      "--no-cache-prompt",
      "--timeout",
      "20",
    ],
    { env, stdio: "ignore", windowsHide: true },
  );
  const closed = new Promise((done) => {
    child.once("error", done);
    child.once("exit", done);
  });
  const headers = {
    Authorization: `Bearer ${key}`,
    "Content-Type": "application/json",
  };
  async function local(route, options = {}) {
    return await fetch(base + route, {
      headers,
      ...options,
      redirect: "error",
      signal: AbortSignal.any([signal, AbortSignal.timeout(20000)]),
    });
  }
  try {
    for (let i = 0; ; i++) {
      signal.throwIfAborted();
      if (child.exitCode !== null || !child.pid || i >= 120)
        throw new Error(
          "Could not start llama-server. Check the executable and flags.",
        );
      const res = await local("/health").catch(() => null);
      if (res) await res.body?.cancel();
      if (res?.ok) break;
      await sleep(250, undefined, { signal });
    }
    const guest = await local("/v1/models", { headers: {} });
    await guest.body?.cancel();
    if (guest.status !== 401)
      throw new Error("Local server requires authentication");
    const models = await (await local("/v1/models")).json();
    if (models.data?.length !== 1 || models.data[0].id !== model)
      throw new Error("Unexpected local model");
    console.error("Evaluating", model);
    let calls = 0;
    const data = await evaluate(async (question, previous) => {
      if (++calls > 24) throw new Error("Call ceiling");
      const res = await local("/v1/chat/completions", {
        method: "POST",
        body: JSON.stringify(requestFor(question, model, previous)),
      });
      if (!res.ok)
        throw new Error(`Local inference failed with HTTP ${res.status}`);
      return parseReply(await res.json(), model);
    }, signal);
    return { model, ...data };
  } finally {
    child.kill();
    await closed;
  }
}
async function main() {
  const [server, dir, ...extra] = process.argv.slice(2);
  if (!dir || extra.length)
    throw new Error(
      "Usage: node measure.mjs <llama-server executable> <weights directory>",
    );
  if (
    // biome-ignore lint/suspicious/noUndeclaredEnvVars: direct local CLI, never cached by Turbo
    process.env.NODE_USE_ENV_PROXY === "1" ||
    process.execArgv.includes("--use-env-proxy")
  )
    throw new Error("Disable proxy mode for this local run");
  await access(resolve(server));
  for (const [, file, expected] of weights) {
    const hash = createHash("sha256");
    for await (const chunk of createReadStream(resolve(dir, file)))
      hash.update(chunk);
    if (hash.digest("hex") !== expected)
      throw new Error(`Unexpected weights for ${file}`);
  }
  const controller = new AbortController();
  const stop = () => controller.abort();
  process.once("SIGINT", stop);
  process.once("SIGTERM", stop);
  const signal = AbortSignal.any([
    controller.signal,
    AbortSignal.timeout(180000),
  ]);
  const runs = [];
  for (const [model, file] of weights) {
    signal.throwIfAborted();
    runs.push(await run(resolve(server), resolve(dir, file), model, signal));
  }
  console.log(JSON.stringify(validate({ suite: "library-1", runs }), null, 2));
}
main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
