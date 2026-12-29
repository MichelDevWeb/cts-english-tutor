// Local stand-in for the streaming Messages API: lets you run AI jobs end to end without spending.
// Usage: node apps/worker/scripts/mock-claude.mjs, then ANTHROPIC_BASE_URL=http://localhost:9999 in apps/worker/.dev.vars.
// GET /log shows the requests it received. POST /v1/files answers like the Files API.
// Extraction requests (extract.v1) get a made-up transcription of the pages they ask for;
// MOCK_PDF_PAGES sets how many pages the "PDF" has (default 8).
import http from "node:http";
const log = [];
let files = 0;
const PDF_PAGES = Number(process.env.MOCK_PDF_PAGES ?? 8);

function replyFor(request) {
  const blocks = request.messages?.[0]?.content;
  const text = Array.isArray(blocks)
    ? blocks.flatMap((b) => (b.type === "text" ? [b.text] : [])).join("\n")
    : String(blocks ?? "");
  const pagesLine = /^Pages: (.+)$/m.exec(text);
  if (!pagesLine) {
    return {
      example: "She has lived in Hue for ten years.",
      explanationVi: "Câu dùng thì hiện tại hoàn thành với 'for'.",
    };
  }
  const images = Array.isArray(blocks) ? blocks.filter((b) => b.type === "image").length : 0;
  const count = images > 0 ? images : PDF_PAGES;
  const pages = pagesLine[1]
    .split(",")
    .map(Number)
    .filter((p) => images > 0 || p <= count);
  return {
    documentPageCount: count,
    pages: pages.map((p) => ({
      pageNo: p,
      markdown: `## Unit 1: My new school\n\n**Bài ${p}.** Điền từ còn thiếu: I ____ to school by bike.\n\n| Từ | Nghĩa |\n| --- | --- |\n| uniform | đồng phục |\n\n[Hình: hai bạn nhỏ đi xe đạp đến trường]`,
      blocks: [
        { kind: "heading", text: "## Unit 1: My new school", exerciseNumber: null },
        {
          kind: "exercise",
          text: "Điền từ còn thiếu: I ____ to school by bike.",
          exerciseNumber: String(p),
        },
        {
          kind: "vocab_table",
          text: "| Từ | Nghĩa |\n| --- | --- |\n| uniform | đồng phục |",
          exerciseNumber: null,
        },
        { kind: "image", text: "[Hình: hai bạn nhỏ đi xe đạp đến trường]", exerciseNumber: null },
      ],
      confidence: p % 3 === 2 ? 0.72 : 0.96,
      uncertain: p % 3 === 2 ? [{ text: "uniform", reason: "chữ mờ" }] : [],
      printedPageNo: String(p + 7),
    })),
  };
}
http
  .createServer((req, res) => {
    let body = "";
    req.on("data", (c) => (body += c));
    req.on("end", () => {
      if (req.url === "/log") {
        res.end(JSON.stringify(log));
        return;
      }
      if (req.url?.startsWith("/v1/files")) {
        const id = `file_mock_${++files}`;
        log.push({ url: req.url, bytes: body.length });
        res.writeHead(200, { "content-type": "application/json" });
        res.end(
          JSON.stringify({
            id,
            type: "file",
            filename: "upload",
            mime_type: "application/pdf",
            size_bytes: body.length,
            created_at: new Date().toISOString(),
            downloadable: false,
          }),
        );
        return;
      }
      const parsed = JSON.parse(body || "{}");
      log.push({ url: req.url, beta: req.headers["anthropic-beta"], body: parsed });
      const text = JSON.stringify(replyFor(parsed));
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
