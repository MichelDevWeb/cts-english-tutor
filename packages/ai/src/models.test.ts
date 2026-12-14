import { describe, expect, it } from "vitest";
import { costMicroUsd, DEFAULT_MODEL, EFFORT_BY_TASK, estimateCostUsd } from "./models";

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

describe("costMicroUsd", () => {
  it("prices the model that answered, and unknown models conservatively", () => {
    const usage = { inputTokens: 1_000, outputTokens: 500 };
    expect(costMicroUsd(usage, "claude-opus-5-5")).toBe(1_000 * 4 + 500 * 20);
    expect(costMicroUsd(usage, "claude-opus-4-8")).toBe(1_000 * 5 + 500 * 25);
    expect(costMicroUsd(usage, "some-future-model")).toBe(1_000 * 10 + 500 * 50);
  });

  it("charges cache writes at 1.25x input", () => {
    expect(costMicroUsd({ inputTokens: 0, outputTokens: 0, cacheWriteTokens: 1_000 })).toBe(5_000);
  });
});
