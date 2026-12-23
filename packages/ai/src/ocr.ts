import type { BetaContentBlockParam } from "@anthropic-ai/sdk/resources/beta/messages/messages";
import { MAX_EXTRACT_PAGES } from "@cts/shared";
import * as prompt from "../prompts/extract.v1";
import { callClaude, ClaudeOutputError, type ClaudeContext } from "./claude";

export type { ExtractedPage } from "../prompts/extract.v1";
export const EXTRACT_PROMPT_REF = prompt.PROMPT_REF;

/** Where the pages are: one PDF, or one image per page, already uploaded to the Files API. */
export type OcrSource =
  | { kind: "pdf"; fileId: string }
  | { kind: "images"; images: { pageNo: number; fileId: string }[] };

export interface OcrRequest {
  title: string;
  gradeLevel: number | null;
  source: OcrSource;
  /** 1-based page numbers to read, ascending. */
  pages: readonly number[];
  jobId?: string;
  userId?: string;
}

export interface OcrResult {
  /** Pages in the whole document, as the reader counted them. */
  documentPageCount: number;
  pages: prompt.ExtractedPage[];
  model: string;
  promptRef: string;
  costMicroUsd: number;
}

/**
 * Pipeline step 3 behind an interface, so another reader (a cheaper model, a dedicated OCR
 * service) can be swapped in and compared on the T1.1 test set without touching the worker.
 */
export interface OcrProvider {
  readonly name: string;
  extract(request: OcrRequest): Promise<OcrResult>;
}

/** Output tokens per page: Markdown plus the same text again in blocks, with room to spare. */
const MAX_TOKENS_PER_PAGE = 4_000;

/**
 * Claude reads the pages straight from the PDF or images (no separate OCR engine). The whole
 * PDF goes with every request, marked for prompt caching, and the instruction names the pages
 * to transcribe: the Worker never parses the PDF, which keeps each step inside the 10 ms CPU
 * limit of the Workers free plan. Later groups of the same PDF read it from the cache.
 */
export function claudeOcr(ctx: ClaudeContext): OcrProvider {
  return {
    name: "claude",
    async extract(req) {
      const content: BetaContentBlockParam[] = [];
      if (req.source.kind === "pdf") {
        content.push({
          type: "document",
          source: { type: "file", file_id: req.source.fileId },
          cache_control: { type: "ephemeral" },
        });
      } else {
        const byPage = new Map(req.source.images.map((i) => [i.pageNo, i.fileId]));
        for (const pageNo of req.pages) {
          const fileId = byPage.get(pageNo);
          if (!fileId) throw new Error(`no image for page ${pageNo}`);
          content.push({ type: "text", text: `Page ${pageNo}:` });
          content.push({ type: "image", source: { type: "file", file_id: fileId } });
        }
      }
      content.push({
        type: "text",
        text: prompt.instruction({
          title: req.title,
          gradeLevel: req.gradeLevel,
          kind: req.source.kind,
          pages: req.pages,
        }),
      });

      const result = await callClaude(ctx, {
        task: "extract",
        promptRef: prompt.PROMPT_REF,
        system: prompt.system,
        content,
        output: prompt.output,
        maxTokens: Math.min(64_000, 8_000 + MAX_TOKENS_PER_PAGE * req.pages.length),
        jobId: req.jobId,
        userId: req.userId,
      });

      const { documentPageCount, pages } = result.data;
      if (documentPageCount < 1 || documentPageCount > MAX_EXTRACT_PAGES) {
        throw new ClaudeOutputError(`implausible page count ${documentPageCount}`);
      }
      // Keep only the pages asked for, once each; a missing page is retried with the group.
      const wanted = new Set(req.pages);
      const seen = new Map<number, prompt.ExtractedPage>();
      for (const p of pages) if (wanted.has(p.pageNo) && !seen.has(p.pageNo)) seen.set(p.pageNo, p);
      const missing = req.pages.filter(
        (n) => !seen.has(n) && (req.source.kind === "images" || n <= documentPageCount),
      );
      if (missing.length > 0) {
        throw new Error(`reply is missing pages ${missing.join(", ")}`);
      }
      return {
        documentPageCount,
        pages: [...seen.values()].sort((a, b) => a.pageNo - b.pageNo),
        model: result.model,
        promptRef: result.promptRef,
        costMicroUsd: result.costMicroUsd,
      };
    },
  };
}
