import { z } from "zod";
import type { Question, QuestionType } from "./content/questions";

/**
 * Exercise player logic shared by web, mobile and the API (T1.13): what a student may see of a
 * question before answering, the shape of an answer for each type, and auto-grading.
 * The API grades on submit; clients use the same code only to know which questions are answered.
 */

// ---------------------------------------------------------------------------------------------
// Responses

const choice = z.number().int().min(0).max(5).nullable();
const text = z.string().max(5000);

/** One answer, tagged with its question type. `null` / "" means not answered yet. */
export const responseSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("mcq"), choice }),
  z.object({ type: z.literal("error_id"), choice }),
  z.object({ type: z.literal("pronunciation"), choice }),
  z.object({ type: z.literal("stress"), choice }),
  z.object({ type: z.literal("fill_blank"), blanks: z.array(text).max(20) }),
  z.object({ type: z.literal("verb_form"), blanks: z.array(text).max(20) }),
  /** Indexes into the question's fragments, in the order the student put them. */
  z.object({ type: z.literal("reorder"), order: z.array(z.number().int().min(0).max(50)).max(51) }),
  z.object({ type: z.literal("rewrite"), text }),
  z.object({
    type: z.literal("reading"),
    items: z.array(z.union([z.number().int().min(0).max(5), z.boolean(), text, z.null()])).max(30),
  }),
  z.object({ type: z.literal("writing"), text }),
  /** Speaking is recorded in T3.2; for now the student can type what they said. */
  z.object({ type: z.literal("speaking"), text }),
]);
export type QuestionResponse = z.infer<typeof responseSchema>;
export type ResponseOf<T extends QuestionType> = Extract<QuestionResponse, { type: T }>;

/** A blank answer of the right shape for a question. */
export function emptyResponse(q: Question | StudentQuestion): QuestionResponse {
  switch (q.type) {
    case "mcq":
    case "error_id":
    case "pronunciation":
    case "stress":
      return { type: q.type, choice: null };
    case "fill_blank":
      return { type: q.type, blanks: blanks("blankCount" in q ? q.blankCount : q.answers.length) };
    case "verb_form":
      return { type: q.type, blanks: blanks(q.blanks.length) };
    case "reorder":
      return { type: "reorder", order: [] };
    case "reading":
      return { type: "reading", items: q.items.map(() => null) };
    case "rewrite":
    case "writing":
    case "speaking":
      return { type: q.type, text: "" };
  }
}

function blanks(n: number): string[] {
  return Array.from({ length: n }, () => "");
}

/** True when every part has something in it (used for the "n of m answered" count). */
export function isAnswered(r: QuestionResponse | null | undefined): boolean {
  if (!r) return false;
  switch (r.type) {
    case "mcq":
    case "error_id":
    case "pronunciation":
    case "stress":
      return r.choice !== null;
    case "fill_blank":
    case "verb_form":
      return r.blanks.length > 0 && r.blanks.every((b) => b.trim() !== "");
    case "reorder":
      return r.order.length > 0;
    case "reading":
      return r.items.length > 0 && r.items.every((i) => i !== null && i !== "");
    case "rewrite":
    case "writing":
    case "speaking":
      return r.text.trim() !== "";
  }
}

/** How many questions have an answer, for the progress bar. */
export function answeredCount(
  questionIds: readonly string[],
  responses: Readonly<Record<string, QuestionResponse | undefined>>,
): number {
  return questionIds.filter((id) => isAnswered(responses[id])).length;
}

/** "I ____ breakfast and ____ at 7." → ["I ", " breakfast and ", " at 7."]: text around gaps. */
export function splitBlanks(stem: string): string[] {
  return stem.split(/_{4,}/);
}

// ---------------------------------------------------------------------------------------------
// What the student sees before submitting: no answers, no explanations

export type StudentQuestion =
  | { type: "mcq"; stem: string; options: string[] }
  | { type: "fill_blank"; stem: string; wordBank: string[]; blankCount: number }
  | { type: "verb_form"; stem: string; blanks: { baseVerb: string }[] }
  | { type: "reorder"; fragments: string[] }
  | { type: "rewrite"; original: string; cue: string }
  | {
      type: "reading";
      title: string | null;
      passage: string;
      items: (
        | { kind: "mcq"; stem: string; options: string[] }
        | { kind: "true_false"; statement: string }
        | { kind: "short_answer"; stem: string }
      )[];
    }
  | { type: "error_id"; sentence: string; options: string[] }
  | { type: "pronunciation"; words: { word: string; underlined: string }[] }
  | { type: "stress"; words: { word: string }[] }
  | { type: "writing"; prompt: string; minWords: number | null; maxWords: number | null }
  | { type: "speaking"; prompt: string; targetSentence: string | null };

