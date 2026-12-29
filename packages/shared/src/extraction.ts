import { z } from "zod";
import type { AiJobView } from "./jobs";

/**
 * Extraction (T1.3, pipeline steps 2 and 3): Claude reads the document a few pages at a time
 * and returns, per page, Markdown, layout blocks, a confidence and the passages it was unsure of.
 * The teacher checks the text on the OCR review screen (T1.5) before any content is generated.
 */

/** Pages per Claude call. Small groups show progress early and keep one bad page from failing the rest. */
export const EXTRACT_PAGES_PER_GROUP = 6;

/** Claude reads at most this many pages of one PDF. */
export const MAX_EXTRACT_PAGES = 600;

/** Pages at or above this confidence are marked "can skip" on the review screen. */
export const SKIP_REVIEW_CONFIDENCE = 0.9;

/** Image types Claude accepts. HEIC must be converted first (Cloudflare Images, not set up yet). */
export const CLAUDE_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"] as const;

export const LAYOUT_BLOCK_KINDS = [
  "heading",
  "paragraph",
  "table",
  "exercise",
  "vocab_table",
  "grammar_box",
  "image",
  "handwriting",
] as const;
export type LayoutBlockKind = (typeof LAYOUT_BLOCK_KINDS)[number];

/** ai_jobs.input of an "extract" job. */
export const extractJobInput = z.object({ documentId: z.string().min(1).max(100) });
export type ExtractJobInput = z.infer<typeof extractJobInput>;

export interface UncertainSpanView {
  text: string;
  reason: string;
}

export interface DocumentPageView {
  pageNo: number;
  /** done: text extracted; failed: this page's group failed (see error). */
  status: "done" | "failed";
  markdown: string | null;
  /** True once the teacher saved an edited version (T1.5). */
  edited: boolean;
  confidence: number | null;
  uncertain: UncertainSpanView[];
  printedPageNo: string | null;
  error: string | null;
  /** Confidence high enough that the teacher may skip this page when reviewing. */
  canSkipReview: boolean;
}

/** GET /api/documents/:id/extraction */
export interface ExtractionView {
  /** The latest extract job for the document, or null if extraction never started. */
  job: AiJobView | null;
  pageCount: number | null;
  pagesDone: number;
  pagesFailed: number;
  pages: DocumentPageView[];
}

/** Pages to extract, in groups of `size` consecutive page numbers (1-based). */
export function pageGroups(pages: readonly number[], size = EXTRACT_PAGES_PER_GROUP): number[][] {
  const sorted = [...new Set(pages)].sort((a, b) => a - b);
  const groups: number[][] = [];
  for (const p of sorted) {
    const last = groups.at(-1);
    if (last && last.length < size && p === last.at(-1)! + 1) last.push(p);
    else groups.push([p]);
  }
  return groups;
}
