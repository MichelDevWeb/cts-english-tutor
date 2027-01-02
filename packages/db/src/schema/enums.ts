import {
  CONTENT_STATUSES,
  CONTENT_TYPES,
  DIFFICULTIES,
  DOCUMENT_KINDS,
  DOCUMENT_STATUSES,
  QUESTION_TYPES,
  ROLES,
  SCHOOL_STAGES,
  SESSION_ATTENDANCES,
  SKILLS,
  TEACHER_APPROVAL_STATUSES,
} from "@cts/shared";

// Value lists for TEXT columns. Shared ones come from @cts/shared so app and DB stay in sync.
export {
  CONTENT_STATUSES,
  CONTENT_TYPES,
  DIFFICULTIES,
  DOCUMENT_KINDS,
  DOCUMENT_STATUSES,
  QUESTION_TYPES,
  ROLES,
  SCHOOL_STAGES,
  SESSION_ATTENDANCES,
  SKILLS,
  TEACHER_APPROVAL_STATUSES,
};

/** Lesson sections inside a Unit. Structure differs by school stage (see seed lessonTemplates). */
export const LESSON_TYPES = [
  // Tiểu học
  "lesson_1",
  "lesson_2",
  "lesson_3",
  // THCS and THPT
  "getting_started",
  // THCS
  "closer_look_1",
  "closer_look_2",
  "communication",
  "skills_1",
  "skills_2",
  "looking_back_project",
  // THPT
  "language",
  "reading",
  "speaking",
  "listening",
  "writing",
  "communication_culture",
  "looking_back",
  "project",
  "other",
] as const;

export const EXAM_KINDS = ["giua_ky_1", "cuoi_ky_1", "giua_ky_2", "cuoi_ky_2", "vao_10"] as const;

export const AI_JOB_TYPES = [
  "extract",
  "analyze",
  "lesson_plan",
  "grammar",
  "material",
  "exercises",
  "test",
  "verify",
  "grade_writing",
  /** Smoke-test job (T0.6): one small Claude call. */
  "sample",
] as const;
export const AI_JOB_STATUSES = [
  "queued",
  "running",
  "succeeded",
  "failed",
  "waiting_budget",
] as const;

export const VERSION_AUTHORS = ["ai", "teacher"] as const;

export const ASSIGNMENT_MODES = ["practice", "test"] as const;
export const ASSIGNMENT_STATUSES = ["assigned", "in_progress", "submitted", "graded"] as const;
