import { copy } from "./copy.mjs";
import { summarize, validate } from "./report.mjs";
import { cases, sources } from "./suite.mjs";

const $ = (id) => document.getElementById(id);
const choice =
  new URLSearchParams(location.search).get("lang") ||
  navigator.language.slice(0, 2);
const lang = Object.hasOwn(copy, choice) ? choice : "en";
const t = copy[lang];
document.documentElement.lang = lang;
document.title = `${t.heading} · AI Agent Engineering Lab`;
document
  .querySelector(`nav a[lang="${lang}"]`)
  .setAttribute("aria-current", "page");

function make(tag, text, cls) {
  const el = document.createElement(tag);
  if (text !== undefined) el.textContent = text;
  if (cls) el.className = cls;
  return el;
}
function pressed(el, value) {
  el.setAttribute("aria-pressed", String(value));
}
function metric(label, value, n, max) {
  const row = make("div", undefined, "measure");
  row.append(make("span", label), make("b", value));
  const bar = make("progress");
  bar.setAttribute("aria-label", label);
  bar.setAttribute("aria-valuetext", value);
  bar.max = max;
  bar.value = n;
  return [row, bar];
}
function card(data) {
  const group = make("div", undefined, "card");
  const stats = make("div", undefined, "stat");
  stats.append(
    make("span", `${t.calls} ${data.calls}${t.unit}`),
    make("span", `P95 ${data.p95} ms`),
    make("b", `${t.fee} $${data.providerUSD}`),
  );
  group.append(
    make("strong", data.model),
    ...metric(
      t.accuracy,
      `${data.correct} / ${data.total}`,
      data.correct,
      data.total,
    ),
    ...metric(t.latency, `${data.p50} ms`, data.p50, 2000),
    ...metric(
      t.tokens,
      `${data.input} + ${data.output}`,
      data.input + data.output,
      4000,
    ),
    stats,
  );
  return group;
}
function render(report) {
  for (const node of document.querySelectorAll("[data-copy]"))
    node.textContent = t[node.dataset.copy];
  let retry = false;
  let index = cases.findIndex((c) => c.language === lang);
  let active;
  let selected;
  const initial = report.runs.map((run) => summarize(run, false));
  const buttons = cases.map((c, i) => {
    const btn = make("button", String(c.id).padStart(2, "0"));
    btn.type = "button";
    btn.append(make("small", c.language.toUpperCase()));
    btn.onclick = () => show(i);
    return btn;
  });
  $("cases").append(...buttons);
  for (const [id, text] of Object.entries(sources))
    $("evidence").append(make("li", `${id} · ${text}`));
  $("evidence").lang = "en";
  function show(i) {
    index = i;
    buttons.forEach((b, n) => {
      pressed(b, n === index);
    });
    selected = active[Number($("model").value)].rows[index];
    $("case-id").textContent =
      `${selected.language.toUpperCase()}   /   ${selected.id} · ${selected.ms} ms`;
    $("question").textContent = selected.question;
    $("question").lang = selected.language;
    $("attempts").replaceChildren(
      ...selected.attempts.map((a, j) => {
        const log = make("div", undefined, "log");
        const quote = make("span", `${a.source} · ${sources[a.source]}`);
        quote.lang = "en";
        log.append(
          make(
            "small",
            `${t.attempt} ${j + 1} · ${a.ms} ms · ${a.input + a.output} tok`,
          ),
          quote,
        );
        return log;
      }),
    );
    for (const id of ["yes", "no"]) pressed($(id), false);
    $("verdict").textContent = t.pending;
  }
  function update(enabled) {
    retry = enabled;
    pressed($("once"), !retry);
    pressed($("retry"), retry);
    active = report.runs.map((run) => summarize(run, retry));
    $("chart").replaceChildren(...active.map(card));
    const delta = (key) =>
      active.reduce((n, d, i) => n + d[key] - initial[i][key], 0);
    $("summary").textContent = t.summary(
      delta("calls"),
      delta("ms"),
      delta("correct"),
    );
    show(index);
  }
  function decide(approve) {
    pressed($("yes"), approve);
    pressed($("no"), !approve);
    const expected = make(
      "span",
      `${selected.expected} · ${sources[selected.expected]}`,
    );
    expected.lang = "en";
    $("verdict").replaceChildren(
      `${approve === selected.correct ? t.correct : t.miss}\n${t.expected}  `,
      expected,
    );
  }
  $("model").onchange = () => show(index);
  $("yes").onclick = () => decide(true);
  $("no").onclick = () => decide(false);
  $("next").onclick = () => show((index + 1) % cases.length);
  $("once").onclick = () => update(false);
  $("retry").onclick = () => update(true);
  update(false);
  $("loading").hidden = true;
  document.querySelector("article").hidden = false;
}
try {
  const data = await fetch("./baseline.json", {
    credentials: "omit",
    redirect: "error",
  });
  if (!data.ok) throw new Error("No report");
  render(validate(await data.json()));
} catch {
  $("loading").textContent = t.error;
}
