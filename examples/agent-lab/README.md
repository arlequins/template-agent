# AI Agent Engineering Lab

[한국어](https://arlequins.github.io/beat/agent-lab/replay.html?lang=ko) · [日本語](https://arlequins.github.io/beat/agent-lab/replay.html?lang=ja) · [English](https://arlequins.github.io/beat/agent-lab/replay.html?lang=en)

## Measured local inference

I asked two local models to pick the supporting excerpt for 12 library questions. A reviewer with an answer key rejected 15 initial choices. The retries used **2,622 more tokens and 11.96 extra seconds** across the two models. They recovered zero answers. The replay starts with retries off so readers can inspect that trade-off.

Run from the repository root on Node.js 24. No package installation is needed.

```sh
node --test examples/agent-lab/lab.test.mjs examples/agent-lab/suite.test.mjs
node examples/agent-lab/compare.mjs
node examples/agent-lab/serve.mjs
```

Open [the local replay](http://127.0.0.1:43279/replay.html). Change the retry policy, select a model and review a case. Only the fixed [measurement file](baseline.json) is fetched. Review decisions stay in the tab.

| Q8_0 model | Correct before → after | Calls | Input + output tokens | Median per question | P95 | API fee |
| --- | --- | --- | --- | --- | --- | --- |
| Qwen2.5 0.5B Instruct | 2 → 2 of 12 | 12 → 22 | 1,766 + 120 → 3,382 + 244 | 640 → 1,364 ms | 711 → 1,561 ms | $0 |
| Qwen3 0.6B | 7 → 7 of 12 | 12 → 17 | 1,814 + 135 → 2,641 + 190 | 854 → 932 ms | 999 → 1,951 ms | $0 |

Each model saw the same six English excerpts and an option to abstain. Questions were written in Korean, English and Japanese, four per language. The scorer checks one ID per question. Both models missed all three unanswerable cases. A retry gets a rejection and its previous choice, never the gold label. The first-attempt view filters the same trace. This is a small diagnostic with known answers. It cannot rank general model quality or model a production reviewer.

These are sequential round trips after server startup. Per-question time sums rounded request times including retries. Percentiles use nearest rank. Token counts come from the server. Electricity, hardware and downloads are excluded from the zero local API fee. A repeat on the same machine reproduced scores and token counts. Latency varied.

## Reproduce the measurements

1. Use a trusted local [llama.cpp b13726](https://github.com/ggml-org/llama.cpp/releases/tag/b13726) server executable. The recorded run used the CPU backend, one slot, four threads, context 2,048, seed 42, temperature 0, thinking and prompt caching disabled.
2. Put the original [Qwen2.5 file](https://huggingface.co/Qwen/Qwen2.5-0.5B-Instruct-GGUF/blob/9217f5db79a29953eb74d5343926648285ec7e67/qwen2.5-0.5b-instruct-q8_0.gguf) and [Qwen3 file](https://huggingface.co/Qwen/Qwen3-0.6B-GGUF/blob/23749fefcc72300e3a2ad315e1317431b06b590a/Qwen3-0.6B-Q8_0.gguf) in one directory outside the checkout. Keep the filenames. The runner verifies both SHA-256 hashes before starting. No weights ship with this example.
3. Replace the two paths below. Use a fresh candidate filename. The first command writes only the report to stdout. Use a UTF-8 shell such as PowerShell 7.

```sh
node examples/agent-lab/measure.mjs /path/to/llama-server /path/to/weights > candidate.json
node examples/agent-lab/compare.mjs candidate.json
```

The runner starts one authenticated loopback process at a time and shuts it down on completion, failure or interruption. Each model has at most 24 requests with 20 generated tokens each. Each request times out after 20 seconds. The run budget after hash verification is 180 seconds. No remote fallback, credentials or model downloads are used. A bad response aborts the report. The comparison exits nonzero on any lost correct case, additional calls or over 10% token growth per model and policy. Recheck timings on the same hardware. CI replays the recorded choices and checks prompt drift without starting a model.

To host the replay, run `node examples/agent-lab/export.mjs ./new-public-directory`. Serve that directory over HTTP and open `replay.html?lang=en`. The exporter only writes seven static assets to a new directory. It never publishes the CLI or model weights.

## Separate approval simulator

Run a small library information desk with a planner, two parallel writers, a
citation reviewer and an approval step. The example uses deterministic fixtures
so anyone can reproduce the same failure without credentials, model downloads,
cloud storage or a running chat stack.

## Try it

From the repository root, use Node.js 24.

```sh
node --test examples/agent-lab/lab.test.mjs
node examples/agent-lab/serve.mjs
```

Open [the loopback dashboard](http://127.0.0.1:43279). Use Ctrl+C to stop
the server. No request or run history is stored. Refresh to clear the table.

1. Keep both questions selected, choose Lean and press Run. Both writers start
   before either finishes. The access answer cites hours.md on attempt one.
2. Watch the reviewer reject that source. Only the access writer retries.
   Expand the excerpts and compare them to the proposed answer.
3. Approve to show the answer locally, or reject to withhold it. Stop cancels
   a running or waiting run. None of these decisions publish anything.
4. Run the same task with Careful. Compare first-pass checks and attempts.

| Fixture | First pass | Attempts | Synthetic tokens | Illustrative USD |
| --- | --- | --- | --- | --- |
| Lean | 1/2 | 3 | 360 | 0.000360 |
| Careful | 2/2 | 2 | 330 | 0.000990 |

The prices and responses are invented for testing. The 400 ms UI delay makes
concurrency visible. These numbers cannot rank real models. A correct filename
alone is insufficient, so this closed example also checks exact excerpt text.
It does not judge paraphrases or establish factual accuracy.

## Reuse

[engine.mjs](engine.mjs) owns the control flow. Pass a worker that accepts
`{task, profile, attempt, signal}` and returns `{text, file, tokens}`.
Pass an asynchronous approval function that returns a boolean. Only an explicit
true releases the draft. A worker must honor the abort signal. Thrown errors
and invalid usage fail closed. Review mismatches allow one retry per task.

Keep provider credentials on the server. Before connecting a real provider,
define a data policy, a hard request budget and timeouts, then replace fixture
pricing with measured usage and versioned rates. Use the main chat runtime for
identity and storage. The dashboard uses a fixed allowlist of browser assets.

[Tests](lab.test.mjs) · [Starter guide](../../README.md)
