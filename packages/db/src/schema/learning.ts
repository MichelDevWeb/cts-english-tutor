import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  index,
  integer,
  jsonb,
  pgTable,
  real,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { baseColumns } from "./common";
import { grades, grammarPoints, textbookSeries } from "./curriculum";
import { questionSets, questions, vocabItems } from "./content";
import { assignmentModeEnum, assignmentStatusEnum, skillEnum } from "./enums";
import { users } from "./users";

const studentId = () =>
  uuid()
    .notNull()
    .references(() => users.id, { onDelete: "cascade" });

/** One profile per student; each 1-1 student has their own grade and textbook series. */
export const studentProfiles = pgTable(
  "student_profiles",
  {
    ...baseColumns,
    userId: studentId(),
    teacherId: uuid()
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    gradeId: uuid()
      .notNull()
      .references(() => grades.id, { onDelete: "restrict" }),
    textbookSeriesId: uuid().references(() => textbookSeries.id, { onDelete: "set null" }),
    school: text(),
    province: text(),
    goals: text(),
  },
  (t) => [
    uniqueIndex("student_profiles_user_uq").on(t.userId),
    index("student_profiles_teacher_idx").on(t.teacherId),
  ],
);

export const assignments = pgTable(
  "assignments",
  {
    ...baseColumns,
    setId: uuid()
      .notNull()
      .references(() => questionSets.id, { onDelete: "cascade" }),
    studentId: studentId(),
    assignedBy: uuid()
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    dueAt: timestamp({ withTimezone: true }),
    mode: assignmentModeEnum().notNull().default("practice"),
    status: assignmentStatusEnum().notNull().default("assigned"),
  },
  (t) => [index("assignments_student_status_idx").on(t.studentId, t.status)],
);

export const attempts = pgTable(
  "attempts",
  {
    ...baseColumns,
    assignmentId: uuid().references(() => assignments.id, { onDelete: "set null" }),
    studentId: studentId(),
    setId: uuid()
      .notNull()
      .references(() => questionSets.id, { onDelete: "cascade" }),
    startedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    submittedAt: timestamp({ withTimezone: true }),
    score: real(),
    maxScore: real(),
  },
  (t) => [index("attempts_student_idx").on(t.studentId)],
);

export const answers = pgTable(
  "answers",
  {
    ...baseColumns,
    attemptId: uuid()
      .notNull()
      .references(() => attempts.id, { onDelete: "cascade" }),
    questionId: uuid()
      .notNull()
      .references(() => questions.id, { onDelete: "restrict" }),
    response: jsonb().$type<unknown>().notNull(),
    isCorrect: boolean(),
    points: real(),
    aiFeedback: jsonb().$type<Record<string, unknown>>(),
    /** Teacher-confirmed score for open answers; wins over the AI score. */
    teacherOverride: real(),
  },
  (t) => [uniqueIndex("answers_attempt_question_uq").on(t.attemptId, t.questionId)],
);

/** Mastery per grammar point or per skill, recomputed after each attempt. */
export const mastery = pgTable(
  "mastery",
  {
    ...baseColumns,
    studentId: studentId(),
    grammarPointId: uuid().references(() => grammarPoints.id, { onDelete: "cascade" }),
    skill: skillEnum(),
    score: real().notNull(),
    lastSeenAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    check("mastery_one_target", sql`(${t.grammarPointId} is null) <> (${t.skill} is null)`),
    check("mastery_score_range", sql`${t.score} between 0 and 1`),
    uniqueIndex("mastery_student_grammar_uq").on(t.studentId, t.grammarPointId),
    uniqueIndex("mastery_student_skill_uq").on(t.studentId, t.skill),
  ],
);

/** Spaced-repetition cards (FSRS) for vocabulary and for questions answered wrong. */
export const srsCards = pgTable(
  "srs_cards",
  {
    ...baseColumns,
    studentId: studentId(),
    vocabItemId: uuid().references(() => vocabItems.id, { onDelete: "cascade" }),
    questionId: uuid().references(() => questions.id, { onDelete: "cascade" }),
    due: timestamp({ withTimezone: true }).notNull(),
    stability: real().notNull().default(0),
    difficulty: real().notNull().default(0),
    reps: integer().notNull().default(0),
    lapses: integer().notNull().default(0),
    state: integer().notNull().default(0),
    lastReview: timestamp({ withTimezone: true }),
  },
  (t) => [
    check("srs_cards_one_target", sql`(${t.vocabItemId} is null) <> (${t.questionId} is null)`),
    index("srs_cards_student_due_idx").on(t.studentId, t.due),
  ],
);

/** Parent consent for processing a minor's data (Nghị định 13/2023). */
export const consents = pgTable(
  "consents",
  {
    ...baseColumns,
    studentId: studentId(),
    parentName: text().notNull(),
    parentContact: text().notNull(),
    grantedAt: timestamp({ withTimezone: true }).notNull(),
    revokedAt: timestamp({ withTimezone: true }),
    scope: jsonb().$type<string[]>().notNull(),
  },
  (t) => [index("consents_student_idx").on(t.studentId)],
);
