import { z } from "zod";
import { difficultySchema, skillSchema, sourcesSchema, nonEmptyText } from "./common";

/**
 * The 11 question types of the question bank. Each is an object with a `type` tag; the shape
 * holds exactly what auto-grading (T1.13) and printing (T1.11) need. Integrity rules that do not
 * depend on the language (one correct option, distinct options, blank count = answer count) are
 * checked here; checks that need a model (the re-solve pass) come in T1.9.
 */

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
export const questionTypeSchema = z.enum(QUESTION_TYPES);
export type QuestionType = z.infer<typeof questionTypeSchema>;

/** A gap in a stem is written as four or more underscores. */
export const BLANK = "____";
const BLANK_RE = /_{4,}/g;

export function countBlanks(s: string): number {
  return s.match(BLANK_RE)?.length ?? 0;
}

/** Fields every question has. */
const base = {
  /** Giải thích đáp án bằng tiếng Việt, shown to the student after answering. */
  explanationVi: nonEmptyText(),
  skill: skillSchema,
  difficulty: difficultySchema,
  /** grammar_points.code values. */
  grammarPointCodes: z.array(z.string().min(1)),
  sources: sourcesSchema,
};

/** Accepted answers for one gap: several spellings may be right ("don't" / "do not"). */
const acceptedSchema = z.array(nonEmptyText()).min(1);

function distinct(values: string[]): boolean {
  const norm = values.map((v) => v.trim().toLowerCase());
  return new Set(norm).size === norm.length;
}

function checkOptions(
  q: { options: string[]; answerIndex: number },
  ctx: z.RefinementCtx,
  path = ["answerIndex"],
): void {
  if (q.answerIndex >= q.options.length) {
    ctx.addIssue({ code: "custom", path, message: "answerIndex is outside options" });
  }
  if (!distinct(q.options)) {
    ctx.addIssue({ code: "custom", path: ["options"], message: "options must be distinct" });
  }
}

const options = z.array(nonEmptyText()).min(2).max(6);
const answerIndex = z.number().int().min(0);

/** Trắc nghiệm: exactly one correct option, by index. */
export const mcqQuestionSchema = z
  .object({ type: z.literal("mcq"), ...base, stem: nonEmptyText(), options, answerIndex })
  .superRefine((q, ctx) => checkOptions(q, ctx));

/** Điền từ: "She ____ to school." with accepted answers per gap. */
export const fillBlankQuestionSchema = z
  .object({
    type: z.literal("fill_blank"),
    ...base,
    stem: nonEmptyText(),
    /** Optional word bank shown to the student. */
    wordBank: z.array(nonEmptyText()),
    answers: z.array(acceptedSchema).min(1),
  })
  .superRefine((q, ctx) => {
    if (countBlanks(q.stem) !== q.answers.length) {
      ctx.addIssue({ code: "custom", path: ["answers"], message: "one answer list per blank" });
    }
  });

/** Chia động từ: "He ____ (go) to school yesterday." */
export const verbFormQuestionSchema = z
  .object({
    type: z.literal("verb_form"),
    ...base,
    stem: nonEmptyText(),
    blanks: z.array(z.object({ baseVerb: nonEmptyText(), accepted: acceptedSchema })).min(1),
  })
  .superRefine((q, ctx) => {
    if (countBlanks(q.stem) !== q.blanks.length) {
      ctx.addIssue({ code: "custom", path: ["blanks"], message: "one entry per blank" });
    }
  });

/** Sắp xếp câu: fragments in shuffled order; any accepted full sentence is right. */
export const reorderQuestionSchema = z.object({
  type: z.literal("reorder"),
  ...base,
  fragments: z.array(nonEmptyText()).min(2),
  acceptedAnswers: acceptedSchema,
});

/** Viết lại câu: original sentence + cue ("Begin with: ...", "Use: ..."). */
export const rewriteQuestionSchema = z.object({
  type: z.literal("rewrite"),
  ...base,
  original: nonEmptyText(),
  cue: nonEmptyText(),
  acceptedAnswers: acceptedSchema,
});

/** Sub-questions of a reading passage (flat union, no nesting of reading in reading). */
export const readingItemSchema = z.discriminatedUnion("kind", [
  z
    .object({
      kind: z.literal("mcq"),
      stem: nonEmptyText(),
      options,
      answerIndex,
      explanationVi: nonEmptyText(),
    })
    .superRefine((q, ctx) => checkOptions(q, ctx)),
  z.object({
    kind: z.literal("true_false"),
    statement: nonEmptyText(),
    answer: z.boolean(),
    explanationVi: nonEmptyText(),
  }),
  z.object({
    kind: z.literal("short_answer"),
    stem: nonEmptyText(),
    acceptedAnswers: acceptedSchema,
    explanationVi: nonEmptyText(),
  }),
]);

