// Both profiles are synthetic. Rates are illustrative microdollars per token.
export const profiles = {
  lean: { rate: 1, tokens: 120 },
  careful: { rate: 3, tokens: 165 },
};

const evidence = [
  { id: "schedule", text: "The library opens at 09:00.", file: "hours.md" },
  { id: "access", text: "The east door has a ramp.", file: "access.md" },
];

function plan(question) {
  const tasks = evidence.filter(
    ({ id }) => question === "both" || id === question,
  );
  if (!tasks.length) throw new Error("Unknown task");
  return tasks;
}

export async function fixture({ task, profile, attempt, signal }) {
  signal.throwIfAborted();
  const wrong = profile === "lean" && task.id === "access" && attempt === 1;
  return {
    text: task.text,
    file: wrong ? "hours.md" : task.file,
    tokens: profiles[profile].tokens,
  };
}

export function review(task, draft) {
  if (draft.file !== task.file) return "wrong source";
  if (draft.text !== task.text) return "claim differs from fixture";
  return "verified";
}

export async function runLab({
  question = "both",
  profile = "lean",
  worker = fixture,
  signal = new AbortController().signal,
  emit = () => {},
  approve = async () => false,
} = {}) {
  if (!Object.hasOwn(profiles, profile)) throw new Error("Unknown profile");
  const tasks = plan(question);
  const events = [];
  let tokens = 0;
  let attempts = 0;
  let firstPass = 0;
  function record(role, action, task = "run", attempt = 0) {
    const event = Object.freeze({
      order: events.length + 1,
      role,
      action,
      task,
      attempt,
    });
    events.push(event);
    emit(event);
  }
  function finish(status, answer = "") {
    record("coordinator", status);
    return {
      status,
      answer,
      attempts,
      firstPass,
      total: tasks.length,
      tokens,
      microUSD: tokens * profiles[profile].rate,
      events,
    };
  }
  if (signal.aborted) return finish("stopped");
  record("planner", "split tasks");
  const results = await Promise.all(
    tasks.map(async (task) => {
      const input = Object.freeze({ ...task });
      for (let attempt = 1; attempt <= 2; attempt++) {
        if (signal.aborted) return null;
        record("writer", "started", task.id, attempt);
        attempts++;
        let draft;
        try {
          draft = await worker({ task: input, profile, attempt, signal });
        } catch {
          if (!signal.aborted)
            record("writer", "worker error", task.id, attempt);
          return null;
        }
        if (signal.aborted) return null;
        if (
          !Number.isSafeInteger(draft?.tokens) ||
          draft.tokens < 0 ||
          draft.tokens > 1000000
        ) {
          record("reviewer", "invalid usage", task.id, attempt);
          return null;
        }
        tokens += draft.tokens;
        const decision = review(task, draft);
        record("reviewer", decision, task.id, attempt);
        if (decision === "verified") {
          if (attempt === 1) firstPass++;
          return `${task.text} [${task.file}]`;
        }
        if (attempt < 2) record("coordinator", "retry", task.id, attempt);
      }
      return null;
    }),
  );
  if (signal.aborted) return finish("stopped");
  if (results.includes(null)) return finish("failed");
  const answer = results.join(" ");
  record("coordinator", "awaiting approval");
  if (signal.aborted) return finish("stopped");
  let accepted;
  try {
    accepted = await approve(answer, signal);
  } catch {
    return finish(signal.aborted ? "stopped" : "failed");
  }
  if (signal.aborted) return finish("stopped");
  return accepted === true ? finish("approved", answer) : finish("rejected");
}
