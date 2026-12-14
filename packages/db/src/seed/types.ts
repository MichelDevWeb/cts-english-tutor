import { z } from "zod";
import { LESSON_TYPES, SCHOOL_STAGES } from "../schema/enums";

/** One textbook series file in packages/db/seed/series/*.json. Add a file to add a series. */
export const seriesFileSchema = z.object({
  $comment: z.string().optional(),
  code: z.string().regex(/^[a-z0-9_]+$/),
  name: z.string().min(1),
  publisher: z.string().optional(),
  /** false until a teacher has checked the unit titles against the printed books. */
  verified: z.boolean(),
  lessonTemplates: z.partialRecord(
    z.enum(SCHOOL_STAGES),
    z.array(z.object({ type: z.enum(LESSON_TYPES), title: z.string().min(1) })).min(1),
  ),
  grades: z
    .array(
      z.object({
        level: z.number().int().min(1).max(12),
        volume: z.number().int().min(1).max(2).default(1),
        textbookTitle: z.string().min(1),
        units: z
          .array(
            z.object({
              number: z.number().int().min(0),
              title: z.string().min(1),
              topic: z.string().optional(),
            }),
          )
          .min(1),
      }),
    )
    .min(1),
});
export type SeriesFile = z.infer<typeof seriesFileSchema>;

export const grammarFileSchema = z.array(
  z
    .object({
      code: z.string().regex(/^[a-z0-9_]+$/),
      name: z.string().min(1),
      nameVi: z.string().min(1),
      levelMin: z.number().int().min(1).max(12),
      levelMax: z.number().int().min(1).max(12),
    })
    .refine((g) => g.levelMin <= g.levelMax, "levelMin must be <= levelMax"),
);
export type GrammarFile = z.infer<typeof grammarFileSchema>;

export interface SeedData {
  series: SeriesFile[];
  grammarPoints: GrammarFile;
}
