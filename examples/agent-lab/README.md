# AI Agent Engineering Lab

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
identity and storage. The dashboard only serves the three bundled assets.

[Tests](lab.test.mjs) · [Starter guide](../../README.md)
