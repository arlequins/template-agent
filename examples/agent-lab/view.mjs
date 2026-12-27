import { fixture, runLab } from "./engine.mjs";

const el = (id) => document.getElementById(id);
function lock(ids, disabled) {
  for (const id of ids) el(id).disabled = disabled;
}
const choices = ["question", "profile", "start"];
const decisions = ["approve", "reject"];
function approve(answer, signal) {
  el("draft").textContent = answer;
  el("status").textContent = "Awaiting approval";
  lock(decisions, false);
  return new Promise((resolve) => {
    el("approve").onclick = () => resolve(true);
    el("reject").onclick = () => resolve(false);
    signal.addEventListener("abort", () => resolve(false), { once: true });
  });
}
function emit({ role, action, task, attempt }) {
  const item = document.createElement("li");
  item.textContent = [role, attempt ? `${task} #${attempt}` : "", action]
    .filter(Boolean)
    .join(" · ");
  item.dataset.issue = String(action === "wrong source" || action === "retry");
  el("events").append(item);
}
document.querySelector("form").onsubmit = async (e) => {
  e.preventDefault();
  if (el("start").disabled) return;
  const controller = new AbortController();
  const profile = el("profile").value;
  const question = el("question").value;
  lock(choices, true);
  el("stop").disabled = false;
  el("stop").onclick = () => controller.abort();
  el("events").replaceChildren();
  el("status").textContent = "Running";
  el("draft").textContent = "Checking citations…";
  try {
    const result = await runLab({
      question,
      profile,
      signal: controller.signal,
      emit,
      approve,
      worker: async (ctx) => {
        await new Promise((done) => setTimeout(done, 400));
        return fixture(ctx);
      },
    });
    el("status").textContent = result.status;
    el("draft").textContent = result.answer || "No answer released.";
    const table = el("runs");
    const row = table.insertRow(0);
    for (const value of [
      question,
      profile,
      `${result.firstPass}/${result.total}`,
      result.attempts,
      (result.microUSD / 1000000).toFixed(6),
      result.status,
    ]) {
      row.insertCell().textContent = String(value);
    }
    if (table.rows.length > 10) table.deleteRow(-1);
  } catch {
    el("status").textContent = "Failed";
    el("draft").textContent = "No answer released.";
  } finally {
    lock(choices, false);
    lock([...decisions, "stop"], true);
    for (const id of [...decisions, "stop"]) el(id).onclick = null;
  }
};