/** Strips answers, explanations, IPA (it gives the answer away) and sources. */
export function toStudentQuestion(q: Question): StudentQuestion {
  switch (q.type) {
    case "mcq":
      return { type: q.type, stem: q.stem, options: q.options };
    case "fill_blank":
      return { type: q.type, stem: q.stem, wordBank: q.wordBank, blankCount: q.answers.length };
    case "verb_form":
      return {
        type: q.type,
        stem: q.stem,
        blanks: q.blanks.map((b) => ({ baseVerb: b.baseVerb })),
      };
    case "reorder":
      return { type: q.type, fragments: q.fragments };
    case "rewrite":
      return { type: q.type, original: q.original, cue: q.cue };
    case "reading":
      return {
        type: q.type,
        title: q.title,
        passage: q.passage,
        items: q.items.map((i) =>
          i.kind === "mcq"
            ? { kind: i.kind, stem: i.stem, options: i.options }
            : i.kind === "true_false"
              ? { kind: i.kind, statement: i.statement }
              : { kind: i.kind, stem: i.stem },
        ),
      };
    case "error_id":
      return { type: q.type, sentence: q.sentence, options: q.options };
    case "pronunciation":
      return {
        type: q.type,
        words: q.words.map((w) => ({ word: w.word, underlined: w.underlined })),
      };
    case "stress":
      return { type: q.type, words: q.words.map((w) => ({ word: w.word })) };
    case "writing":
      return { type: q.type, prompt: q.prompt, minWords: q.minWords, maxWords: q.maxWords };
    case "speaking":
      return { type: q.type, prompt: q.prompt, targetSentence: q.targetSentence };
  }
}

// ---------------------------------------------------------------------------------------------
// Grading

/**
 * Normalises a typed answer before comparing: case, surrounding and repeated spaces, curly
 * quotes, spaces before punctuation and final punctuation do not count.
 */
