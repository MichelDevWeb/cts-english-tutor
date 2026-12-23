import { schema } from "@cts/db";
import {
  completeUploadSchema,
  createUploadSchema,
  documentSha256,
  documentStoragePrefix,
  listDocumentsQuerySchema,
  SKIP_REVIEW_CONFIDENCE,
  type DocumentPageView,
  type DocumentView,
  type DuplicateDocument,
  type ExtractionView,
  type UploadPlan,
} from "@cts/shared";
import { and, asc, desc, eq, sql, type SQL } from "drizzle-orm";
import { Hono } from "hono";
import type { AppEnv, Deps, SessionUser } from "../env";
import { HttpError, readJson } from "../http";
import { ChecksumMismatchError } from "../lib/storage";
import { signUploadToken, verifyUploadToken } from "../lib/upload-token";
import { requireRole } from "../middleware";
import { jobView } from "./jobs";

const { aiJobs, documentPages, grades, sourceDocuments, textbooks, units } = schema;

/** How long an upload URL stays valid. A 100 MB file on a slow connection needs a while. */
const UPLOAD_TTL_MS = 60 * 60 * 1000;

type DocumentRow = typeof sourceDocuments.$inferSelect;

function fileCount(row: Pick<DocumentRow, "kind" | "pageCount">): number {
  return row.kind === "pdf" ? 1 : (row.pageCount ?? 0);
}

const viewColumns = {
  doc: sourceDocuments,
  gradeLevel: grades.level,
  unitNumber: units.number,
  unitTitle: units.title,
};

function view(r: {
  doc: DocumentRow;
  gradeLevel: number | null;
  unitNumber: number | null;
  unitTitle: string | null;
}): DocumentView {
  return {
    id: r.doc.id,
    title: r.doc.title,
    kind: r.doc.kind,
    status: r.doc.status,
    gradeLevel: r.gradeLevel,
    unitId: r.doc.unitId,
    unitNumber: r.unitNumber,
    unitTitle: r.unitTitle,
    pageCount: r.doc.pageCount,
    fileCount: fileCount(r.doc),
    sizeBytes: r.doc.sizeBytes,
    sha256: r.doc.sha256,
    createdAt: r.doc.createdAt.toISOString(),
  };
}

function selectViews(deps: Deps, where: SQL | undefined) {
  return deps.db
    .select(viewColumns)
    .from(sourceDocuments)
    .leftJoin(grades, eq(sourceDocuments.gradeId, grades.id))
    .leftJoin(units, eq(sourceDocuments.unitId, units.id))
    .where(where);
}

/** Admins see every document; teachers only their own. Anything else is a 404. */
function ownedBy(user: SessionUser, id?: string): SQL | undefined {
  const own = user.role === "admin" ? undefined : eq(sourceDocuments.ownerId, user.id);
  return id ? and(eq(sourceDocuments.id, id), own) : own;
}

async function findDuplicate(
  deps: Deps,
  ownerId: string,
  sha256: string,
): Promise<DuplicateDocument | null> {
  const [dup] = await deps.db
    .select({ id: sourceDocuments.id, title: sourceDocuments.title })
    .from(sourceDocuments)
    .where(and(eq(sourceDocuments.ownerId, ownerId), eq(sourceDocuments.sha256, sha256)))
    .limit(1);
  return dup ?? null;
}

/** Grade id for a level, checking that the Unit (if any) belongs to that grade. */
async function resolveGradeAndUnit(
  deps: Deps,
  gradeLevel: number,
  unitId: string | null | undefined,
): Promise<{ gradeId: string; unitId: string | null }> {
  const [grade] = await deps.db
    .select({ id: grades.id })
    .from(grades)
    .where(eq(grades.level, gradeLevel))
    .limit(1);
  if (!grade) throw new HttpError(400, "invalid_input", "unknown grade");
  if (!unitId) return { gradeId: grade.id, unitId: null };
  const [unit] = await deps.db
    .select({ id: units.id })
    .from(units)
    .innerJoin(textbooks, eq(units.textbookId, textbooks.id))
    .where(and(eq(units.id, unitId), eq(textbooks.gradeId, grade.id)))
    .limit(1);
  if (!unit) throw new HttpError(400, "invalid_input", "unit does not belong to this grade");
  return { gradeId: grade.id, unitId: unit.id };
}

/** The latest extract job of a document (ai_jobs.input holds { documentId }). */
async function latestExtractJob(deps: Deps, doc: Pick<DocumentRow, "id" | "ownerId">) {
  const [job] = await deps.db
    .select()
    .from(aiJobs)
    .where(
      and(
        eq(aiJobs.ownerId, doc.ownerId),
        eq(aiJobs.type, "extract"),
        sql`json_extract(${aiJobs.input}, '$.documentId') = ${doc.id}`,
      ),
    )
    .orderBy(desc(aiJobs.createdAt))
    .limit(1);
  return job ?? null;
}

