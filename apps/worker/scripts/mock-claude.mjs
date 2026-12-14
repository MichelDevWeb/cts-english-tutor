// Local stand-in for the streaming Messages API: lets you run AI jobs end to end without spending.
// Usage: node apps/worker/scripts/mock-claude.mjs, then ANTHROPIC_BASE_URL=http://localhost:9999 in apps/worker/.dev.vars.
// GET /log shows the requests it received.
import http from "node:http";
const log = [];
http
  .createServer((req, res) => {
    let body = "";
    req.on("data", (c) => (body += c));
    req.on("end", () => {
      if (req.url === "/log") {
        res.end(JSON.stringify(log));
        return;
      }
      const parsed = JSON.parse(body || "{}");
      log.push({ url: req.url, beta: req.headers["anthropic-beta"], body: parsed });
      const text = JSON.stringify({
        example: "She has lived in Hue for ten years.",
        explanationVi: "Câu dùng thì hiện tại hoàn thành với 'for'.",
      });
      const ev = (type, data) => `event: ${type}\ndata: ${JSON.stringify({ type, ...data })}\n\n`;
      res.writeHead(200, { "content-type": "text/event-stream" });
      res.write(
        ev("message_start", {
          message: {
            id: "msg_mock",
            type: "message",
            role: "assistant",
            model: "claude-opus-5-5",
            content: [],
            stop_reason: null,
            stop_sequence: null,
            usage: {
              input_tokens: 812,
              output_tokens: 1,
              cache_read_input_tokens: 0,
              cache_creation_input_tokens: 0,
            },
          },
        }),
      );
      res.write(ev("content_block_start", { index: 0, content_block: { type: "text", text: "" } }));
      res.write(ev("content_block_delta", { index: 0, delta: { type: "text_delta", text } }));
      res.write(ev("content_block_stop", { index: 0 }));
      res.write(
        ev("message_delta", {
          delta: { stop_reason: "end_turn", stop_sequence: null },
          usage: { output_tokens: 245 },
        }),
      );
      res.write(ev("message_stop", {}));
      res.end();
    });
  })
  .listen(9999, () => console.log("mock on 9999"));
