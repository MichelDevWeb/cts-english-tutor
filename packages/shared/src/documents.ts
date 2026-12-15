import { z } from "zod";
import { gradeLevelSchema } from "./curriculum";

/**
 * Source documents (T1.2): a teacher uploads a PDF or a set of page images, tagged with a
 * grade and optionally a Unit. Bytes go straight to R2 through a short-lived upload URL;
 * the API never buffers a file.
 */

export const DOCUMENT_KINDS = ["pdf", "images"] as const;
export const documentKindSchema = z.enum(DOCUMENT_KINDS);
export type DocumentKind = z.infer<typeof documentKindSchema>;

export const DOCUMENT_STATUSES = ["uploaded", "extracting", "review", "ready", "failed"] as const;
export const documentStatusSchema = z.enum(DOCUMENT_STATUSES);
export type DocumentStatus = z.infer<typeof documentStatusSchema>;

/** Cloudflare Workers accept request bodies up to 100 MB on the Free and Pro plans. */
export const MAX_PDF_BYTES = 100_000_000;
export const MAX_IMAGE_BYTES = 20_000_000;
export const MAX_IMAGES_PER_DOCUMENT = 100;

export const PDF_CONTENT_TYPE = "application/pdf";
export const IMAGE_CONTENT_TYPES = ["image/jpeg", "image/png", "image/webp", "image/heic"] as const;

const sha256HexSchema = z
  .string()
  .regex(/^[0-9a-f]{64}$/, "sha256 must be 64 lowercase hex characters");

export const uploadFileSchema = z.object({
  sha256: sha256HexSchema,
  size: z.number().int().positive(),
  contentType: z.string().min(1).max(100),
});
export type UploadFile = z.infer<typeof uploadFileSchema>;

const documentMetaShape = {
  title: z.string().trim().min(1).max(200),
  kind: documentKindSchema,
  gradeLevel: gradeLevelSchema,
  unitId: z.string().min(1).max(100).nullish(),
  files: z.array(uploadFileSchema).min(1).max(MAX_IMAGES_PER_DOCUMENT),
};

function checkFiles(
  input: { kind: DocumentKind; files: UploadFile[] },
  ctx: z.RefinementCtx,
): void {
  if (input.kind === "pdf") {
    if (input.files.length !== 1) {
      ctx.addIssue({ code: "custom", message: "a pdf document has exactly one file" });
    }
    for (const f of input.files) {
      if (f.contentType !== PDF_CONTENT_TYPE) {
        ctx.addIssue({ code: "custom", message: "pdf file must be application/pdf" });
      }
      if (f.size > MAX_PDF_BYTES) ctx.addIssue({ code: "custom", message: "pdf is too large" });
    }
  } else {
    for (const f of input.files) {
      if (!(IMAGE_CONTENT_TYPES as readonly string[]).includes(f.contentType)) {
        ctx.addIssue({ code: "custom", message: "images must be jpeg, png, webp or heic" });
      }
      if (f.size > MAX_IMAGE_BYTES) ctx.addIssue({ code: "custom", message: "image is too large" });
    }
  }
}

/** Body of POST /api/documents/uploads: ask for upload URLs (and check for a duplicate first). */
export const createUploadSchema = z.object(documentMetaShape).superRefine(checkFiles);
export type CreateUploadInput = z.infer<typeof createUploadSchema>;

/** Body of POST /api/documents: every file is in storage, record the document. */
export const completeUploadSchema = z
  .object({ ...documentMetaShape, uploadId: z.uuid() })
  .superRefine(checkFiles);
export type CompleteUploadInput = z.infer<typeof completeUploadSchema>;

/** Query of GET /api/documents. */
export const listDocumentsQuerySchema = z.object({
  q: z.string().trim().max(200).optional(),
  gradeLevel: z.coerce.number().pipe(gradeLevelSchema).optional(),
  unitId: z.string().min(1).max(100).optional(),
  status: documentStatusSchema.optional(),
});
export type ListDocumentsQuery = z.infer<typeof listDocumentsQuerySchema>;

export interface UploadTarget {
  /** Absolute, or relative to the web app (then it goes through the /api proxy). */
  url: string;
  method: "PUT";
  headers: Record<string, string>;
}

export interface UploadPlan {
  uploadId: string;
  /** SHA-256 of the whole document (see documentSha256). */
  sha256: string;
  expiresAt: string;
  uploads: UploadTarget[];
}

export interface DocumentView {
  id: string;
  title: string;
  kind: DocumentKind;
  status: DocumentStatus;
  gradeLevel: number | null;
  unitId: string | null;
  unitNumber: number | null;
  unitTitle: string | null;
  pageCount: number | null;
  fileCount: number;
  sizeBytes: number | null;
  sha256: string;
  createdAt: string;
}

/** A duplicate upload: the teacher already has this exact document. */
export interface DuplicateDocument {
  id: string;
  title: string;
}

export interface UnitOption {
  id: string;
  number: number;
  title: string;
  textbookTitle: string;
}

function toHex(buf: ArrayBuffer): string {
  return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, "0")).join("");
}

/** SHA-256 of bytes as lowercase hex (Web Crypto: browsers, Workers, Node). */
export async function sha256Hex(data: ArrayBuffer | Uint8Array<ArrayBuffer>): Promise<string> {
  return toHex(await crypto.subtle.digest("SHA-256", data));
}

/**
 * Identity of a document for duplicate detection: the file's own hash for a single file,
 * otherwise the hash of the ordered file hashes (same pages in the same order = same document).
 */
export async function documentSha256(fileHashes: readonly string[]): Promise<string> {
  if (fileHashes.length === 1) return fileHashes[0]!;
  return sha256Hex(new TextEncoder().encode(fileHashes.join("\n")));
}

/** R2 key prefix of a document's files; file i is `${prefix}${i}`. */
export function documentStoragePrefix(ownerId: string, documentId: string): string {
  return `documents/${ownerId}/${documentId}/`;
}

/**
 * Which kind of document a file selection makes: one PDF, or only images.
 * Null for anything else (two PDFs, a PDF with images, other types, too large).
 */
export function documentKindForFiles(
  files: readonly { type: string; size: number }[],
): DocumentKind | null {
  if (files.length === 0) return null;
  if (files.length === 1 && files[0]!.type === PDF_CONTENT_TYPE) {
    return files[0]!.size <= MAX_PDF_BYTES ? "pdf" : null;
  }
  if (files.length > MAX_IMAGES_PER_DOCUMENT) return null;
  const images = files.every(
    (f) => (IMAGE_CONTENT_TYPES as readonly string[]).includes(f.type) && f.size <= MAX_IMAGE_BYTES,
  );
  return images ? "images" : null;
}

/** A default title from a file name: no extension, underscores and dashes as spaces. */
export function titleFromFileName(name: string): string {
  return name
    .replace(/\.[^.]+$/, "")
    .replace(/[_-]+/g, " ")
    .trim()
    .slice(0, 200);
}
