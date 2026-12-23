import { claudeOcr, type ExtractedPage, type OcrProvider, type OcrSource } from "@cts/ai";
import { schema } from "@cts/db";
import {
  CLAUDE_IMAGE_TYPES,
  extractJobInput,
  pageGroups,
  EXTRACT_PAGES_PER_GROUP,
} from "@cts/shared";
import { and, eq, isNotNull, or, sql } from "drizzle-orm";
import {
  BudgetGaveUpError,
  CALL_RETRIES,
  withBudget,
  type JobContext,
  type LoadedJob,
  type MakeNonRetryable,
  type SetJob,
  type Step,
} from "./steps";

const { documentPages, grades, sourceDocuments } = schema;

/** Groups read at the same time once the page count is known. */
export const PARALLEL_GROUPS = 3;

export interface ExtractionSummary {
  documentId: string;
  pageCount: number | null;
  pagesDone: number;
  pagesFailed: number;
  promptRef: string;
  costMicroUsd: number;
  firstError: string | null;
}

interface LoadedDocument {
  id: string;
  title: string;
  kind: "pdf" | "images";
  storageKey: string;
  pageCount: number | null;
  gradeLevel: number | null;
  /** Pages that already have text from an earlier run: never read twice. */
  donePages: number[];
}

const range = (from: number, to: number) =>
  Array.from({ length: Math.max(0, to - from + 1) }, (_, i) => from + i);
const label = (pages: readonly number[]) =>
  pages.length === 1 ? `page ${pages[0]}` : `pages ${pages[0]}-${pages.at(-1)}`;
const errorText = (err: unknown) =>
  (err instanceof Error ? err.message : String(err)).slice(0, 300);

/**
 * Pipeline steps 2 and 3 for one document. The file goes to the Files API once, then Claude
 * reads it EXTRACT_PAGES_PER_GROUP pages at a time; each group's pages are saved as soon as
 * they arrive, so the teacher sees progress page by page. A group that still fails after its
 * retries marks only its own pages failed; running the job again reads only the missing pages.
 */
