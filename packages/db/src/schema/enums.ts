import { pgEnum } from "drizzle-orm/pg-core";
import { CONTENT_STATUSES, DIFFICULTIES, ROLES, SCHOOL_STAGES } from "@cts/shared";

// Enums shared with the app layer come from @cts/shared so both stay in sync.
export const roleEnum = pgEnum("role", ROLES);
export const schoolStageEnum = pgEnum("school_stage", SCHOOL_STAGES);
export const difficultyEnum = pgEnum("difficulty", DIFFICULTIES);
export const contentStatusEnum = pgEnum("content_status", CONTENT_STATUSES);

export const lessonTypeEnum = pgEnum("lesson_type", [
  "getting_started",
  "closer_look_1",
  "closer_look_2",
  "communication",
  "skills_1",
  "skills_2",
  "looking_back_project",
  "other",
]);

export const examKindEnum = pgEnum("exam_kind", [
  "giua_ky_1",
  "cuoi_ky_1",
  "giua_ky_2",
  "cuoi_ky_2",
  "vao_10",
]);

export const documentKindEnum = pgEnum("document_kind", ["pdf", "images"]);
export const documentStatusEnum = pgEnum("document_status", [
  "uploaded",
  "extracting",
  "review",
  "ready",
  "failed",
]);

export const aiJobTypeEnum = pgEnum("ai_job_type", [
  "extract",
  "analyze",
  "lesson_plan",
  "grammar",
  "material",
  "exercises",
  "test",
  "verify",
  "grade_writing",
]);
export const aiJobStatusEnum = pgEnum("ai_job_status", [
  "queued",
  "running",
  "succeeded",
  "failed",
  "waiting_budget",
]);

export const contentTypeEnum = pgEnum("content_type", [
  "lesson_plan",
  "grammar_sheet",
  "vocab_list",
  "reading_material",
  "exercise_set",
  "test",
]);
export const versionAuthorEnum = pgEnum("version_author", ["ai", "teacher"]);

export const questionTypeEnum = pgEnum("question_type", [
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
]);
export const skillEnum = pgEnum("skill", [
  "vocabulary",
  "grammar",
  "pronunciation",
  "reading",
  "listening",
  "writing",
  "speaking",
]);

export const assignmentModeEnum = pgEnum("assignment_mode", ["practice", "test"]);
export const assignmentStatusEnum = pgEnum("assignment_status", [
  "assigned",
  "in_progress",
  "submitted",
  "graded",
]);
