import { sql } from "drizzle-orm";
import {
  check,
  index,
  integer,
  real,
  sqliteTable,
  text,
  uniqueIndex,
} from "drizzle-orm/sqlite-core";
import { baseColumns, inList } from "./common";
import { grades, units } from "./curriculum";
import { AI_JOB_STATUSES, AI_JOB_TYPES, DOCUMENT_KINDS, DOCUMENT_STATUSES } from "./enums";
import { ownerId, users } from "./users";

/**
 * Embedding size of the vectors stored in Cloudflare Vectorize for document chunks.
 * 768 keeps about 6,500 chunks inside the Vectorize free tier (5M stored dimensions).
 */
export const EMBEDDING_DIMENSIONS = 768;

export const sourceDocuments = sqliteTable(
  "source_documents",
  {
    ...baseColumns,
    ownerId: ownerId(),
    title: text().notNull(),
    kind: text({ enum: DOCUMENT_KINDS }).notNull(),
    /** Grade the document is for; set even when no Unit is chosen. */
    gradeId: text().references(() => grades.id, { onDelete: "set null" }),
    unitId: text().references(() => units.id, { onDelete: "set null" }),
    status: text({ enum: DOCUMENT_STATUSES }).notNull().default("uploaded"),
    pageCount: integer(),
    /** R2 key prefix: file i (0-based) is stored at `${storageKey}${i}`. */
    storageKey: text().notNull(),
    /** SHA-256 of the uploaded bytes, so re-uploads reuse extraction results. */
    sha256: text().notNull(),
    sizeBytes: integer(),
  },
  (t) => [
    index("source_documents_owner_idx").on(t.ownerId),
    uniqueIndex("source_documents_owner_sha_uq").on(t.ownerId, t.sha256),
    check("source_documents_kind_ck", inList(t.kind, DOCUMENT_KINDS)),
    check("source_documents_status_ck", inList(t.status, DOCUMENT_STATUSES)),
  ],
);

export interface LayoutBlock {
  kind:
    | "heading"
    | "paragraph"
    | "table"
    | "exercise"
    | "vocab_table"
    | "grammar_box"
    | "image"
    | "handwriting";
  text: string;
  exerciseNumber?: string;
}

/** A passage the extractor was unsure about, highlighted on the OCR review screen (T1.5). */
export interface UncertainSpan {
  text: string;
  reason: string;
}

export const documentPages = sqliteTable(
  "document_pages",
  {
    ...baseColumns,
    documentId: text()
      .notNull()
      .references(() => sourceDocuments.id, { onDelete: "cascade" }),
    pageNo: integer().notNull(),
    imageKey: text(),
    hasTextLayer: integer({ mode: "boolean" }).notNull().default(false),
    ocrMarkdown: text(),
    ocrConfidence: real(),
    editedMarkdown: text(),
    layout: text({ mode: "json" }).$type<LayoutBlock[]>(),
    ocrUncertain: text({ mode: "json" }).$type<UncertainSpan[]>(),
    /** Why extraction failed for this page; cleared when a later run succeeds. */
    ocrError: text(),
    /** The page number printed on the page, when the extractor saw one (helps the teacher check). */
    printedPageNo: text(),
  },
  (t) => [
    uniqueIndex("document_pages_doc_page_uq").on(t.documentId, t.pageNo),
    check(
      "document_pages_confidence_range",
      sql`${t.ocrConfidence} is null or ${t.ocrConfidence} between 0 and 1`,
    ),
  ],
);

/** Text chunks for citations and search. The embedding lives in Vectorize under `vectorId`. */
export const documentChunks = sqliteTable(
  "document_chunks",
  {
    ...baseColumns,
    documentId: text()
      .notNull()
      .references(() => sourceDocuments.id, { onDelete: "cascade" }),
    pageFrom: integer().notNull(),
    pageTo: integer().notNull(),
    content: text().notNull(),
    vectorId: text(),
  },
  (t) => [
    index("document_chunks_doc_idx").on(t.documentId),
    uniqueIndex("document_chunks_vector_uq").on(t.vectorId),
  ],
);

export const aiJobs = sqliteTable(
  "ai_jobs",
  {
    ...baseColumns,
    ownerId: ownerId(),
    type: text({ enum: AI_JOB_TYPES }).notNull(),
    /** What the job works on, e.g. { documentId } or { contentItemId }. */
    input: text({ mode: "json" }).$type<Record<string, unknown>>().notNull(),
    status: text({ enum: AI_JOB_STATUSES }).notNull().default("queued"),
    progress: real().notNull().default(0),
    error: text(),
    attempts: integer().notNull().default(0),
    /** Result of a finished job (small results only; large outputs go to their own tables). */
    output: text({ mode: "json" }).$type<Record<string, unknown>>(),
    /** Cloudflare Workflow instance id. */
    workflowInstanceId: text(),
  },
  (t) => [
    index("ai_jobs_owner_status_idx").on(t.ownerId, t.status),
    check("ai_jobs_type_ck", inList(t.type, AI_JOB_TYPES)),
    check("ai_jobs_status_ck", inList(t.status, AI_JOB_STATUSES)),
  ],
);

export const aiUsage = sqliteTable(
  "ai_usage",
  {
    ...baseColumns,
    jobId: text().references(() => aiJobs.id, { onDelete: "set null" }),
    userId: text().references(() => users.id, { onDelete: "set null" }),
    model: text().notNull(),
    inputTokens: integer().notNull(),
    outputTokens: integer().notNull(),
    cacheReadTokens: integer().notNull().default(0),
    /** Cost in millionths of a USD, kept as an integer to avoid float drift. */
    costMicroUsd: integer().notNull(),
  },
  (t) => [index("ai_usage_created_idx").on(t.createdAt), index("ai_usage_user_idx").on(t.userId)],
);
