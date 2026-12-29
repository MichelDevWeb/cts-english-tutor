import { z } from "zod";
import type { AttemptSummary } from "./results";
import { difficultySchema, gradeLevelSchema, type Difficulty } from "./curriculum";
import { contentStatusSchema, type ContentStatus } from "./roles";
import { skillSchema, type Skill } from "./content/common";
import {
  questionSchema,
  questionTypeSchema,
  type Question,
  type QuestionType,
} from "./content/questions";

/**
 * Question bank, exercise sets and assignments (T1.12).
 * Questions come from generation (T1.9) after review (T1.10); until then a teacher adds them
 * through POST /api/questions or the sample seed script. Only `approved` questions go into a set.
 */

/** Questions use the content statuses: draft, approved, archived. */
export const questionStatusSchema = contentStatusSchema;
export type QuestionStatus = ContentStatus;

/** Body of POST /api/questions. */
export const createQuestionSchema = z.object({
  question: questionSchema,
  unitId: z.string().min(1).max(100).nullish(),
});
export type CreateQuestionInput = z.infer<typeof createQuestionSchema>;

/** Body of PATCH /api/questions/:id. */
export const updateQuestionStatusSchema = z.object({ status: questionStatusSchema });

/** Query of GET /api/questions. */
export const listQuestionsQuerySchema = z.object({
  gradeLevel: z.coerce.number().pipe(gradeLevelSchema).optional(),
  unitId: z.string().min(1).max(100).optional(),
  type: questionTypeSchema.optional(),
  difficulty: difficultySchema.optional(),
  skill: skillSchema.optional(),
  status: questionStatusSchema.optional(),
});
export type ListQuestionsQuery = z.infer<typeof listQuestionsQuerySchema>;

/**
 * Lists of ids end up in one `IN (...)` query, and D1 binds at most 100 parameters per
 * statement, so these stay well below 100.
 */
export const MAX_SET_QUESTIONS = 60;
export const MAX_ASSIGN_STUDENTS = 60;

/** Body of POST /api/question-sets. */
export const createQuestionSetSchema = z.object({
  title: z.string().trim().min(1).max(200),
  unitId: z.string().min(1).max(100).nullish(),
  questionIds: z
    .array(z.string().min(1))
    .min(1)
    .max(MAX_SET_QUESTIONS)
    .refine((ids) => new Set(ids).size === ids.length, "questions must be distinct"),
  shuffle: z.boolean().default(false),
});
export type CreateQuestionSetInput = z.input<typeof createQuestionSetSchema>;

/** Body of POST /api/question-sets/:id/assignments. */
export const createAssignmentsSchema = z.object({
  studentIds: z
    .array(z.string().min(1))
    .min(1)
    .max(MAX_ASSIGN_STUDENTS)
    .refine((ids) => new Set(ids).size === ids.length, "students must be distinct"),
  /** ISO date-time; null for no deadline. */
  dueAt: z.iso.datetime({ offset: true }).nullable(),
});
export type CreateAssignmentsInput = z.infer<typeof createAssignmentsSchema>;

export type AssignmentStatus = "assigned" | "in_progress" | "submitted" | "graded";

export interface QuestionView {
  id: string;
  type: QuestionType;
  status: QuestionStatus;
  skill: Skill;
  difficulty: Difficulty;
  unitId: string | null;
  unitNumber: number | null;
  gradeLevel: number | null;
  /** One line to recognise the question in a list. */
  summary: string;
  question: Question;
  createdAt: string;
}

export interface QuestionSetView {
  id: string;
  title: string;
  unitId: string | null;
  questionCount: number;
  shuffle: boolean;
  assignedCount: number;
  createdAt: string;
}

export interface AssignmentView {
  id: string;
  setId: string;
  studentId: string;
  studentName: string;
  dueAt: string | null;
  status: AssignmentStatus;
  createdAt: string;
  /** The latest attempt, once the student has started. */
  attempt: AttemptSummary | null;
}

/** What a student sees in Hôm nay. */
export interface MyAssignmentView {
  id: string;
  title: string;
  questionCount: number;
  dueAt: string | null;
  status: AssignmentStatus;
  /** The skill most of its questions practise. */
  skill: Skill;
  /** Questions already answered in the saved draft; 0 unless in progress. */
  answered: number;
  /** 10-point score once submitted. */
  scoreTen: number | null;
}

/** The skill with the most questions; the first one listed wins a tie. */
export function mainSkill(counts: readonly { skill: Skill; n: number }[]): Skill | null {
  return (
    counts.reduce<{ skill: Skill; n: number } | null>(
      (best, c) => (best && best.n >= c.n ? best : c),
      null,
    )?.skill ?? null
  );
}

/** One line for lists and search: the stem, prompt or passage title, without gaps. */
export function questionSummary(q: Question): string {
  const text = (() => {
    switch (q.type) {
      case "mcq":
      case "fill_blank":
      case "verb_form":
        return q.stem;
      case "reorder":
        return q.fragments.join(" / ");
      case "rewrite":
        return `${q.original} → ${q.cue}`;
      case "reading":
        return q.title ?? q.passage;
      case "error_id":
        return q.sentence;
      case "pronunciation":
      case "stress":
        return q.words.map((w) => w.word).join(", ");
      case "writing":
      case "speaking":
        return q.prompt;
    }
  })();
  const line = text.replace(/\s+/g, " ").trim();
  return line.length > 160 ? `${line.slice(0, 159)}…` : line;
}

/** Whether a due date has passed (null: no deadline). */
export function isOverdue(dueAt: string | null, now = new Date()): boolean {
  return dueAt !== null && new Date(dueAt).getTime() < now.getTime();
}

/** The fields of a question that hold its answer (stored in questions.answer, hidden from students). */
export function answerKey(q: Question): unknown {
  switch (q.type) {
    case "mcq":
    case "error_id":
    case "pronunciation":
    case "stress":
      return { answerIndex: q.answerIndex };
    case "fill_blank":
      return { answers: q.answers };
    case "verb_form":
      return { blanks: q.blanks.map((b) => b.accepted) };
    case "reorder":
    case "rewrite":
      return { acceptedAnswers: q.acceptedAnswers };
    case "reading":
      return {
        items: q.items.map((i) =>
          i.kind === "mcq"
            ? { answerIndex: i.answerIndex }
            : i.kind === "true_false"
              ? { answer: i.answer }
              : { acceptedAnswers: i.acceptedAnswers },
        ),
      };
    case "writing":
    case "speaking":
      return { sampleAnswer: q.sampleAnswer };
  }
}

/**
 * A student's assignments: the one to do now (the draft, else the one due soonest), the others
 * left to do in the same order, and the submitted ones.
 */
export function splitAssignments<T extends { status: AssignmentStatus; dueAt: string | null }>(
  assignments: readonly T[],
): { first: T | undefined; rest: T[]; done: T[] } {
  const isDone = (a: T) => a.status === "submitted" || a.status === "graded";
  const rank = (a: T) => (a.status === "in_progress" ? "0" : `1${a.dueAt ?? "9999"}`);
  const [first, ...rest] = assignments
    .filter((a) => !isDone(a))
    .sort((a, b) => rank(a).localeCompare(rank(b)));
  return { first, rest, done: assignments.filter(isDone) };
}
