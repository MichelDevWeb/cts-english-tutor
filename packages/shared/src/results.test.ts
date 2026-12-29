import { describe, expect, it } from "vitest";
import { formatScore, resultMood } from "./results";

describe("result helpers", () => {
  it("writes decimals the Vietnamese way", () => {
    expect(formatScore(8.25)).toBe("8,25");
    expect(formatScore(10)).toBe("10");
  });

  it("does not judge work that is not graded at all yet", () => {
    const mood = (scoreTen: number, pending: number) =>
      resultMood({ scoreTen, pending, items: [1, 2] });
    expect(mood(0, 2)).toBe("handedIn");
    expect(mood(5, 1)).toBe("good");
    expect(mood(8, 0)).toBe("great");
    expect(mood(4.75, 0)).toBe("keepTrying");
  });
});
