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

/**
 * USD per 1M tokens (Anthropic first-party pricing, Nov 2026). Cache writes (5-minute TTL)
 * cost 1.25x input. Server-side fallbacks can answer with another model, so the price is
 * looked up by the model that actually answered (`response.model`).
 */
export const PRICING_USD_PER_MTOK: Record<string, ModelPrice> = {
  "claude-opus-5-5": { input: 4, output: 20, cacheRead: 0.2 },
  "claude-opus-5": { input: 5, output: 25, cacheRead: 0.5 },
  "claude-opus-4-8": { input: 5, output: 25, cacheRead: 0.5 },
};

/** Used for a model missing from the table: priced high so the daily cap errs on the safe side. */
export const UNKNOWN_MODEL_PRICE: ModelPrice = { input: 10, output: 50, cacheRead: 1 };

export interface ModelPrice {
  input: number;
  output: number;
  cacheRead: number;
}

export interface TokenUsage {
  inputTokens: number;
  outputTokens: number;
  cacheReadTokens?: number;
  cacheWriteTokens?: number;
}

export function priceOf(model: string): ModelPrice {
  return PRICING_USD_PER_MTOK[model] ?? UNKNOWN_MODEL_PRICE;
}

/** Cost in millionths of a USD (integer), as stored in ai_usage.cost_micro_usd. */
export function costMicroUsd(usage: TokenUsage, model: string = DEFAULT_MODEL): number {
  const price = priceOf(model);
  // tokens * (USD per 1M tokens) / 1M * 1M micro-USD per USD = tokens * price
  return Math.ceil(
    usage.inputTokens * price.input +
      usage.outputTokens * price.output +
      (usage.cacheReadTokens ?? 0) * price.cacheRead +
      (usage.cacheWriteTokens ?? 0) * price.input * 1.25,
  );
}

export function estimateCostUsd(usage: TokenUsage, model: string = DEFAULT_MODEL): number {
  return costMicroUsd(usage, model) / 1_000_000;
}
