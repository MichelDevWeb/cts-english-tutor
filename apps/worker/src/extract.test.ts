import type {
  BetaContentBlockParam,
  BetaMessage,
} from "@anthropic-ai/sdk/resources/beta/messages/messages";
import type { ClaudeRequest, ClaudeTransport, FileUploader } from "@cts/ai";
import { schema, type Db } from "@cts/db";
import { createTestDb } from "@cts/db/testing";
import { asc, eq } from "drizzle-orm";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { runAiJob, type Step, type StoredFile } from "./runner";

class NonRetryable extends Error {}
const nonRetryable = (m: string) => new NonRetryable(m);

/** Runs steps inline, retrying like Workflows (no delay); records step names. */
function fakeStep() {
  const names: string[] = [];
  const step: Step = {
    async do(name, config, fn) {
      names.push(name);
      const limit = config?.retries.limit ?? 0;
      for (let attempt = 1; ; attempt++) {
        try {
          return await fn({ attempt });
        } catch (err) {
          if (err instanceof NonRetryable || attempt > limit) throw err;
        }
      }
    },
    async sleepUntil() {},
  };
  return { step, names };
}

/** The page numbers a request asks for (the "Pages:" line of extract.v1's instruction). */
function requestedPages(req: ClaudeRequest): number[] {
  const content = req.messages[0]!.content as BetaContentBlockParam[];
  const text = content.flatMap((b) => (b.type === "text" ? [b.text] : [])).join("\n");
  const line = /^Pages: (.+)$/m.exec(text)![1]!;
  return line.split(",").map(Number);
}

/** A fake Claude that transcribes whatever pages it is asked for, from a PDF of `pageCount` pages. */
function fakeClaude(pageCount: number, fail?: (pages: number[]) => boolean) {
  return vi.fn<ClaudeTransport>(async (req) => {
    const pages = requestedPages(req);
    if (fail?.(pages)) throw new Error("overloaded");
    const body = {
      documentPageCount: pageCount,
      pages: pages
        .filter((p) => p <= pageCount)
        .map((p) => ({
          pageNo: p,
          markdown: `## Unit 1\n\nTrang ${p}: Điền từ: I ____ to school.`,
          blocks: [
            { kind: "heading", text: "## Unit 1", exerciseNumber: null },
            { kind: "exercise", text: "Điền từ: I ____ to school.", exerciseNumber: "1" },
          ],
          confidence: p === 2 ? 0.7 : 0.95,
          uncertain: p === 2 ? [{ text: "school", reason: "chữ mờ" }] : [],
          printedPageNo: String(p + 7),
        })),
    };
    return {
      id: "msg",
      type: "message",
      role: "assistant",
      model: "claude-opus-5-5",
      content: [{ type: "text", text: JSON.stringify(body), citations: null }],
      stop_reason: "end_turn",
      stop_sequence: null,
      stop_details: null,
      container: null,
      context_management: null,
      usage: { input_tokens: 2_000, output_tokens: 500 },
    } as BetaMessage;
  });
}

const stream = () =>
  new ReadableStream<Uint8Array>({
    start(c) {
      c.enqueue(new Uint8Array([1, 2, 3]));
      c.close();
    },
  });

