import { z } from "zod";

export const roleSchema = z.enum(["admin", "teacher", "student", "parent"]);
export type Role = z.infer<typeof roleSchema>;

/** Status of AI-generated content. Students only ever see `approved` content. */
export const contentStatusSchema = z.enum(["draft", "approved", "archived"]);
export type ContentStatus = z.infer<typeof contentStatusSchema>;

export function isVisibleToStudents(status: ContentStatus): boolean {
  return status === "approved";
}
