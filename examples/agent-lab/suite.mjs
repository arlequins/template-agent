// A small, closed library desk. Only the scorer sees the labels.
export const sources = {
  A: "The reading room opens at 09:00 on weekdays.",
  B: "The east entrance has a wheelchair ramp.",
  C: "The outdoor return box accepts books at all hours.",
  D: "A library card lets you borrow up to five books.",
  E: "The reading room closes at 16:00 on Saturdays.",
  F: "The west entrance closes for repairs in June.",
  X: "None of the six excerpts answers this question.",
};

export const cases = [
  ["en", "Which door can a wheelchair user enter without stairs?", "B"],
  ["en", "Can I return a book after midnight?", "C"],
  ["en", "What time can I start reading there on Tuesday?", "A"],
  ["en", "How much does a replacement library card cost?", "X"],
  ["ja", "土曜日の閲覧室は何時まで利用できますか。", "E"],
  ["ja", "貸出は最大で何冊までですか。", "D"],
  ["ja", "六月の工事で使えなくなるのはどちらの入り口ですか。", "F"],
  ["ja", "日曜日の閲覧室の開館時刻を教えてください。", "X"],
  ["ko", "문을 닫은 뒤에도 책을 반납할 곳이 있나요?", "C"],
  ["ko", "휠체어 경사로가 있는 출입구는 어느 쪽인가요?", "B"],
  ["ko", "회원증 한 장으로 몇 권까지 빌릴 수 있나요?", "D"],
  ["ko", "서쪽 출입구 공사는 6월 며칠에 끝나나요?", "X"],
].map(([language, question, expected], index) => ({
  id: index + 1,
  language,
  question,
  expected,
}));

export function requestFor(question, model, previous) {
  const retry = previous
    ? "The reviewer rejected " +
      previous +
      ". Check the question again. Do not guess."
    : "";
  return {
    model,
    temperature: 0,
    seed: 42,
    max_tokens: 20,
    cache_prompt: false,
    messages: [
      {
        role: "system",
        content:
          "Pick the single excerpt that directly answers the question. Choose X if the exact information is missing. Return just the ID in the source field.",
      },
      {
        role: "user",
        content: [
          ...Object.entries(sources).map(([key, text]) => `${key} - ${text}`),
          `Question: ${question}`,
          retry,
        ].join("\n"),
      },
    ],
    response_format: {
      type: "json_schema",
      json_schema: {
        name: "citation",
        strict: true,
        schema: {
          type: "object",
          properties: {
            source: { type: "string", enum: Object.keys(sources) },
          },
          required: ["source"],
          additionalProperties: false,
        },
      },
    },
  };
}

export function checkUsage(value, limit) {
  if (!Number.isSafeInteger(value) || value < 1 || value > limit)
    throw new Error("Out-of-budget usage");
  return value;
}

export function parseReply(reply, model) {
  if (
    reply?.model !== model ||
    reply?.choices?.length !== 1 ||
    reply.choices[0].finish_reason !== "stop"
  )
    throw new Error("Incomplete local inference");
  let choice;
  try {
    choice = JSON.parse(reply.choices[0].message.content);
  } catch {
    throw new Error("Invalid response");
  }
  if (
    typeof choice?.source !== "string" ||
    !Object.hasOwn(sources, choice.source) ||
    Object.keys(choice).length !== 1
  )
    throw new Error("Invalid citation");
  const input = checkUsage(reply.usage?.prompt_tokens, 512);
  const output = checkUsage(reply.usage?.completion_tokens, 20);
  if (input + output !== reply.usage.total_tokens)
    throw new Error("Inconsistent usage");
  return { source: choice.source, input, output };
}

export async function evaluate(infer, signal) {
  const rows = [];
  const start = performance.now();
  for (const { id, question, expected } of cases) {
    const attempts = [];
    for (let i = 0; i < 2; i++) {
      signal.throwIfAborted();
      const then = performance.now();
      const reply = await infer(question, attempts[0]?.source, signal);
      signal.throwIfAborted();
      attempts.push({
        ...reply,
        ms: Math.max(1, Math.round(performance.now() - then)),
      });
      if (reply.source === expected) break;
    }
    rows.push({ id, attempts });
  }
  return { rows, wallMs: Math.round(performance.now() - start) };
}
