import { readFile } from "node:fs/promises";
import { createServer } from "node:http";

const assets = new Map([
  ["/", "index.html"],
  ["/engine.mjs", "engine.mjs"],
  ["/view.mjs", "view.mjs"],
]);
const server = createServer(async (req, res) => {
  const file = assets.get(req.url);
  if (req.method !== "GET" || !file || req.headers.host !== "127.0.0.1:43279") {
    res.writeHead(404).end();
    return;
  }
  try {
    const data = await readFile(new URL(file, import.meta.url));
    res.writeHead(200, {
      "Content-Type": file.endsWith(".html")
        ? "text/html; charset=utf-8"
        : "text/javascript",
      "Cache-Control": "no-store",
      "Content-Security-Policy":
        "default-src 'none'; script-src 'self'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'",
    });
    res.end(data);
  } catch {
    res.writeHead(500).end();
  }
});
server.listen(43279, "127.0.0.1", () =>
  console.log("AI Agent Engineering Lab · http://127.0.0.1:43279"),
);
