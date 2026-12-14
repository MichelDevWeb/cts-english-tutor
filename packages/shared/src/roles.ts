import { z } from "zod";

export const ROLES = ["admin", "teacher", "student", "parent"] as const;
export const roleSchema = z.enum(ROLES);
export type Role = z.infer<typeof roleSchema>;

/** Status of AI-generated content. Students only ever see `approved` content. */
export const CONTENT_STATUSES = ["draft", "approved", "archived"] as const;
export const contentStatusSchema = z.enum(CONTENT_STATUSES);
export type ContentStatus = z.infer<typeof contentStatusSchema>;

export function isVisibleToStudents(status: ContentStatus): boolean {
  return status === "approved";
}