function pageView(p: typeof documentPages.$inferSelect): DocumentPageView {
  const done = p.ocrMarkdown !== null;
  return {
    pageNo: p.pageNo,
    status: done ? "done" : "failed",
    markdown: p.editedMarkdown ?? p.ocrMarkdown,
    edited: p.editedMarkdown !== null,
    confidence: p.ocrConfidence,
    uncertain: p.ocrUncertain ?? [],
    printedPageNo: p.printedPageNo,
    error: done ? null : p.ocrError,
    canSkipReview: done && (p.ocrConfidence ?? 0) >= SKIP_REVIEW_CONFIDENCE,
  };
}

function isUniqueViolation(err: unknown): boolean {
  for (let e: unknown = err; e instanceof Error; e = e.cause) {
    if (/UNIQUE constraint failed/i.test(e.message)) return true;
  }
  return false;
}

/**
 * Document library (T1.2). Upload flow:
 * 1. POST /documents/uploads: metadata + per-file SHA-256 and size. Returns 409 `duplicate` if the
 *    teacher already has this document, otherwise one signed PUT URL per file.
 * 2. PUT /uploads/:token for each file: streamed into R2, which checks the SHA-256.
 * 3. POST /documents: the API checks every file in R2 and records the document.
 */
export const documentRoutes = new Hono<AppEnv>()
  .use("/documents", requireRole("teacher", "admin"))
  .use("/documents/*", requireRole("teacher", "admin"))

  .post("/documents/uploads", async (c) => {
    const input = await readJson(c, createUploadSchema);
    const deps = c.var.deps;
    const user = c.var.user;
    const sha256 = await documentSha256(input.files.map((f) => f.sha256));
    const dup = await findDuplicate(deps, user.id, sha256);
    if (dup) return c.json({ error: "duplicate", document: dup }, 409);
    await resolveGradeAndUnit(deps, input.gradeLevel, input.unitId);

    const uploadId = crypto.randomUUID();
    const exp = Date.now() + UPLOAD_TTL_MS;
    const uploads = await Promise.all(
      input.files.map(async (f, index) => {
        const token = await signUploadToken(
          { ownerId: user.id, uploadId, index, ...f, exp },
          deps.uploadSecret,
        );
        return {
          url: `${deps.uploadBaseUrl}/api/uploads/${token}`,
          method: "PUT" as const,
          headers: { "content-type": f.contentType },
        };
      }),
    );
    const plan: UploadPlan = {
      uploadId,
      sha256,
      expiresAt: new Date(exp).toISOString(),
      uploads,
    };
    return c.json(plan, 201);
  })

  .post("/documents", async (c) => {
    const input = await readJson(c, completeUploadSchema);
    const deps = c.var.deps;
    const user = c.var.user;
    const sha256 = await documentSha256(input.files.map((f) => f.sha256));
    const { gradeId, unitId } = await resolveGradeAndUnit(deps, input.gradeLevel, input.unitId);

    // The key prefix comes from the session, so a teacher can only complete their own upload.
    const prefix = documentStoragePrefix(user.id, input.uploadId);
    const stored = await Promise.all(input.files.map((_, i) => deps.files.head(`${prefix}${i}`)));
    const bad = stored.findIndex(
      (s, i) => !s || s.size !== input.files[i]!.size || s.sha256 !== input.files[i]!.sha256,
    );
    if (bad !== -1) {
      throw new HttpError(409, "upload_incomplete", `file ${bad} is missing or does not match`);
    }

    const dup = await findDuplicate(deps, user.id, sha256);
    if (dup) return c.json({ error: "duplicate", document: dup }, 409);
    try {
      await deps.db.insert(sourceDocuments).values({
        id: input.uploadId,
        ownerId: user.id,
        title: input.title,
        kind: input.kind,
        gradeId,
        unitId,
        status: "uploaded",
        pageCount: input.kind === "images" ? input.files.length : null,
        storageKey: prefix,
        sha256,
        sizeBytes: input.files.reduce((n, f) => n + f.size, 0),
      });
    } catch (err) {
      if (!isUniqueViolation(err)) throw err;
      // Two tabs finishing the same file at once, or the same upload completed twice.
      const again = await findDuplicate(deps, user.id, sha256);
      if (again) return c.json({ error: "duplicate", document: again }, 409);
      throw new HttpError(409, "already_completed");
    }
    const [row] = await selectViews(deps, eq(sourceDocuments.id, input.uploadId));
    return c.json({ document: view(row!) }, 201);
  })

  .get("/documents", async (c) => {
    const parsed = listDocumentsQuerySchema.safeParse(c.req.query());
    if (!parsed.success) throw new HttpError(400, "invalid_input");
    const q = parsed.data;
    const filters: (SQL | undefined)[] = [ownedBy(c.var.user)];
    if (q.q) {
      // instr() needs no LIKE escaping; lower() folds ASCII letters only.
      filters.push(sql`instr(lower(${sourceDocuments.title}), ${q.q.toLowerCase()}) > 0`);
    }
    if (q.gradeLevel) filters.push(eq(grades.level, q.gradeLevel));
    if (q.unitId) filters.push(eq(sourceDocuments.unitId, q.unitId));
    if (q.status) filters.push(eq(sourceDocuments.status, q.status));
    const rows = await selectViews(c.var.deps, and(...filters))
      .orderBy(desc(sourceDocuments.createdAt))
      .limit(100);
    return c.json({ documents: rows.map(view) });
  })

  .get("/documents/:id", async (c) => {
    const [row] = await selectViews(c.var.deps, ownedBy(c.var.user, c.req.param("id")));
    if (!row) throw new HttpError(404, "not_found");
    return c.json({ document: view(row) });
  })

  /**
   * Starts extraction (T1.3). Reads only pages without text yet, so after a partial failure it
   * retries just the failed pages. 409 while a run is in progress or when every page is done.
   */
  .post("/documents/:id/extract", async (c) => {
    const deps = c.var.deps;
    const [doc] = await deps.db
      .select()
      .from(sourceDocuments)
      .where(ownedBy(c.var.user, c.req.param("id")))
      .limit(1);
    if (!doc) throw new HttpError(404, "not_found");
    const last = await latestExtractJob(deps, doc);
    if (last && ["queued", "running", "waiting_budget"].includes(last.status)) {
      return c.json({ error: "already_running", job: jobView(last) }, 409);
    }
    if (doc.pageCount !== null) {
      const [done] = await deps.db
        .select({ n: sql<number>`count(*)` })
        .from(documentPages)
        .where(
          and(eq(documentPages.documentId, doc.id), sql`${documentPages.ocrMarkdown} is not null`),
        );
      if ((done?.n ?? 0) >= doc.pageCount) throw new HttpError(409, "already_extracted");
    }

    // The job belongs to the document's owner, whose budget and usage it counts against.
    const [job] = await deps.db
      .insert(aiJobs)
      .values({ ownerId: doc.ownerId, type: "extract", input: { documentId: doc.id } })
      .returning();
    try {
      await deps.enqueue({ jobId: job!.id });
    } catch (err) {
      console.error(err);
      await deps.db
        .update(aiJobs)
        .set({ status: "failed", error: "could not enqueue" })
        .where(eq(aiJobs.id, job!.id));
      return c.json({ error: "queue_unavailable" }, 503);
    }
    await deps.db
      .update(sourceDocuments)
      .set({ status: "extracting" })
      .where(eq(sourceDocuments.id, doc.id));
    return c.json({ job: jobView(job!) }, 202);
  })

  /** Extraction progress and the text of every page read so far. */
  .get("/documents/:id/extraction", async (c) => {
    const deps = c.var.deps;
    const [doc] = await deps.db
      .select()
      .from(sourceDocuments)
      .where(ownedBy(c.var.user, c.req.param("id")))
      .limit(1);
    if (!doc) throw new HttpError(404, "not_found");
    const [job, rows] = await Promise.all([
      latestExtractJob(deps, doc),
      deps.db
        .select()
        .from(documentPages)
        .where(eq(documentPages.documentId, doc.id))
        .orderBy(asc(documentPages.pageNo)),
    ]);
    const pages = rows.filter((p) => p.ocrMarkdown !== null || p.ocrError !== null).map(pageView);
    const view: ExtractionView = {
      job: job ? jobView(job) : null,
      pageCount: doc.pageCount,
      pagesDone: pages.filter((p) => p.status === "done").length,
      pagesFailed: pages.filter((p) => p.status === "failed").length,
      pages,
    };
    return c.json(view);
  })

  .get("/documents/:id/files/:index", async (c) => {
    const deps = c.var.deps;
    const [doc] = await deps.db
      .select()
      .from(sourceDocuments)
      .where(ownedBy(c.var.user, c.req.param("id")))
      .limit(1);
    const index = Number(c.req.param("index"));
    if (!doc || !Number.isInteger(index) || index < 0 || index >= fileCount(doc)) {
      throw new HttpError(404, "not_found");
    }
    const file = await deps.files.get(`${doc.storageKey}${index}`);
    if (!file) throw new HttpError(404, "not_found");
    return new Response(file.body, {
      headers: {
        "content-type": file.contentType ?? "application/octet-stream",
        "content-length": String(file.size),
        "cache-control": "private, max-age=300",
      },
    });
  });

/** The signed upload URL. No session: the token is the permission (see lib/upload-token.ts). */
export const uploadRoutes = new Hono<AppEnv>().put("/uploads/:token", async (c) => {
  const deps = c.var.deps;
  const claims = await verifyUploadToken(c.req.param("token"), deps.uploadSecret);
  if (!claims) throw new HttpError(403, "invalid_upload_url");
  const length = Number(c.req.header("content-length"));
  if (length !== claims.size) {
    throw new HttpError(400, "size_mismatch", `expected ${claims.size} bytes`);
  }
  const body = c.req.raw.body;
  if (!body) throw new HttpError(400, "empty_body");
  try {
    await deps.files.put(
      `${documentStoragePrefix(claims.ownerId, claims.uploadId)}${claims.index}`,
      body,
      { sha256: claims.sha256, contentType: claims.contentType, size: claims.size },
    );
  } catch (err) {
    if (err instanceof ChecksumMismatchError) throw new HttpError(400, "checksum_mismatch");
    throw err;
  }
  return c.body(null, 204);
});
