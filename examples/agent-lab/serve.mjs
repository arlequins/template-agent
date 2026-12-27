import { readFile } from "node:fs/promises";
import { createServer } from "node:http";

const assets = new Map([
  ["/", "index.html"],
  ...[
    "engine.mjs",
    "view.mjs",
    "replay.html",
    "replay.css",
    "replay.mjs",
    "copy.mjs",
    "report.mjs",
    "suite.mjs",
    "baseline.json",
  ].map((file) => [`/${file}`, file]),
]);
const types = {
  html: "text/html; charset=utf-8",
  css: "text/css; charset=utf-8",
  mjs: "text/javascript",
  json: "application/json",
};
const server = createServer(async (req, res) => {
  const file = assets.get(req.url?.split("?")[0]);
  if (req.method !== "GET" || !file || req.headers.host !== "127.0.0.1:43279") {
    res.writeHead(404).end();
    return;
  }
  try {
    const data = await readFile(new URL(file, import.meta.url));
    res.writeHead(200, {
      "Content-Type": types[file.split(".").at(-1)],
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy":
        "default-src 'none'; connect-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'",
    });
    res.end(data);
  } catch {
    res.writeHead(500).end();
  }
});
server.listen(43279, "127.0.0.1", () =>
  console.log("AI Agent Engineering Lab · http://127.0.0.1:43279/replay.html"),
);
