import { z } from "zod";
import { difficultySchema } from "../curriculum";

/**
 * Building blocks of generated content (T1.7). These schemas are sent to Claude as JSON Schema
 * (structured outputs) and validate what comes back, so they follow its limits:
 * - no recursion, no records (every object has fixed keys);
 * - fields the model may leave empty are `.nullable()`, never `.optional()`: every key is required;
 * - length and range limits (min, max) are checked here, after the reply, not by the API.
 */

/** Where a generated item comes from, so the teacher can check it against the page. */
export const sourceRefSchema = z.object({
  /** source_documents.id */
  documentId: z.string().min(1),
  /** 1-based page number in that document. */
  page: z.number().int().min(1),
  /** Exercise number, heading or quoted words that locate it on the page. */
  locator: z.string().nullable(),
});
export type SourceRef = z.infer<typeof sourceRefSchema>;

export const sourcesSchema = z.array(sourceRefSchema);

/** Non-empty trimmed text. */
export const nonEmptyText = () => z.string().trim().min(1);

export const CONTENT_TYPES = [
  "lesson_plan",
  "grammar_sheet",
  "vocab_list",
  "reading_material",
  "exercise_set",
  "test",
] as const;
export const contentTypeSchema = z.enum(CONTENT_TYPES);
export type ContentType = z.infer<typeof contentTypeSchema>;

export const SKILLS = [
  "vocabulary",
  "grammar",
  "pronunciation",
  "reading",
  "listening",
  "writing",
  "speaking",
] as const;
export const skillSchema = z.enum(SKILLS);
export type Skill = z.infer<typeof skillSchema>;

export { difficultySchema };
