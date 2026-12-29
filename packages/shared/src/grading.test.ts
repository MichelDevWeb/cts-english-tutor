import { describe, expect, it } from "vitest";
import { questions } from "./content/fixtures";
import type { Question, QuestionType } from "./content/questions";
import {
  answeredCount,
  correctAnswerText,
  responseText,
  splitBlanks,
  emptyResponse,
  gradeQuestion,
  isAnswered,
  normalizeAnswer,
  responseSchema,
  toStudentQuestion,
  toTenPointScale,
  totalScore,
  type QuestionResponse,
} from "./grading";

function q<T extends QuestionType>(type: T): Extract<Question, { type: T }> {
  const found = questions.find((x) => x.type === type);
  if (!found) throw new Error(type);
  return found as Extract<Question, { type: T }>;
}

/** [response, expected points] for each type; every case runs through gradeQuestion. */
const cases: { name: string; question: Question; response: QuestionResponse; points: number }[] = [
  // mcq-like
  { name: "mcq right", question: q("mcq"), response: { type: "mcq", choice: 1 }, points: 1 },
  { name: "mcq wrong", question: q("mcq"), response: { type: "mcq", choice: 0 }, points: 0 },
  { name: "mcq blank", question: q("mcq"), response: { type: "mcq", choice: null }, points: 0 },
  {
    name: "error_id right",
    question: q("error_id"),
    response: { type: "error_id", choice: 1 },
    points: 1,
  },
  {
    name: "error_id wrong",
    question: q("error_id"),
    response: { type: "error_id", choice: 3 },
    points: 0,
  },
  {
    name: "pronunciation right",
    question: q("pronunciation"),
    response: { type: "pronunciation", choice: 1 },
    points: 1,
  },
  {
    name: "pronunciation wrong",
    question: q("pronunciation"),
    response: { type: "pronunciation", choice: 0 },
    points: 0,
  },
  {
    name: "stress right",
    question: q("stress"),
    response: { type: "stress", choice: 2 },
    points: 1,
  },
  {
    name: "stress wrong",
    question: q("stress"),
    response: { type: "stress", choice: 3 },
    points: 0,
  },
  // fill_blank: answers [["have","eat"],["leave"]]
  {
    name: "fill_blank both right",
    question: q("fill_blank"),
    response: { type: "fill_blank", blanks: ["have", "leave"] },
    points: 1,
  },
  {
    name: "fill_blank second accepted answer, case and spaces",
    question: q("fill_blank"),
    response: { type: "fill_blank", blanks: ["  EAT ", "Leave"] },
    points: 1,
  },
  {
    name: "fill_blank half right",
    question: q("fill_blank"),
    response: { type: "fill_blank", blanks: ["have", "go"] },
    points: 0.5,
  },
  {
    name: "fill_blank missing blank",
    question: q("fill_blank"),
    response: { type: "fill_blank", blanks: ["have"] },
    points: 0.5,
  },
  // verb_form: ["is playing", "'s playing"]
  {
    name: "verb_form right",
    question: q("verb_form"),
    response: { type: "verb_form", blanks: ["is playing"] },
    points: 1,
  },
  {
    name: "verb_form contraction with curly quote and double space",
    question: q("verb_form"),
    response: { type: "verb_form", blanks: ["\u2019s  playing"] },
    points: 1,
  },
  {
    name: "verb_form wrong",
    question: q("verb_form"),
    response: { type: "verb_form", blanks: ["plays"] },
    points: 0,
  },
  // reorder: fragments ["school","I","go","to"], accepted "I go to school."
  {
    name: "reorder right without final dot",
    question: q("reorder"),
    response: { type: "reorder", order: [1, 2, 3, 0] },
    points: 1,
  },
  {
    name: "reorder wrong order",
    question: q("reorder"),
    response: { type: "reorder", order: [0, 1, 2, 3] },
    points: 0,
  },
  {
    name: "reorder fragment used twice",
    question: q("reorder"),
    response: { type: "reorder", order: [1, 2, 3, 3] },
    points: 0,
  },
  {
    name: "reorder incomplete",
    question: q("reorder"),
    response: { type: "reorder", order: [1, 2] },
    points: 0,
  },
  // rewrite: "I wish I could swim."
  {
    name: "rewrite right, lower case, no dot",
    question: q("rewrite"),
    response: { type: "rewrite", text: "i wish i could swim" },
    points: 1,
  },
  {
    name: "rewrite space before dot",
    question: q("rewrite"),
    response: { type: "rewrite", text: "I wish I could swim ." },
    points: 1,
  },
  {
    name: "rewrite wrong",
    question: q("rewrite"),
    response: { type: "rewrite", text: "I wish I can swim." },
    points: 0,
  },
  // reading: [false, 1, "the library"|"library"]
  {
    name: "reading all right",
    question: q("reading"),
    response: { type: "reading", items: [false, 1, "Library"] },
    points: 1,
  },
  {
    name: "reading two of three",
    question: q("reading"),
    response: { type: "reading", items: [true, 1, "the library."] },
    points: 0.67,
  },
  {
    name: "reading none",
    question: q("reading"),
    response: { type: "reading", items: [null, null, null] },
    points: 0,
  },
];