export async function runExtraction(
  ctx: JobContext,
  step: Step,
  job: LoadedJob,
  setJob: SetJob,
  nonRetryable: MakeNonRetryable,
  provider: OcrProvider = claudeOcr(ctx),
): Promise<ExtractionSummary> {
  const { db } = ctx;
  const input = extractJobInput.safeParse(job.input);
  if (!input.success) throw nonRetryable("invalid job input");
  const documentId = input.data.documentId;

  const doc = await step.do<LoadedDocument>("load document", null, async () => {
    const [row] = await db
      .select({ doc: sourceDocuments, gradeLevel: grades.level })
      .from(sourceDocuments)
      .leftJoin(grades, eq(grades.id, sourceDocuments.gradeId))
      .where(and(eq(sourceDocuments.id, documentId), eq(sourceDocuments.ownerId, job.ownerId)))
      .limit(1);
    if (!row) throw nonRetryable(`document ${documentId} not found`);
    const done = await db
      .select({ pageNo: documentPages.pageNo })
      .from(documentPages)
      .where(and(eq(documentPages.documentId, documentId), isNotNull(documentPages.ocrMarkdown)));
    await db
      .update(sourceDocuments)
      .set({ status: "extracting" })
      .where(eq(sourceDocuments.id, documentId));
    return {
      id: row.doc.id,
      title: row.doc.title,
      kind: row.doc.kind,
      storageKey: row.doc.storageKey,
      pageCount: row.doc.pageCount,
      gradeLevel: row.gradeLevel,
      donePages: done.map((d) => d.pageNo),
    };
  });

  const summary: ExtractionSummary = {
    documentId,
    pageCount: doc.pageCount,
    pagesDone: doc.donePages.length,
    pagesFailed: 0,
    promptRef: "",
    costMicroUsd: 0,
    firstError: null,
  };

  const saveProgress = async () => {
    const [counts] = await db
      .select({ n: sql<number>`count(*)` })
      .from(documentPages)
      .where(
        and(
          eq(documentPages.documentId, documentId),
          or(isNotNull(documentPages.ocrMarkdown), isNotNull(documentPages.ocrError)),
        ),
      );
    const total = summary.pageCount ?? 0;
    const progress = total > 0 ? 0.1 + 0.85 * Math.min(1, (counts?.n ?? 0) / total) : 0.1;
    await setJob({ progress });
  };

  const markFailed = async (pages: readonly number[], error: string) => {
    if (pages.length === 0) return;
    await step.do(`mark ${label(pages)} failed`, null, async () => {
      for (const pageNo of pages) {
        await db
          .insert(documentPages)
          .values({ documentId, pageNo, ocrError: error })
          .onConflictDoUpdate({
            target: [documentPages.documentId, documentPages.pageNo],
            set: { ocrError: error },
          });
      }
      await saveProgress();
      return null;
    });
    summary.pagesFailed += pages.length;
    summary.firstError ??= error;
  };

  // A PDF goes up once and every group refers to it; images go up group by group.
  let pdfFileId: string | null = null;
  if (doc.kind === "pdf") {
    try {
      pdfFileId = await step.do(
        "upload pdf",
        { retries: CALL_RETRIES, timeout: "10 minutes" },
        async () => (await upload(ctx, `${doc.storageKey}0`, "document.pdf")).id,
      );
    } catch (err) {
      throw new Error(`could not upload the PDF: ${errorText(err)}`, { cause: err });
    }
  }

  /** Reads one group; returns false when it failed (its pages are marked failed). */
  const readGroup = async (pages: number[]): Promise<boolean> => {
    let source: OcrSource;
    let readable = pages;
    if (pdfFileId) {
      source = { kind: "pdf", fileId: pdfFileId };
    } else {
      let uploaded: { pageNo: number; fileId: string | null }[];
      try {
        uploaded = await step.do(
          `upload ${label(pages)}`,
          { retries: CALL_RETRIES, timeout: "10 minutes" },
          async () => {
            const out: { pageNo: number; fileId: string | null }[] = [];
            for (const pageNo of pages) {
              out.push({ pageNo, fileId: await uploadImage(ctx, doc.storageKey, pageNo) });
            }
            return out;
          },
        );
      } catch (err) {
        await markFailed(pages, `upload failed: ${errorText(err)}`);
        return false;
      }
      await markFailed(
        uploaded.filter((u) => !u.fileId).map((u) => u.pageNo),
        "unsupported_image_type",
      );
      const images = uploaded.flatMap((u) =>
        u.fileId ? [{ pageNo: u.pageNo, fileId: u.fileId }] : [],
      );
      readable = images.map((i) => i.pageNo);
      if (readable.length === 0) return false;
      source = { kind: "images", images };
    }

    try {
      const result = await withBudget(
        step,
        `extract ${label(readable)}`,
        setJob,
        nonRetryable,
        () =>
          provider.extract({
            title: doc.title,
            gradeLevel: doc.gradeLevel,
            source,
            pages: readable,
            jobId: job.id,
            userId: job.ownerId,
          }),
      );
      // Pages past the end of a PDF whose length was unknown are dropped.
      const count = doc.kind === "pdf" ? result.documentPageCount : (summary.pageCount ?? 0);
      const pagesRead = result.pages.filter((p) => p.pageNo <= count);
      await step.do(`save ${label(readable)}`, null, async () => {
        await savePages(ctx, documentId, pagesRead);
        if (summary.pageCount === null) {
          await db
            .update(sourceDocuments)
            .set({ pageCount: count })
            .where(eq(sourceDocuments.id, documentId));
        }
        summary.pageCount ??= count;
        await saveProgress();
        return null;
      });
      summary.pageCount ??= count;
      summary.pagesDone += pagesRead.length;
      summary.promptRef = result.promptRef;
      summary.costMicroUsd += result.costMicroUsd;
      return true;
    } catch (err) {
      if (err instanceof BudgetGaveUpError) throw err;
      await markFailed(readable, errorText(err));
      return false;
    }
  };

  const done = new Set(doc.donePages);
  if (summary.pageCount === null) {
    // Only Claude knows how long the PDF is: the first group tells us, then the rest follow.
    const first = range(1, EXTRACT_PAGES_PER_GROUP);
    const ok = await readGroup(first);
    if (!ok) {
      // Without a page count the other pages cannot be planned; a new run starts over.
      return summary;
    }
    first.forEach((p) => done.add(p));
  }
  const total = summary.pageCount ?? 0;
  const groups = pageGroups(range(1, total).filter((p) => !done.has(p)));
  for (let i = 0; i < groups.length; i += PARALLEL_GROUPS) {
    await Promise.all(groups.slice(i, i + PARALLEL_GROUPS).map(readGroup));
  }

  await step.do("finish document", null, async () => {
    const [row] = await db
      .select({ n: sql<number>`count(*)` })
      .from(documentPages)
      .where(and(eq(documentPages.documentId, documentId), isNotNull(documentPages.ocrMarkdown)));
    await db
      .update(sourceDocuments)
      .set({ status: (row?.n ?? 0) > 0 ? "review" : "failed" })
      .where(eq(sourceDocuments.id, documentId));
    return null;
  });
  return summary;
}

async function upload(ctx: JobContext, key: string, name: string) {
  if (!ctx.uploadFile) throw new Error("Files API upload is not configured");
  const file = await ctx.files.get(key);
  if (!file) throw new Error(`file ${key} is missing from storage`);
  return ctx.uploadFile({
    body: file.body,
    name,
    mediaType: file.contentType ?? "application/octet-stream",
  });
}

/** Uploads page `pageNo`'s image, or returns null for a type Claude cannot read (HEIC). */
async function uploadImage(ctx: JobContext, storageKey: string, pageNo: number) {
  const key = `${storageKey}${pageNo - 1}`;
  const file = await ctx.files.get(key);
  if (!file) throw new Error(`file ${key} is missing from storage`);
  if (!(CLAUDE_IMAGE_TYPES as readonly string[]).includes(file.contentType ?? "")) {
    await file.body.cancel();
    return null;
  }
  if (!ctx.uploadFile) throw new Error("Files API upload is not configured");
  const { id } = await ctx.uploadFile({
    body: file.body,
    name: `page-${pageNo}`,
    mediaType: file.contentType!,
  });
  return id;
}

/** Upserts extracted pages. The teacher's edits (edited_markdown) are never touched. */
async function savePages(ctx: JobContext, documentId: string, pages: ExtractedPage[]) {
  for (const p of pages) {
    const values = {
      ocrMarkdown: p.markdown,
      ocrConfidence: Math.min(1, Math.max(0, p.confidence)),
      layout: p.blocks.map((b) => ({
        kind: b.kind,
        text: b.text,
        ...(b.exerciseNumber ? { exerciseNumber: b.exerciseNumber } : {}),
      })),
      ocrUncertain: p.uncertain,
      printedPageNo: p.printedPageNo,
      ocrError: null,
    };
    await ctx.db
      .insert(documentPages)
      .values({ documentId, pageNo: p.pageNo, ...values })
      .onConflictDoUpdate({
        target: [documentPages.documentId, documentPages.pageNo],
        set: values,
      });
  }
}
