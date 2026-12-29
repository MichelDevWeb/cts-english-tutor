import type { AlignmentType } from "docx";
import {
  Document,
  Packer,
  Paragraph,
  TabStopType,
  TextRun,
  type IRunOptions,
  type ISectionOptions,
  type ParagraphChild,
} from "docx";

/**
 * Shared page setup for exported documents: A4, Times New Roman 13pt, margins per the
 * Vietnamese administrative-document standard (Nghị định 30/2020: trái 3 cm, phải 2 cm,
 * trên và dưới 2 cm). Lengths are twips (1 cm = 567).
 */
export const CM = 567;
export const FONT = "Times New Roman";
/** Half-points: 26 = 13pt. */
export const SIZE = 26;
export const A4 = { width: 11906, height: 16838 };
export const MARGIN = { top: 2 * CM, bottom: 2 * CM, left: 3 * CM, right: 2 * CM };
/** Width inside the margins, for tables and tab stops. */
export const TEXT_WIDTH = A4.width - MARGIN.left - MARGIN.right;

export function run(text: string, opts: Omit<IRunOptions, "text"> = {}): TextRun {
  return new TextRun({ text, ...opts });
}

export function para(
  children: ParagraphChild[] | string,
  opts: {
    bold?: boolean;
    align?: (typeof AlignmentType)[keyof typeof AlignmentType];
    indent?: number;
    before?: number;
    after?: number;
    keepNext?: boolean;
    tabs?: number[];
    pageBreakBefore?: boolean;
  } = {},
): Paragraph {
  return new Paragraph({
    children: typeof children === "string" ? [run(children, { bold: opts.bold })] : children,
    alignment: opts.align,
    indent: opts.indent ? { left: opts.indent } : undefined,
    spacing: { before: opts.before ?? 0, after: opts.after ?? 80, line: 288 },
    keepNext: opts.keepNext,
    pageBreakBefore: opts.pageBreakBefore,
    tabStops: opts.tabs?.map((position) => ({ type: TabStopType.LEFT, position })),
  });
}

export function heading(text: string, before = 160): Paragraph {
  return para([run(text, { bold: true })], { before, keepNext: true });
}

export function bullets(items: readonly string[], indent = CM / 2): Paragraph[] {
  return items.map((i) => para(`- ${i}`, { indent }));
}

/** Dotted answer line, as on printed worksheets. */
export function answerLine(prefix = ""): Paragraph {
  return para(`${prefix}${".".repeat(Math.max(10, 95 - prefix.length))}`, { indent: CM / 2 });
}

export async function toBlob(sections: ISectionOptions[], title: string): Promise<Blob> {
  const doc = new Document({
    title,
    creator: "CTS English",
    styles: {
      default: { document: { run: { font: FONT, size: SIZE } } },
    },
    sections: sections.map((s) => ({
      ...s,
      properties: {
        ...s.properties,
        page: { size: A4, margin: MARGIN, ...s.properties?.page },
      },
    })),
  });
  return Packer.toBlob(doc);
}

/** File name without characters Windows refuses; keeps Vietnamese letters. */
export function fileName(title: string, ext: string): string {
  const safe =
    title
      .replace(/[\\/:*?"<>|]+/g, " ")
      .replace(/\s+/g, " ")
      .trim() || "tai-lieu";
  return `${safe.slice(0, 80)}.${ext}`;
}