describe("gradeQuestion", () => {
  it.each(cases)("$name", ({ question, response, points }) => {
    expect(responseSchema.parse(response)).toEqual(response);
    const r = gradeQuestion(question, response);
    expect(r.points).toBe(points);
    expect(r.maxPoints).toBe(1);
    expect(r.isCorrect).toBe(points === 1);
  });

  it("covers every auto-graded type", () => {
    const graded = new Set(cases.map((c) => c.question.type));
    for (const x of questions) {
      if (x.type !== "writing" && x.type !== "speaking") expect(graded.has(x.type)).toBe(true);
    }
  });

  it("scores 0 for a missing answer or one of another type", () => {
    expect(gradeQuestion(q("mcq"), null).points).toBe(0);
    expect(gradeQuestion(q("mcq"), { type: "stress", choice: 1 }).points).toBe(0);
  });

  it("leaves writing and speaking for the teacher", () => {
    for (const t of ["writing", "speaking"] as const) {
      const r = gradeQuestion(q(t), { type: t, text: "My school is big." });
      expect(r).toEqual({ points: null, maxPoints: 1, isCorrect: null, parts: null });
      expect(gradeQuestion(q(t), { type: t, text: "  " })).toMatchObject({
        points: 0,
        isCorrect: false,
      });
    }
  });

  it("reports parts for blanks and reading items", () => {
    expect(
      gradeQuestion(q("fill_blank"), { type: "fill_blank", blanks: ["x", "leave"] }).parts,
    ).toEqual([false, true]);
  });
});

describe("normalizeAnswer", () => {
  it("ignores case, spaces, curly quotes and final punctuation", () => {
    expect(normalizeAnswer("  I DON\u2019T   like it !  ")).toBe("i don't like it");
    expect(normalizeAnswer("Hello , world.")).toBe("hello, world");
  });
});

describe("student view", () => {
  it("never contains answers or explanations", () => {
    for (const x of questions) {
      const json = JSON.stringify(toStudentQuestion(x));
      expect(json).not.toMatch(
        /answerIndex|accepted|answers"|explanationVi|correction|ipa|sampleAnswer|rubricVi|sources/,
      );
    }
  });

  it("has an empty response of the right shape for every type", () => {
    for (const x of questions) {
      const r = emptyResponse(toStudentQuestion(x));
      expect(responseSchema.parse(r).type).toBe(x.type);
      expect(isAnswered(r)).toBe(false);
      expect(gradeQuestion(x, r).points ?? 0).toBe(0);
    }
    expect(emptyResponse(toStudentQuestion(q("fill_blank")))).toEqual({
      type: "fill_blank",
      blanks: ["", ""],
    });
  });
});

describe("totals", () => {
  it("adds points and counts ungraded questions", () => {
    expect(
      totalScore([
        { points: 1, maxPoints: 1 },
        { points: 0.5, maxPoints: 1 },
        { points: null, maxPoints: 1 },
      ]),
    ).toEqual({ score: 1.5, maxScore: 3, pending: 1 });
    expect(toTenPointScale(1.5, 3)).toBe(5);
    expect(toTenPointScale(2, 3)).toBe(6.75);
    expect(toTenPointScale(0, 0)).toBe(0);
  });

  it("shows the first correct answer", () => {
    expect(correctAnswerText(q("mcq"))).toBe("goes");
    expect(correctAnswerText(q("reading"))).toBe("1. False; 2. 20; 3. the library");
  });
});

describe("player helpers", () => {
  it("splits a stem around its gaps and counts answered questions", () => {
    expect(splitBlanks("I ____ breakfast at 6 and ____ at 7.")).toEqual([
      "I ",
      " breakfast at 6 and ",
      " at 7.",
    ]);
    expect(
      answeredCount(["a", "b", "c"], {
        a: { type: "mcq", choice: 0 },
        b: { type: "fill_blank", blanks: ["x", ""] },
      }),
    ).toBe(1);
  });
});

describe("responseText", () => {
  it("shows the student's answer as text", () => {
    expect(responseText(q("mcq"), { type: "mcq", choice: 1 })).toBe("goes");
    expect(responseText(q("reorder"), { type: "reorder", order: [1, 2, 3, 0] })).toBe(
      "I go to school",
    );
    expect(responseText(q("reading"), { type: "reading", items: [false, 1, "library"] })).toBe(
      "1. False; 2. 20; 3. library",
    );
    expect(responseText(q("stress"), { type: "stress", choice: 2 })).toBe("return");
    expect(responseText(q("mcq"), { type: "mcq", choice: null })).toBe("");
    expect(responseText(q("mcq"), null)).toBe("");
  });
});