describe("extract job", () => {
  let db: Db;
  let ownerId: string;
  let files: Map<string, string>;
  let uploader: ReturnType<typeof vi.fn<FileUploader>>;

  beforeEach(async () => {
    db = (await createTestDb()).db as unknown as Db;
    const [u] = await db
      .insert(schema.users)
      .values({ role: "teacher", name: "T", email: "t@example.com" })
      .returning();
    ownerId = u!.id;
    files = new Map();
    let n = 0;
    uploader = vi.fn<FileUploader>(async () => ({ id: `file_${++n}` }));
  });

  async function addDocument(kind: "pdf" | "images", types: string[], owner = ownerId) {
    const [doc] = await db
      .insert(schema.sourceDocuments)
      .values({
        ownerId: owner,
        title: "Tiếng Anh 6 - Unit 1",
        kind,
        storageKey: `documents/${owner}/d/`,
        sha256: "a".repeat(64),
        pageCount: kind === "images" ? types.length : null,
      })
      .returning();
    types.forEach((t, i) => files.set(`documents/${owner}/d/${i}`, t));
    await db
      .insert(schema.aiJobs)
      .values({ id: "job-x", ownerId, type: "extract", input: { documentId: doc!.id } })
      .onConflictDoUpdate({ target: schema.aiJobs.id, set: { status: "queued" } });
    return doc!.id;
  }

  const ctx = (transport: ClaudeTransport) => ({
    db,
    transport,
    uploadFile: uploader,
    dailyCapUsd: 10,
    files: {
      async get(key: string): Promise<StoredFile | null> {
        const type = files.get(key);
        return type ? { body: stream(), contentType: type, size: 3 } : null;
      },
    },
  });
  const pages = (documentId: string) =>
    db
      .select()
      .from(schema.documentPages)
      .where(eq(schema.documentPages.documentId, documentId))
      .orderBy(asc(schema.documentPages.pageNo));
  const job = async () =>
    (await db.select().from(schema.aiJobs).where(eq(schema.aiJobs.id, "job-x")))[0]!;
  const document = async (id: string) =>
    (await db.select().from(schema.sourceDocuments).where(eq(schema.sourceDocuments.id, id)))[0]!;

  it("reads a 14-page PDF in groups of 6: one upload, cached document, every page saved", async () => {
    const id = await addDocument("pdf", ["application/pdf"]);
    const transport = fakeClaude(14);
    const { step } = fakeStep();
    await expect(runAiJob(ctx(transport), step, "job-x", nonRetryable)).resolves.toEqual({
      status: "succeeded",
    });

    expect(uploader).toHaveBeenCalledOnce();
    expect(uploader.mock.calls[0]![0]).toMatchObject({ mediaType: "application/pdf" });
    expect(transport.mock.calls.map(([r]) => requestedPages(r))).toEqual([
      [1, 2, 3, 4, 5, 6],
      [7, 8, 9, 10, 11, 12],
      [13, 14],
    ]);
    const first = transport.mock.calls[0]![0];
    expect(first.messages[0]!.content).toContainEqual({
      type: "document",
      source: { type: "file", file_id: "file_1" },
      cache_control: { type: "ephemeral" },
    });
    expect(first.output_config).toMatchObject({ effort: "medium" });

    const rows = await pages(id);
    expect(rows.map((r) => r.pageNo)).toEqual(Array.from({ length: 14 }, (_, i) => i + 1));
    expect(rows[1]).toMatchObject({
      ocrConfidence: 0.7,
      ocrUncertain: [{ text: "school", reason: "chữ mờ" }],
      printedPageNo: "9",
      ocrError: null,
      layout: [
        { kind: "heading", text: "## Unit 1" },
        { kind: "exercise", text: "Điền từ: I ____ to school.", exerciseNumber: "1" },
      ],
    });
    expect(rows[0]!.ocrMarkdown).toContain("Điền từ: I ____ to school.");
    expect(await document(id)).toMatchObject({ status: "review", pageCount: 14 });
    expect(await job()).toMatchObject({
      status: "succeeded",
      progress: 1,
      output: expect.objectContaining({ pagesDone: 14, pagesFailed: 0, promptRef: "extract.v1" }),
    });
    expect(await db.select().from(schema.aiUsage)).toHaveLength(3);
  });

  it("a group that keeps failing marks only its pages; running again reads only those", async () => {
    const id = await addDocument("pdf", ["application/pdf"]);
    const broken = fakeClaude(14, (p) => p[0] === 7);
    await runAiJob(ctx(broken), fakeStep().step, "job-x", nonRetryable);

    const rows = await pages(id);
    expect(rows.filter((r) => r.ocrError).map((r) => r.pageNo)).toEqual([7, 8, 9, 10, 11, 12]);
    expect(rows.filter((r) => r.ocrMarkdown).length).toBe(8);
    expect(await job()).toMatchObject({
      status: "succeeded",
      output: expect.objectContaining({ pagesDone: 8, pagesFailed: 6 }),
    });
    expect((await document(id)).status).toBe("review");

    const fixed = fakeClaude(14);
    await runAiJob(ctx(fixed), fakeStep().step, "job-x", nonRetryable);
    expect(fixed.mock.calls.map(([r]) => requestedPages(r))).toEqual([[7, 8, 9, 10, 11, 12]]);
    const after = await pages(id);
    expect(after.every((r) => r.ocrMarkdown && r.ocrError === null)).toBe(true);
  });

  it("images: one label and image per page; HEIC pages fail without a call", async () => {
    const id = await addDocument("images", ["image/jpeg", "image/heic", "image/png"]);
    const transport = fakeClaude(3);
    await runAiJob(ctx(transport), fakeStep().step, "job-x", nonRetryable);

    expect(transport).toHaveBeenCalledOnce();
    const content = transport.mock.calls[0]![0].messages[0]!.content as BetaContentBlockParam[];
    expect(content.slice(0, 4)).toEqual([
      { type: "text", text: "Page 1:" },
      { type: "image", source: { type: "file", file_id: "file_1" } },
      { type: "text", text: "Page 3:" },
      { type: "image", source: { type: "file", file_id: "file_2" } },
    ]);
    const rows = await pages(id);
    expect(rows.map((r) => [r.pageNo, r.ocrError])).toEqual([
      [1, null],
      [2, "unsupported_image_type"],
      [3, null],
    ]);
  });

  it("fails without calling Claude when every page fails", async () => {
    const id = await addDocument("images", ["image/heic"]);
    const transport = fakeClaude(1);
    await runAiJob(ctx(transport), fakeStep().step, "job-x", nonRetryable);
    expect(transport).not.toHaveBeenCalled();
    expect(await job()).toMatchObject({ status: "failed", error: "unsupported_image_type" });
    expect((await document(id)).status).toBe("failed");
  });

  it("never reads another teacher's document", async () => {
    const [other] = await db
      .insert(schema.users)
      .values({ role: "teacher", name: "O", email: "o@example.com" })
      .returning();
    await addDocument("pdf", ["application/pdf"], other!.id);
    const transport = fakeClaude(3);
    await runAiJob(ctx(transport), fakeStep().step, "job-x", nonRetryable);
    expect(uploader).not.toHaveBeenCalled();
    expect(transport).not.toHaveBeenCalled();
    expect((await job()).status).toBe("failed");
  });
});
