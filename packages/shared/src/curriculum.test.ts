import { describe, expect, it } from "vitest";
import { gradeLevelSchema, stageOfGrade } from "./curriculum";
import { isVisibleToStudents } from "./roles";

describe("stageOfGrade", () => {
  it("maps grades to school stages", () => {
    expect(stageOfGrade(1)).toBe("tieu_hoc");
    expect(stageOfGrade(5)).toBe("tieu_hoc");
    expect(stageOfGrade(6)).toBe("thcs");
    expect(stageOfGrade(9)).toBe("thcs");
    expect(stageOfGrade(10)).toBe("thpt");
    expect(stageOfGrade(12)).toBe("thpt");
  });

  it("rejects grades outside 1-12", () => {
    expect(gradeLevelSchema.safeParse(0).success).toBe(false);
    expect(gradeLevelSchema.safeParse(13).success).toBe(false);
    expect(() => stageOfGrade(13)).toThrow();
  });
});

describe("isVisibleToStudents", () => {
  it("only shows approved content", () => {
    expect(isVisibleToStudents("approved")).toBe(true);
    expect(isVisibleToStudents("draft")).toBe(false);
    expect(isVisibleToStudents("archived")).toBe(false);
  });
});