export function normalizeAnswer(s: string): string {
  return s
    .normalize("NFC")
    .replace(/[\u2018\u2019\u02bc`´]/g, "'")
    .replace(/[\u201c\u201d]/g, '"')
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\s+([,.!?;:])/g, "$1")
    .replace(/\s*'\s*/g, "'")
    .replace(/[.!?;:,]+$/, "")
    .trim();
}

export function matchesAny(given: string, accepted: readonly string[]): boolean {
  const g = normalizeAnswer(given);
  return g !== "" && accepted.some((a) => normalizeAnswer(a) === g);
}

export interface GradeResult {
  /** null when a teacher (or AI in T2.5) must grade it: writing and speaking. */
  points: number | null;
  maxPoints: number;
  /** null until graded; true only for full marks. */
  isCorrect: boolean | null;
  /** Right or wrong per blank or per reading item, for the result screen. */
  parts: boolean[] | null;
}

/** Each question is worth 1 point; blanks and reading items share it equally. */
export const POINTS_PER_QUESTION = 1;

function fraction(parts: boolean[]): GradeResult {
  const right = parts.filter(Boolean).length;
  const points = parts.length ? round((right / parts.length) * POINTS_PER_QUESTION) : 0;
  return { points, maxPoints: POINTS_PER_QUESTION, isCorrect: right === parts.length, parts };
}

function whole(ok: boolean): GradeResult {
  return {
    points: ok ? POINTS_PER_QUESTION : 0,
    maxPoints: POINTS_PER_QUESTION,
    isCorrect: ok,
    parts: null,
  };
}

function round(n: number): number {
  return Math.round(n * 100) / 100;
}

/**
 * Grades one answer. A missing answer, or one of another question type, scores 0.
 * Writing and speaking return points: null (graded later), or 0 when left blank.
 */
export function gradeQuestion(q: Question, r: QuestionResponse | null | undefined): GradeResult {
  if (q.type === "writing" || q.type === "speaking") {
    // Nothing written: 0 at once, so a blank answer does not wait for the teacher.
    if (!isAnswered(r)) return whole(false);
    return { points: null, maxPoints: POINTS_PER_QUESTION, isCorrect: null, parts: null };
  }
  const res = r && r.type === q.type ? r : null;
  switch (q.type) {
    case "mcq":
    case "error_id":
    case "pronunciation":
    case "stress": {
      const c = res as ResponseOf<"mcq"> | null;
      return whole(c?.choice === q.answerIndex);
    }
    case "fill_blank": {
      const b = (res as ResponseOf<"fill_blank"> | null)?.blanks ?? [];
      return fraction(q.answers.map((accepted, i) => matchesAny(b[i] ?? "", accepted)));
    }
    case "verb_form": {
      const b = (res as ResponseOf<"verb_form"> | null)?.blanks ?? [];
      return fraction(q.blanks.map((blank, i) => matchesAny(b[i] ?? "", blank.accepted)));
    }
    case "reorder": {
      const order = (res as ResponseOf<"reorder"> | null)?.order ?? [];
      return whole(matchesAny(reorderText(q.fragments, order) ?? "", q.acceptedAnswers));
    }
    case "rewrite":
      return whole(
        matchesAny((res as ResponseOf<"rewrite"> | null)?.text ?? "", q.acceptedAnswers),
      );
    case "reading": {
      const items = (res as ResponseOf<"reading"> | null)?.items ?? [];
      return fraction(
        q.items.map((item, i) => {
          const a = items[i];
          if (item.kind === "mcq") return a === item.answerIndex;
          if (item.kind === "true_false") return a === item.answer;
          return typeof a === "string" && matchesAny(a, item.acceptedAnswers);
        }),
      );
    }
  }
}

/**
 * The sentence a reorder answer spells, or null when it does not use every fragment exactly
 * once. Case and final punctuation are ignored when it is compared (normalizeAnswer).
 */
export function reorderText(fragments: readonly string[], order: readonly number[]): string | null {
  if (order.length !== fragments.length) return null;
  if (new Set(order).size !== order.length) return null;
  if (order.some((i) => i < 0 || i >= fragments.length)) return null;
  return order.map((i) => fragments[i]).join(" ");
}

export interface SetScore {
  score: number;
  maxScore: number;
  /** Questions still waiting for a teacher. */
  pending: number;
}

/** Adds up a whole attempt. Ungraded questions count in maxScore but not in score. */
export function totalScore(
  results: readonly Pick<GradeResult, "points" | "maxPoints">[],
): SetScore {
  let score = 0;
  let maxScore = 0;
  let pending = 0;
  for (const r of results) {
    maxScore += r.maxPoints;
    if (r.points === null) pending++;
    else score += r.points;
  }
  return { score: round(score), maxScore, pending };
}

/** Score on the 10-point scale Vietnamese schools use, rounded to 0.25 like a teacher would. */
export function toTenPointScale(score: number, maxScore: number): number {
  if (maxScore <= 0) return 0;
  return Math.round((score / maxScore) * 10 * 4) / 4;
}

/** The correct answer as text, for the result screen. */
export function correctAnswerText(q: Question): string {
  switch (q.type) {
    case "mcq":
    case "error_id":
      return q.options[q.answerIndex] ?? "";
    case "pronunciation":
    case "stress":
      return q.words[q.answerIndex]?.word ?? "";
    case "fill_blank":
      return q.answers.map((a) => a[0]).join(" / ");
    case "verb_form":
      return q.blanks.map((b) => b.accepted[0]).join(" / ");
    case "reorder":
    case "rewrite":
      return q.acceptedAnswers[0] ?? "";
    case "reading":
      return q.items
        .map((i, n) =>
          i.kind === "mcq"
            ? `${n + 1}. ${i.options[i.answerIndex]}`
            : i.kind === "true_false"
              ? `${n + 1}. ${i.answer ? "True" : "False"}`
              : `${n + 1}. ${i.acceptedAnswers[0]}`,
        )
        .join("; ");
    case "writing":
    case "speaking":
      return q.sampleAnswer ?? "";
  }
}

/** A student's answer as text, for the teacher's review; "" when blank. */
export function responseText(q: Question, r: QuestionResponse | null | undefined): string {
  if (!r || r.type !== q.type || !isAnswered(r)) return "";
  switch (r.type) {
    case "mcq":
    case "error_id":
    case "pronunciation":
    case "stress": {
      const c = r.choice ?? -1;
      if (q.type === "mcq" || q.type === "error_id") return q.options[c] ?? "";
      if (q.type === "pronunciation" || q.type === "stress") return q.words[c]?.word ?? "";
      return "";
    }
    case "fill_blank":
    case "verb_form":
      return r.blanks.join(" / ");
    case "reorder":
      return q.type === "reorder" ? r.order.map((i) => q.fragments[i] ?? "?").join(" ") : "";
    case "reading":
      return r.items
        .map((a, n) => {
          const item = q.type === "reading" ? q.items[n] : undefined;
          const shown =
            item?.kind === "mcq" && typeof a === "number"
              ? (item.options[a] ?? "")
              : typeof a === "boolean"
                ? a
                  ? "True"
                  : "False"
                : (a ?? "");
          return `${n + 1}. ${shown}`;
        })
        .join("; ");
    case "rewrite":
    case "writing":
    case "speaking":
      return r.text;
  }
}