/** Đọc hiểu: a passage and its questions. `explanationVi` covers the passage as a whole. */
export const readingQuestionSchema = z.object({
  type: z.literal("reading"),
  ...base,
  title: z.string().nullable(),
  passage: nonEmptyText(),
  items: z.array(readingItemSchema).min(1),
});

/** Tìm lỗi sai: the sentence split into segments; A-D are the underlined ones. */
export const errorIdQuestionSchema = z
  .object({
    type: z.literal("error_id"),
    ...base,
    sentence: nonEmptyText(),
    /** The underlined parts, in order, each appearing in `sentence`. */
    options,
    answerIndex,
    correction: nonEmptyText(),
  })
  .superRefine((q, ctx) => {
    checkOptions(q, ctx);
    q.options.forEach((o, i) => {
      if (!q.sentence.includes(o)) {
        ctx.addIssue({ code: "custom", path: ["options", i], message: "not in the sentence" });
      }
    });
  });

/** Phát âm: which word's underlined part is pronounced differently. */
export const pronunciationQuestionSchema = z
  .object({
    type: z.literal("pronunciation"),
    ...base,
    words: z
      .array(z.object({ word: nonEmptyText(), underlined: nonEmptyText(), ipa: nonEmptyText() }))
      .min(3)
      .max(4),
    answerIndex,
  })
  .superRefine((q, ctx) => {
    if (q.answerIndex >= q.words.length) {
      ctx.addIssue({ code: "custom", path: ["answerIndex"], message: "outside words" });
    }
    q.words.forEach((w, i) => {
      if (!w.word.toLowerCase().includes(w.underlined.toLowerCase())) {
        ctx.addIssue({
          code: "custom",
          path: ["words", i],
          message: "underlined part not in word",
        });
      }
    });
    if (!distinct(q.words.map((w) => w.word))) {
      ctx.addIssue({ code: "custom", path: ["words"], message: "words must be distinct" });
    }
  });

/** Trọng âm: which word is stressed on a different syllable. */
export const stressQuestionSchema = z
  .object({
    type: z.literal("stress"),
    ...base,
    words: z
      .array(z.object({ word: nonEmptyText(), ipa: nonEmptyText() }))
      .min(3)
      .max(4),
    answerIndex,
  })
  .superRefine((q, ctx) => {
    if (q.answerIndex >= q.words.length) {
      ctx.addIssue({ code: "custom", path: ["answerIndex"], message: "outside words" });
    }
    if (!distinct(q.words.map((w) => w.word))) {
      ctx.addIssue({ code: "custom", path: ["words"], message: "words must be distinct" });
    }
  });

/** Viết: graded by the teacher or by AI with a rubric (T2.5). */
export const writingQuestionSchema = z.object({
  type: z.literal("writing"),
  ...base,
  prompt: nonEmptyText(),
  minWords: z.number().int().min(1).nullable(),
  maxWords: z.number().int().min(1).nullable(),
  /** What a good answer must do, in Vietnamese, for the grader and the student. */
  rubricVi: z.array(nonEmptyText()).min(1),
  sampleAnswer: z.string().nullable(),
});

/** Nói: a prompt to answer aloud, or a sentence to read (pronunciation scoring in T3.2). */
export const speakingQuestionSchema = z.object({
  type: z.literal("speaking"),
  ...base,
  prompt: nonEmptyText(),
  targetSentence: z.string().nullable(),
  sampleAnswer: z.string().nullable(),
});

export const questionSchema = z.discriminatedUnion("type", [
  mcqQuestionSchema,
  fillBlankQuestionSchema,
  verbFormQuestionSchema,
  reorderQuestionSchema,
  rewriteQuestionSchema,
  readingQuestionSchema,
  errorIdQuestionSchema,
  pronunciationQuestionSchema,
  stressQuestionSchema,
  writingQuestionSchema,
  speakingQuestionSchema,
]);
export type Question = z.infer<typeof questionSchema>;
export type QuestionOf<T extends QuestionType> = Extract<Question, { type: T }>;

/** Body of an exercise_set content version, and the output of exercise generation. */
export const exerciseSetSchema = z.object({
  title: nonEmptyText(),
  /** Instructions for the student, in Vietnamese. */
  instructionsVi: z.string().nullable(),
  questions: z.array(questionSchema).min(1),
});
export type ExerciseSet = z.infer<typeof exerciseSetSchema>;
