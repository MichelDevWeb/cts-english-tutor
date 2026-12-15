import type { z } from "zod";
import { grammarSheetSchema } from "./grammar";
import { lessonPlanSchema } from "./lesson-plan";
import { exerciseSetSchema } from "./questions";
import { vocabListSchema } from "./vocab";

export * from "./common";
export * from "./grammar";
export * from "./lesson-plan";
export * from "./questions";
export * from "./vocab";

/**
 * Schema of content_versions.body per content type. reading_material and test get theirs with
 * the tasks that generate them (T1.8 reading material, T2.3 tests).
 */
export const contentBodySchemas = {
  lesson_plan: lessonPlanSchema,
  grammar_sheet: grammarSheetSchema,
  vocab_list: vocabListSchema,
  exercise_set: exerciseSetSchema,
} as const satisfies Partial<Record<string, z.ZodType>>;
