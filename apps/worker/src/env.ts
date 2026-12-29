import type { AiJobMessage } from "@cts/shared";

/** Worker bindings and secrets (wrangler.jsonc, `wrangler secret put`, .dev.vars locally). */
export interface Env {
  DB: D1Database;
  /** Uploaded documents (same bucket as the API), read by extraction jobs. */
  FILES: R2Bucket;
  AI_JOB_WORKFLOW: Workflow<AiJobMessage>;
  ANTHROPIC_API_KEY: string;
  /** Optional: point the SDK at another endpoint (a local mock in development). */
  ANTHROPIC_BASE_URL?: string;
  /** Daily spending cap for all AI calls, in USD, as a string var. */
  AI_DAILY_CAP_USD: string;
}

export function dailyCapUsd(env: Pick<Env, "AI_DAILY_CAP_USD">): number {
  const cap = Number(env.AI_DAILY_CAP_USD);
  // A missing or broken setting must not mean "unlimited": fall back to zero spend.
  return Number.isFinite(cap) && cap >= 0 ? cap : 0;
}
