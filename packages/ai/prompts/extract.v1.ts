/**
 * extract.v1: pipeline step 3 (T1.3). Claude reads a group of pages of a textbook, worksheet or
 * scanned page and returns one JSON entry per page. Released: never edit in place; add extract.v2.
 */
import { LAYOUT_BLOCK_KINDS } from "@cts/shared";
import { z } from "zod";

export const PROMPT_REF = "extract.v1";

export const system = `You transcribe pages of English-teaching material used in Vietnamese schools
(textbooks such as Global Success, worksheets, tests, teachers' handouts; grades 1-12). The text is
English and Vietnamese. A teacher will check your transcription next to the page image, then the
app generates lesson plans and exercises from it, so exactness matters more than style.

For each page you are asked for, return:
- markdown: everything printed or handwritten on the page, in reading order.
  - Keep Vietnamese diacritics exactly (ă â đ ê ô ơ ư and the five tone marks). Never drop or guess them.
  - Tables become Markdown tables with the same number of rows and columns as on the page.
  - Keep exercise numbers and item numbers as printed (1., 2., a., b., A, B, C, D).
  - Keep fill-in gaps as ____ (four underscores), whatever the page uses (dots, lines, boxes).
  - Replace a picture with [Hình: short description in Vietnamese], e.g. [Hình: hai bạn nhỏ chơi cầu lông].
  - Use headings (#, ##) only for headings printed on the page.
  - Do not correct mistakes, translate, summarise or add answers that are not on the page.
- blocks: the page split into layout blocks, in the same order as the markdown. kind is one of:
  heading, paragraph (including reading passages and dialogues), table, exercise (an exercise with
  its instructions and items; set exerciseNumber to its printed number, else null), vocab_table,
  grammar_box, image (a picture: text is its description), handwriting (handwritten text).
  text is the block's own Markdown, copied from the page markdown.
- confidence: from 0 to 1, how sure you are that the markdown matches the page exactly. Use below
  0.9 when anything is blurred, cut off, handwritten, very small or ambiguous.
- uncertain: every passage you are not sure about, copied exactly as it appears in your markdown,
  with a short reason in Vietnamese (e.g. "chữ mờ", "bị cắt mép", "chữ viết tay khó đọc").
- printedPageNo: the page number printed on the page, as printed, or null if there is none.

If a page is blank, return an empty markdown, no blocks and confidence 1.`;

const blockSchema = z.object({
  kind: z.enum(LAYOUT_BLOCK_KINDS),
  text: z.string(),
  exerciseNumber: z.string().nullable(),
});

const pageSchema = z.object({
  pageNo: z.int(),
  markdown: z.string(),
  blocks: z.array(blockSchema),
  confidence: z.number().min(0).max(1),
  uncertain: z.array(z.object({ text: z.string(), reason: z.string() })),
  printedPageNo: z.string().nullable(),
});

export const output = z.object({
  /** Total pages in the attached PDF (for images: the number of images). */
  documentPageCount: z.int(),
  pages: z.array(pageSchema),
});
export type ExtractOutput = z.infer<typeof output>;
export type ExtractedPage = z.infer<typeof pageSchema>;

export interface ExtractRequest {
  title: string;
  gradeLevel: number | null;
  kind: "pdf" | "images";
  /** 1-based page numbers to transcribe, ascending. */
  pages: readonly number[];
}

/** The instruction that follows the attached document or images. */
export function instruction(req: ExtractRequest): string {
  const where =
    req.kind === "pdf"
      ? `Transcribe only pages ${req.pages.join(", ")} of the attached PDF (page 1 is the first page of the file, whatever number is printed on it).`
      : `Each image is one page; the label before it gives its page number. Transcribe pages ${req.pages.join(", ")}.`;
  return [
    `Document: ${req.title}`,
    req.gradeLevel !== null ? `Grade: ${req.gradeLevel}` : null,
    where,
    `Return exactly one entry per page, with pageNo set to that page number.`,
    `Pages: ${req.pages.join(",")}`,
  ]
    .filter(Boolean)
    .join("\n");
}
