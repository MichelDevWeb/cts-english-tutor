import { describe, expect, it } from "vitest";
import type { z } from "zod";
import { contentBodySchemas, QUESTION_TYPES } from ".";
import {
  exerciseSet,
  grammarSheet,
  lessonPlan5512,
  questions,
  tutorLessonPlan,
  vocabList,
} from "./fixtures";
import { lessonPlanSchema } from "./lesson-plan";
import { questionSchema } from "./questions";
import { grammarSheetSchema } from "./grammar";
import { vocabListSchema } from "./vocab";

/** parse -> JSON text (as stored in D1) -> parse again gives the same value. */
function roundTrip<S extends z.ZodType>(schema: S, value: unknown): z.infer<S> {
  const first = schema.parse(value);
  const second = schema.parse(JSON.parse(JSON.stringify(first)));
  expect(second).toEqual(first);
  expect(first).toEqual(value);
  return second;
}

const clone = <T>(v: T): T => structuredClone(v);

describe("round trip", () => {
  it("CV 5512 lesson plan (hand-written sample)", () => {
    const plan = roundTrip(lessonPlanSchema, lessonPlan5512);
    expect(plan.template).toBe("cv5512");
  });
  it("tutor lesson plan", () => roundTrip(lessonPlanSchema, tutorLessonPlan));
  it("grammar sheet", () => roundTrip(grammarSheetSchema, grammarSheet));
  it("vocab list", () => roundTrip(vocabListSchema, vocabList));
  it("one question of each of the 11 types", () => {
    expect(questions.map((q) => q.type).sort()).toEqual([...QUESTION_TYPES].sort());
    for (const q of questions) roundTrip(questionSchema, q);
  });
  it("every content body schema", () => {
    roundTrip(contentBodySchemas.lesson_plan, lessonPlan5512);
    roundTrip(contentBodySchemas.grammar_sheet, grammarSheet);
    roundTrip(contentBodySchemas.vocab_list, vocabList);
    roundTrip(contentBodySchemas.exercise_set, exerciseSet);
  });
});

describe("CV 5512 structure", () => {
  it("needs all four activities, each with a) b) c) d)", () => {
    const noPractice = clone(lessonPlan5512) as Record<string, unknown> & typeof lessonPlan5512;
    delete (noPractice.activities as Partial<typeof noPractice.activities>).practice;
    expect(lessonPlanSchema.safeParse(noPractice).success).toBe(false);

    const noProduct = clone(lessonPlan5512);
    (noProduct.activities.warmUp as { product: string }).product = " ";
    expect(lessonPlanSchema.safeParse(noProduct).success).toBe(false);

    const noConclude = clone(lessonPlan5512);
    delete (noConclude.activities.application.organization as Partial<{ conclude: string }>)
      .conclude;
    expect(lessonPlanSchema.safeParse(noConclude).success).toBe(false);

    const noNewKnowledge = clone(lessonPlan5512);
    noNewKnowledge.activities.newKnowledge = [];
    expect(lessonPlanSchema.safeParse(noNewKnowledge).success).toBe(false);
  });

  it("rejects a source reference without a page", () => {
    const bad = clone(lessonPlan5512);
    (bad.activities.warmUp.sources[0] as { page: number }).page = 0;
    expect(lessonPlanSchema.safeParse(bad).success).toBe(false);
  });
});

describe("question integrity", () => {
  const find = <T extends (typeof questions)[number]["type"]>(type: T) =>
    clone(questions.find((q) => q.type === type)!) as Extract<
      (typeof questions)[number],
      { type: T }
    >;
  const ok = (q: unknown) => questionSchema.safeParse(q).success;

  it("MCQ: answer inside options, options distinct", () => {
    expect(ok({ ...find("mcq"), answerIndex: 4 })).toBe(false);
    expect(ok({ ...find("mcq"), options: ["go", "Go ", "went"] })).toBe(false);
    expect(ok({ ...find("mcq"), options: ["go"] })).toBe(false);
  });
  it("blanks match answers", () => {
    expect(ok({ ...find("fill_blank"), answers: [["have"]] })).toBe(false);
    expect(ok({ ...find("verb_form"), stem: "He (play) football now." })).toBe(false);
    expect(ok({ ...find("fill_blank"), answers: [["have"], []] })).toBe(false);
  });
  it("error_id options appear in the sentence", () => {
    expect(ok({ ...find("error_id"), options: ["She", "doesn't", "milk", "very much"] })).toBe(
      false,
    );
  });
  it("pronunciation: underlined part is in the word", () => {
    const q = find("pronunciation");
    q.words[0] = { word: "books", underlined: "z", ipa: "/bʊks/" };
    expect(ok(q)).toBe(false);
  });
  it("reading MCQ items are checked too", () => {
    const q = find("reading");
    q.items[1] = {
      kind: "mcq",
      stem: "x",
      options: ["a", "b"],
      answerIndex: 2,
      explanationVi: "x",
    };
    expect(ok(q)).toBe(false);
  });
  it("vocab IPA is written between slashes", () => {
    const v = clone(vocabList);
    v.items[0]!.ipa = "kʌmpəs";
    expect(vocabListSchema.safeParse(v).success).toBe(false);
  });
  it("unknown question type is rejected", () => {
    expect(ok({ ...find("mcq"), type: "matching" })).toBe(false);
  });
});
