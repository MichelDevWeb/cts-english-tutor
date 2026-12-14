/**
 * Claude model configuration. Every AI call goes through packages/ai so model choice,
 * effort and cost tracking live in one place.
 *
 * claude-opus-5-5: thinking is always on and cannot be disabled; tune with effort.
 * Its default effort is "medium", so always set effort explicitly.
 */
export const DEFAULT_MODEL = "claude-opus-5-5";

export type Effort = "low" | "medium" | "high" | "xhigh" | "max";

export type AiTask =
  | "extract"
  | "analyze"
  | "lesson_plan"
  | "grammar"
  | "material"
  | "exercises"
  | "test"
  | "verify"
  | "grade_writing";

/** Effort per task. Lesson plans and tests get "high", per docs/PLAN.md. */
export const EFFORT_BY_TASK: Record<AiTask, Effort> = {
  extract: "medium",
  analyze: "medium",
  lesson_plan: "high",
  grammar: "medium",
  material: "medium",
  exercises: "medium",
  test: "high",
  verify: "medium",
  grade_writing: "medium",
};

/** USD per 1M tokens for claude-opus-5-5 (Anthropic first-party pricing, Nov 2026). */
export const PRICING_USD_PER_MTOK = {
  [DEFAULT_MODEL]: { input: 4, output: 20, cacheRead: 0.2 },
} as const;

export interface TokenUsage {
  inputTokens: number;
  outputTokens: number;
  cacheReadTokens?: number;
}

export function estimateCostUsd(
  usage: TokenUsage,
  model: keyof typeof PRICING_USD_PER_MTOK = DEFAULT_MODEL,
): number {
  const price = PRICING_USD_PER_MTOK[model];
  const cost =
    (usage.inputTokens * price.input +
      usage.outputTokens * price.output +
      (usage.cacheReadTokens ?? 0) * price.cacheRead) /
    1_000_000;
  return Math.round(cost * 1_000_000) / 1_000_000;
}
