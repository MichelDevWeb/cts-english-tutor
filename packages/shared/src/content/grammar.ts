import { z } from "zod";
import { sourcesSchema, nonEmptyText } from "./common";

/** One sentence form (khẳng định, phủ định, nghi vấn): the pattern and examples. */
export const grammarFormSchema = z.object({
  /** e.g. "S + have/has + V3/ed" */
  structure: nonEmptyText(),
  examples: z.array(nonEmptyText()).min(1),
});

/**
 * Bảng ngữ pháp: công thức, cách dùng, dấu hiệu nhận biết, ví dụ (from the lesson where possible),
 * lỗi hay gặp của học sinh Việt Nam. Explanations are in Vietnamese.
 */
export const grammarSheetSchema = z.object({
  /** grammar_points.code, e.g. "present_perfect"; null if the point is not in the catalogue. */
  grammarPointCode: z.string().nullable(),
  title: nonEmptyText(),
  titleVi: nonEmptyText(),
  forms: z.object({
    affirmative: grammarFormSchema,
    negative: grammarFormSchema.nullable(),
    question: grammarFormSchema.nullable(),
  }),
  usages: z
    .array(z.object({ explanationVi: nonEmptyText(), examples: z.array(nonEmptyText()).min(1) }))
    .min(1),
  /** Dấu hiệu nhận biết: time words, typical contexts. */
  signals: z.array(nonEmptyText()),
  commonMistakes: z.array(
    z.object({ wrong: nonEmptyText(), right: nonEmptyText(), explanationVi: nonEmptyText() }),
  ),
  notesVi: z.string().nullable(),
  sources: sourcesSchema,
});
export type GrammarSheet = z.infer<typeof grammarSheetSchema>;
