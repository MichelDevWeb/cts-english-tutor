import { z } from "zod";
import { responseSchema, type QuestionResponse, type StudentQuestion } from "./grading";

/** Saving a draft or submitting: answers keyed by question id. */
export const saveAnswersSchema = z.object({
  answers: z.array(z.object({ questionId: z.uuid(), response: responseSchema })).max(100),
});
export type SaveAnswersInput = z.infer<typeof saveAnswersSchema>;

export interface AttemptQuestionView {
  /** questions.id */
  id: string;
  points: number;
  question: StudentQuestion;
}

export interface AttemptItemResult {
  questionId: string;
  points: number | null;
  maxPoints: number;
  isCorrect: boolean | null;
  parts: boolean[] | null;
  correctAnswer: string;
  explanationVi: string;
  /** For reading: one explanation per item. */
  itemExplanationsVi: string[] | null;
}

export interface AttemptResultView {
  score: number;
  maxScore: number;
  /** Writing and speaking answers waiting for the teacher. */
  pending: number;
  /** Score on the 10-point scale. */
  scoreTen: number;
  items: AttemptItemResult[];
}

export interface AttemptView {
  id: string;
  assignmentId: string;
  title: string;
  startedAt: string;
  submittedAt: string | null;
  questions: AttemptQuestionView[];
  /** Saved answers by question id (the draft, or what was submitted). */
  responses: Record<string, QuestionResponse>;
  /** Only after submitting. */
  result: AttemptResultView | null;
}
