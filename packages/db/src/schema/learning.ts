import { sql } from "drizzle-orm";
import {
  check,
  index,
  integer,
  real,
  sqliteTable,
  text,
  uniqueIndex,
} from "drizzle-orm/sqlite-core";
import { baseColumns, inList, timestamp } from "./common";
import { grades, grammarPoints, textbookSeries } from "./curriculum";
import { questionSets, questions, vocabItems } from "./content";
import { ASSIGNMENT_MODES, ASSIGNMENT_STATUSES, SKILLS } from "./enums";
import { users } from "./users";

const studentId = () =>
  text()
    .notNull()
    .references(() => users.id, { onDelete: "cascade" });

/** One profile per student; each 1-1 student has their own grade and textbook series. */
export const studentProfiles = sqliteTable(
  "student_profiles",
  {
    ...baseColumns,
    userId: studentId(),
    teacherId: text()
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    gradeId: text()
      .notNull()
      .references(() => grades.id, { onDelete: "restrict" }),
    textbookSeriesId: text().references(() => textbookSeries.id, { onDelete: "set null" }),
    school: text(),
    province: text(),
    goals: text(),
    parentName: text(),
    parentPhone: text(),
    notes: text(),
  },
  (t) => [
    uniqueIndex("student_profiles_user_uq").on(t.userId),
    index("student_profiles_teacher_idx").on(t.teacherId),
  ],
);

export const assignments = sqliteTable(
  "assignments",
  {
    ...baseColumns,
    setId: text()
      .notNull()
      .references(() => questionSets.id, { onDelete: "cascade" }),
    studentId: studentId(),
    assignedBy: text()
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    dueAt: timestamp(),
    mode: text({ enum: ASSIGNMENT_MODES }).notNull().default("practice"),
    status: text({ enum: ASSIGNMENT_STATUSES }).notNull().default("assigned"),
  },
  (t) => [
    index("assignments_student_status_idx").on(t.studentId, t.status),
    // A set is given to a student once; giving it again is a no-op.
    uniqueIndex("assignments_set_student_uq").on(t.setId, t.studentId),
    check("assignments_mode_ck", inList(t.mode, ASSIGNMENT_MODES)),
    check("assignments_status_ck", inList(t.status, ASSIGNMENT_STATUSES)),
  ],
);

export const attempts = sqliteTable(
  "attempts",
  {
    ...baseColumns,
    assignmentId: text().references(() => assignments.id, { onDelete: "set null" }),
    studentId: studentId(),
    setId: text()
      .notNull()
      .references(() => questionSets.id, { onDelete: "cascade" }),
    startedAt: timestamp()
      .notNull()
      .$defaultFn(() => new Date()),
    submittedAt: timestamp(),
    score: real(),
    maxScore: real(),
  },
  (t) => [index("attempts_student_idx").on(t.studentId)],
);

export const answers = sqliteTable(
  "answers",
  {
    ...baseColumns,
    attemptId: text()
      .notNull()
      .references(() => attempts.id, { onDelete: "cascade" }),
    questionId: text()
      .notNull()
      .references(() => questions.id, { onDelete: "restrict" }),
    response: text({ mode: "json" }).$type<unknown>().notNull(),
    isCorrect: integer({ mode: "boolean" }),
    points: real(),
    aiFeedback: text({ mode: "json" }).$type<Record<string, unknown>>(),
    /** Teacher-confirmed score for open answers; wins over the AI score. */
    teacherOverride: real(),
  },
  (t) => [uniqueIndex("answers_attempt_question_uq").on(t.attemptId, t.questionId)],
);

/** Mastery per grammar point or per skill, recomputed after each attempt. */
export const mastery = sqliteTable(
  "mastery",
  {
    ...baseColumns,
    studentId: studentId(),
    grammarPointId: text().references(() => grammarPoints.id, { onDelete: "cascade" }),
    skill: text({ enum: SKILLS }),
    score: real().notNull(),
    lastSeenAt: timestamp()
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (t) => [
    check("mastery_one_target", sql`(${t.grammarPointId} is null) <> (${t.skill} is null)`),
    check("mastery_score_range", sql`${t.score} between 0 and 1`),
    check("mastery_skill_ck", sql`${t.skill} is null or ${inList(t.skill, SKILLS)}`),
    uniqueIndex("mastery_student_grammar_uq").on(t.studentId, t.grammarPointId),
    uniqueIndex("mastery_student_skill_uq").on(t.studentId, t.skill),
  ],
);

/** Spaced-repetition cards (FSRS) for vocabulary and for questions answered wrong. */
export const srsCards = sqliteTable(
  "srs_cards",
  {
    ...baseColumns,
    studentId: studentId(),
    vocabItemId: text().references(() => vocabItems.id, { onDelete: "cascade" }),
    questionId: text().references(() => questions.id, { onDelete: "cascade" }),
    due: timestamp().notNull(),
    stability: real().notNull().default(0),
    difficulty: real().notNull().default(0),
    reps: integer().notNull().default(0),
    lapses: integer().notNull().default(0),
    state: integer().notNull().default(0),
    lastReview: timestamp(),
  },
  (t) => [
    check("srs_cards_one_target", sql`(${t.vocabItemId} is null) <> (${t.questionId} is null)`),
    index("srs_cards_student_due_idx").on(t.studentId, t.due),
  ],
);

/** Parent consent for processing a minor's data (Nghị định 13/2023). */
export const consents = sqliteTable(
  "consents",
  {
    ...baseColumns,
    studentId: studentId(),
    parentName: text().notNull(),
    parentContact: text().notNull(),
    grantedAt: timestamp().notNull(),
    revokedAt: timestamp(),
    scope: text({ mode: "json" }).$type<string[]>().notNull(),
  },
  (t) => [index("consents_student_idx").on(t.studentId)],
);
