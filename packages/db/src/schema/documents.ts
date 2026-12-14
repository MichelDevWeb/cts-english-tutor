import { sql } from "drizzle-orm";
import {
  bigint,
  boolean,
  check,
  index,
  integer,
  jsonb,
  numeric,
  pgTable,
  real,
  smallint,
  text,
  uniqueIndex,
  uuid,
  vector,
} from "drizzle-orm/pg-core";
import { baseColumns } from "./common";
import { units } from "./curriculum";
import { aiJobStatusEnum, aiJobTypeEnum, documentKindEnum, documentStatusEnum } from "./enums";
import { ownerId, users } from "./users";

/**
 * Embedding size for document_chunks. Matches 1024-dim embedding models;
 * change together with a migration if the embedding provider changes.
 */
export const EMBEDDING_DIMENSIONS = 1024;

export const sourceDocuments = pgTable(
  "source_documents",
  {
    ...baseColumns,
    ownerId: ownerId(),
    title: text().notNull(),
    kind: documentKindEnum().notNull(),
    unitId: uuid().references(() => units.id, { onDelete: "set null" }),
    status: documentStatusEnum().notNull().default("uploaded"),
    pageCount: integer(),
    storageKey: text().notNull(),
    /** SHA-256 of the uploaded bytes, so re-uploads reuse extraction results. */
    sha256: text().notNull(),
    sizeBytes: bigint({ mode: "number" }),
  },
  (t) => [
    index("source_documents_owner_idx").on(t.ownerId),
    uniqueIndex("source_documents_owner_sha_uq").on(t.ownerId, t.sha256),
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

export const documentPages = pgTable(
  "document_pages",
  {
    ...baseColumns,
    documentId: uuid()
      .notNull()
      .references(() => sourceDocuments.id, { onDelete: "cascade" }),
    pageNo: smallint().notNull(),
    imageKey: text(),
    hasTextLayer: boolean().notNull().default(false),
    ocrMarkdown: text(),
    ocrConfidence: real(),
    editedMarkdown: text(),
    layout: jsonb().$type<LayoutBlock[]>(),
  },
  (t) => [
    uniqueIndex("document_pages_doc_page_uq").on(t.documentId, t.pageNo),
    check(
      "document_pages_confidence_range",
      sql`${t.ocrConfidence} is null or ${t.ocrConfidence} between 0 and 1`,
    ),
  ],
);

export const documentChunks = pgTable(
  "document_chunks",
  {
    ...baseColumns,
    documentId: uuid()
      .notNull()
      .references(() => sourceDocuments.id, { onDelete: "cascade" }),
    pageFrom: smallint().notNull(),
    pageTo: smallint().notNull(),
    content: text().notNull(),
    embedding: vector({ dimensions: EMBEDDING_DIMENSIONS }),
  },
  (t) => [
    index("document_chunks_doc_idx").on(t.documentId),
    index("document_chunks_embedding_idx").using("hnsw", t.embedding.op("vector_cosine_ops")),
  ],
);

export const aiJobs = pgTable(
  "ai_jobs",
  {
    ...baseColumns,
    ownerId: ownerId(),
    type: aiJobTypeEnum().notNull(),
    /** What the job works on, e.g. { documentId } or { contentItemId }. */
    input: jsonb().$type<Record<string, unknown>>().notNull(),
    status: aiJobStatusEnum().notNull().default("queued"),
    progress: real().notNull().default(0),
    error: text(),
    attempts: smallint().notNull().default(0),
    queueJobId: text(),
  },
  (t) => [index("ai_jobs_owner_status_idx").on(t.ownerId, t.status)],
);

export const aiUsage = pgTable(
  "ai_usage",
  {
    ...baseColumns,
    jobId: uuid().references(() => aiJobs.id, { onDelete: "set null" }),
    userId: uuid().references(() => users.id, { onDelete: "set null" }),
    model: text().notNull(),
    inputTokens: integer().notNull(),
    outputTokens: integer().notNull(),
    cacheReadTokens: integer().notNull().default(0),
    costUsd: numeric({ precision: 12, scale: 6 }).notNull(),
  },
  (t) => [index("ai_usage_created_idx").on(t.createdAt), index("ai_usage_user_idx").on(t.userId)],
);
