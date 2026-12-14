import { describe, expect, it } from "vitest";
import { DEFAULT_MODEL, EFFORT_BY_TASK, estimateCostUsd } from "./models";

describe("model config", () => {
  it("defaults to claude-opus-5-5", () => {
    expect(DEFAULT_MODEL).toBe("claude-opus-5-5");
  });

  it("uses high effort for lesson plans and tests", () => {
    expect(EFFORT_BY_TASK.lesson_plan).toBe("high");
    expect(EFFORT_BY_TASK.test).toBe("high");
  });

  it("estimates cost from token usage", () => {
    // 23k in * $4 + 10k out * $20 per 1M tokens = 0.092 + 0.2
    expect(estimateCostUsd({ inputTokens: 23_000, outputTokens: 10_000 })).toBeCloseTo(0.292, 6);
    expect(
      estimateCostUsd({ inputTokens: 0, outputTokens: 0, cacheReadTokens: 1_000_000 }),
    ).toBeCloseTo(0.2, 6);
  });
});
