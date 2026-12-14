import { DEFAULT_MODEL } from "@cts/ai";

/** Name of the BullMQ queue that carries all AI and document jobs. */
export const AI_QUEUE = "ai-jobs";

export interface PingJob {
  type: "ping";
  message: string;
}

export type AiJobData = PingJob;

export interface JobResult {
  ok: true;
  echo: string;
  model: string;
}

/**
 * Pure job handler: no Redis, no network, so it is unit-testable.
 * Real handlers (extract, lesson_plan, exercises...) are added in T0.6 and phase 1.
 */
export async function handleJob(data: AiJobData): Promise<JobResult> {
  switch (data.type) {
    case "ping":
      return { ok: true, echo: data.message, model: DEFAULT_MODEL };
  }
}
