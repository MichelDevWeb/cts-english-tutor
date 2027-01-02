import { z } from "zod";
import type { AssignmentStatus } from "./question-bank";
import type { Question } from "./content/questions";
import type { QuestionResponse } from "./grading";

/** Body of PATCH /api/attempts/:id/answers/:questionId: the teacher's score for one answer. */
export const gradeAnswerSchema = z.object({
  /** Between 0 and the question's points in the set; null removes the teacher's score. */
  points: z.number().min(0).max(100).nullable(),
});
export type GradeAnswerInput = z.infer<typeof gradeAnswerSchema>;

/** The latest attempt of an assignment, as teachers and students see it in lists. */
export interface AttemptSummary {
  id: string;
  submittedAt: string | null;
  score: number | null;
  maxScore: number | null;
  /** 10-point scale; null until submitted. */
  scoreTen: number | null;
  /** Answers waiting for the teacher (writing, speaking). */
  pending: number;
}

/** How a class did on one question of a set (submitted attempts only). */
export interface QuestionStat {
  questionId: string;
  answered: number;
  correct: number;
  /** 0 to 1; null when nobody has submitted yet, or the question is not graded yet. */
  correctRate: number | null;
}

export interface TeacherAttemptItem {
  questionId: string;
  question: Question;
  response: QuestionResponse | null;
  /** The score that counts: the teacher's if set, otherwise the automatic one. */
  points: number | null;
  maxPoints: number;
  autoPoints: number | null;
  teacherOverride: number | null;
  isCorrect: boolean | null;
}

/** One student's submitted work, for the teacher to review and grade open answers. */
export interface TeacherAttemptView {
  id: string;
  assignmentId: string | null;
  setId: string;
  title: string;
  studentId: string;
  studentName: string;
  submittedAt: string | null;
  score: number;
  maxScore: number;
  scoreTen: number;
  pending: number;
  items: TeacherAttemptItem[];
}

/** One row of the class overview. */
export interface StudentProgressRow {
  studentId: string;
  name: string;
  username: string | null;
  assigned: number;
  submitted: number;
  /** Mean of the 10-point scores of submitted assignments; null when none. */
  averageTen: number | null;
  /** Assignments past their due date and not submitted. */
  overdue: number;
  /** Submitted work with answers that wait for the teacher. */
  toGrade: { attemptId: string; title: string; submittedAt: string; answers: number }[];
}

export interface StudentResultRow {
  assignmentId: string;
  setId: string;
  title: string;
  status: AssignmentStatus;
  dueAt: string | null;
  attempt: AttemptSummary | null;
}

export interface StudentResultsView {
  student: { id: string; name: string; username: string | null };
  averageTen: number | null;
  assignments: StudentResultRow[];
}

/** Mean of 10-point scores, rounded to 2 decimals; null for an empty list. */
export function averageTen(scores: readonly number[]): number | null {
  if (scores.length === 0) return null;
  return Math.round((scores.reduce((a, b) => a + b, 0) / scores.length) * 100) / 100;
}

/** 8.25 → "8,25": decimals the Vietnamese way. */
export function formatScore(score: number): string {
  return String(score).replace(".", ",");
}

/** How the result screen greets the student. */
export type ResultMood = "handedIn" | "great" | "good" | "keepTrying";

export interface ReviewMissedItem {
  questionId: string;
  setTitle: string;
  submittedAt: string;
  question: Question;
  studentResponse: QuestionResponse | null;
  correctAnswer: string;
  explanationVi: string;
}

export interface StudentReviewView {
  exams: { id: string; title: string; date: string; focus: string }[];
  missedItems: ReviewMissedItem[];
}

/** "handedIn" while no answer is graded yet: a 0 there would not be a real score. */
export function resultMood(r: { scoreTen: number; pending: number; items: unknown[] }): ResultMood {
  if (r.pending === r.items.length) return "handedIn";
  return r.scoreTen >= 8 ? "great" : r.scoreTen >= 5 ? "good" : "keepTrying";
}
