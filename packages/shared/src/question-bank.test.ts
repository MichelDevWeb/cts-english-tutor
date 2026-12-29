import { describe, expect, it } from "vitest";
import { questions } from "./content/fixtures";
import {
  answerKey,
  createAssignmentsSchema,
  isOverdue,
  mainSkill,
  questionSummary,
} from "./question-bank";

describe("question bank helpers", () => {
  it("mainSkill picks the skill with the most questions", () => {
    expect(mainSkill([])).toBeNull();
    expect(
      mainSkill([
        { skill: "reading", n: 1 },
        { skill: "grammar", n: 3 },
        { skill: "writing", n: 3 },
      ]),
    ).toBe("grammar");
  });

  it("every type has a one-line summary and an answer key", () => {
    for (const q of questions) {
      const s = questionSummary(q);
      expect(s.length, q.type).toBeGreaterThan(0);
      expect(s).not.toMatch(/\n/);
      expect(answerKey(q), q.type).toBeDefined();
    }
    expect(answerKey(questions.find((q) => q.type === "reading")!)).toEqual({
      items: [
        { answer: false },
        { answerIndex: 1 },
        { acceptedAnswers: ["the library", "library"] },
      ],
    });
  });

  it("due dates need an offset; overdue compares to now", () => {
    expect(
      createAssignmentsSchema.safeParse({ studentIds: ["a"], dueAt: "2026-12-31T23:59:00+07:00" })
        .success,
    ).toBe(true);
    expect(createAssignmentsSchema.safeParse({ studentIds: ["a", "a"], dueAt: null }).success).toBe(
      false,
    );
    const now = new Date("2026-12-20T00:00:00Z");
    expect(isOverdue("2026-12-19T00:00:00Z", now)).toBe(true);
    expect(isOverdue("2026-12-21T00:00:00Z", now)).toBe(false);
    expect(isOverdue(null, now)).toBe(false);
  });
});
