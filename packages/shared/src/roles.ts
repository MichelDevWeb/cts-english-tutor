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

/** Approval status of a teacher account/proposal. Legacy teachers without a profile row count as `approved`. */
export const TEACHER_APPROVAL_STATUSES = ["pending", "approved", "rejected"] as const;
export const teacherApprovalStatusSchema = z.enum(TEACHER_APPROVAL_STATUSES);
export type TeacherApprovalStatus = z.infer<typeof teacherApprovalStatusSchema>;
