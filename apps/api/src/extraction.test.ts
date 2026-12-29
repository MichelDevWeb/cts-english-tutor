import { schema } from "@cts/db";
import type { AiJobView, ExtractionView } from "@cts/shared";
import { eq } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import { pdfBytes, uploadDocument } from "./test/documents";
import { createHarness } from "./test/harness";

async function setup() {
  const h = await createHarness();
  const teacher = await h.staff("teacher", "t@example.com");
  const admin = await h.staff("admin", "admin@example.com");
  const doc = await uploadDocument(h, teacher.cookie, [pdfBytes("unit 1")]);
  return { ...h, teacher, admin, doc };
}

const json = async <T>(res: Response) => (await res.json()) as T;

describe("document extraction", () => {
  it("queues one extract job for the document and shows it as extracting", async () => {
    const s = await setup();
    const res = await s.call("POST", `/documents/${s.doc.id}/extract`, {
      cookie: s.teacher.cookie,
    });
    expect(res.status).toBe(202);
    const { job } = await json<{ job: AiJobView }>(res);
    expect(job).toMatchObject({ type: "extract", status: "queued" });
    expect(s.queued).toEqual([{ jobId: job.id }]);
    const [row] = await s.db.select().from(schema.aiJobs).where(eq(schema.aiJobs.id, job.id));
    expect(row!.input).toEqual({ documentId: s.doc.id });

    const view = await json<ExtractionView>(
      await s.call("GET", `/documents/${s.doc.id}/extraction`, { cookie: s.teacher.cookie }),
    );
    expect(view).toMatchObject({ job: { id: job.id }, pagesDone: 0, pages: [] });
    const doc = await s.call("GET", `/documents/${s.doc.id}`, { cookie: s.teacher.cookie });
    expect((await json<{ document: { status: string } }>(doc)).document.status).toBe("extracting");
  });

  it("refuses a second run while one is in progress", async () => {
    const s = await setup();
    await s.call("POST", `/documents/${s.doc.id}/extract`, { cookie: s.teacher.cookie });
    const again = await s.call("POST", `/documents/${s.doc.id}/extract`, {
      cookie: s.teacher.cookie,
    });
    expect(again.status).toBe(409);
    expect((await json<{ error: string }>(again)).error).toBe("already_running");
    expect(s.queued).toHaveLength(1);
  });

  it("reports pages, uncertain spans and failures; refuses a run when every page is done", async () => {
    const s = await setup();
    const res = await s.call("POST", `/documents/${s.doc.id}/extract`, {
      cookie: s.teacher.cookie,
    });
    const { job } = await json<{ job: AiJobView }>(res);
    // What the worker writes (apps/worker/src/extract.ts).
    await s.db.insert(schema.documentPages).values([
      {
        documentId: s.doc.id,
        pageNo: 1,
        ocrMarkdown: "# Unit 1",
        ocrConfidence: 0.95,
        ocrUncertain: [],
      },
      {
        documentId: s.doc.id,
        pageNo: 2,
        ocrMarkdown: "Điền ____",
        ocrConfidence: 0.6,
        ocrUncertain: [{ text: "Điền", reason: "chữ mờ" }],
      },
      { documentId: s.doc.id, pageNo: 3, ocrError: "overloaded" },
    ]);
    await s.db
      .update(schema.sourceDocuments)
      .set({ pageCount: 3, status: "review" })
      .where(eq(schema.sourceDocuments.id, s.doc.id));
    await s.db
      .update(schema.aiJobs)
      .set({ status: "succeeded" })
      .where(eq(schema.aiJobs.id, job.id));

    const view = await json<ExtractionView>(
      await s.call("GET", `/documents/${s.doc.id}/extraction`, { cookie: s.teacher.cookie }),
    );
    expect(view).toMatchObject({ pageCount: 3, pagesDone: 2, pagesFailed: 1 });
    expect(view.pages.map((p) => [p.pageNo, p.status, p.canSkipReview])).toEqual([
      [1, "done", true],
      [2, "done", false],
      [3, "failed", false],
    ]);
    expect(view.pages[1]!.uncertain).toEqual([{ text: "Điền", reason: "chữ mờ" }]);
    expect(view.pages[2]!.error).toBe("overloaded");

    // A new run is allowed (page 3 is missing) ...
    const retry = await s.call("POST", `/documents/${s.doc.id}/extract`, {
      cookie: s.teacher.cookie,
    });
    expect(retry.status).toBe(202);
    // ... but not once every page has text.
    await s.db
      .update(schema.aiJobs)
      .set({ status: "succeeded" })
      .where(eq(schema.aiJobs.type, "extract"));
    await s.db
      .update(schema.documentPages)
      .set({ ocrMarkdown: "ok", ocrError: null })
      .where(eq(schema.documentPages.pageNo, 3));
    const done = await s.call("POST", `/documents/${s.doc.id}/extract`, {
      cookie: s.teacher.cookie,
    });
    expect(done.status).toBe(409);
  });

  it("an admin's run is owned by the document's teacher (their budget and usage)", async () => {
    const s = await setup();
    const res = await s.call("POST", `/documents/${s.doc.id}/extract`, { cookie: s.admin.cookie });
    expect(res.status).toBe(202);
    const [row] = await s.db.select().from(schema.aiJobs);
    expect(row!.ownerId).toBe(s.teacher.id);
  });
});
