// TEST-ONLY mock of an OpenAI-compatible transcription endpoint.
import { createServer } from "node:http";

createServer((req, res) => {
  if (req.method === "POST" && req.url === "/v1/audio/transcriptions") {
    let size = 0;
    req.on("data", (c) => (size += c.length));
    req.on("end", () => {
      const ok = req.headers.authorization === "Bearer test-key" && size > 0;
      res.writeHead(ok ? 200 : 401, { "content-type": "application/json" });
      res.end(JSON.stringify(ok ? { text: "assalomu aleykum ismingiz nima" } : { error: "unauthorized" }));
    });
    return;
  }
  res.writeHead(404).end();
}).listen(3299, "127.0.0.1");
