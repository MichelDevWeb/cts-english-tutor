import { CONTENT_STATUSES, DIFFICULTIES, ROLES, SCHOOL_STAGES } from "@cts/shared";

// Value lists for TEXT columns. Shared ones come from @cts/shared so app and DB stay in sync.
export { CONTENT_STATUSES, DIFFICULTIES, ROLES, SCHOOL_STAGES };

export const LESSON_TYPES = [
  "getting_started",
  "closer_look_1",
  "closer_look_2",
  "communication",
  "skills_1",
  "skills_2",
  "looking_back_project",
  "other",
] as const;

export const EXAM_KINDS = ["giua_ky_1", "cuoi_ky_1", "giua_ky_2", "cuoi_ky_2", "vao_10"] as const;

export const DOCUMENT_KINDS = ["pdf", "images"] as const;
export const DOCUMENT_STATUSES = ["uploaded", "extracting", "review", "ready", "failed"] as const;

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
] as const;
export const AI_JOB_STATUSES = [
  "queued",
  "running",
  "succeeded",
  "failed",
  "waiting_budget",
] as const;

export const CONTENT_TYPES = [
  "lesson_plan",
  "grammar_sheet",
  "vocab_list",
  "reading_material",
  "exercise_set",
  "test",
] as const;
export const VERSION_AUTHORS = ["ai", "teacher"] as const;

export const QUESTION_TYPES = [
  "mcq",
  "fill_blank",
  "verb_form",
  "reorder",
  "rewrite",
  "reading",
  "error_id",
  "pronunciation",
  "stress",
  "writing",
  "speaking",
] as const;
export const SKILLS = [
  "vocabulary",
  "grammar",
  "pronunciation",
  "reading",
  "listening",
  "writing",
  "speaking",
] as const;

export const ASSIGNMENT_MODES = ["practice", "test"] as const;
export const ASSIGNMENT_STATUSES = ["assigned", "in_progress", "submitted", "graded"] as const;
