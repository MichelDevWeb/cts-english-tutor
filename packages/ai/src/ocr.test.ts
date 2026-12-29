import type { BetaMessage } from "@anthropic-ai/sdk/resources/beta/messages/messages";
import type { Db } from "@cts/db";
import { createTestDb } from "@cts/db/testing";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ClaudeOutputError, type ClaudeTransport } from "./claude";
import { claudeOcr } from "./ocr";

const page = (pageNo: number) => ({
  pageNo,
  markdown: `Trang ${pageNo}`,
  blocks: [],
  confidence: 0.9,
  uncertain: [],
  printedPageNo: null,
});

function reply(body: unknown): BetaMessage {
  return {
    id: "m",
    type: "message",
    role: "assistant",
    model: "claude-opus-5-5",
    content: [{ type: "text", text: JSON.stringify(body), citations: null }],
    stop_reason: "end_turn",
    stop_sequence: null,
    stop_details: null,
    container: null,
    context_management: null,
    usage: { input_tokens: 10, output_tokens: 10 },
  } as BetaMessage;
}

describe("claudeOcr", () => {
  let db: Db;
  beforeEach(async () => {
    db = (await createTestDb()).db as unknown as Db;
  });
  const ocr = (transport: ClaudeTransport) => claudeOcr({ db, transport, dailyCapUsd: 1 });
  const pdf = { title: "T", gradeLevel: 6, source: { kind: "pdf" as const, fileId: "f" } };

  it("keeps only the pages asked for, once each, in order", async () => {
    const transport = vi.fn<ClaudeTransport>(async () =>
      reply({ documentPageCount: 9, pages: [page(8), page(7), page(7), page(1)] }),
    );
    const result = await ocr(transport).extract({ ...pdf, pages: [7, 8] });
    expect(result.pages.map((p) => p.pageNo)).toEqual([7, 8]);
    expect(result).toMatchObject({ documentPageCount: 9, promptRef: "extract.v1" });
    const req = transport.mock.calls[0]![0];
    expect(req.max_tokens).toBe(16_000);
  });

  it("pages past the end of the PDF may be missing; others may not", async () => {
    const short = vi.fn(async () => reply({ documentPageCount: 2, pages: [page(1), page(2)] }));
    await expect(ocr(short).extract({ ...pdf, pages: [1, 2, 3, 4] })).resolves.toMatchObject({
      documentPageCount: 2,
    });
    const gap = vi.fn(async () => reply({ documentPageCount: 9, pages: [page(1)] }));
    await expect(ocr(gap).extract({ ...pdf, pages: [1, 2] })).rejects.toThrow("missing pages 2");
  });

  it("rejects an implausible page count", async () => {
    const zero = vi.fn(async () => reply({ documentPageCount: 0, pages: [] }));
    await expect(ocr(zero).extract({ ...pdf, pages: [1] })).rejects.toBeInstanceOf(
      ClaudeOutputError,
    );
  });
});
