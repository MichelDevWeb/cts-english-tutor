import { anthropicFileUploader, anthropicTransport } from "@cts/ai";
import { createDb } from "@cts/db";
import type { AiJobMessage } from "@cts/shared";
import {
  WorkflowEntrypoint,
  type WorkflowEvent,
  type WorkflowStep,
  type WorkflowTimeoutDuration,
} from "cloudflare:workers";
import { NonRetryableError } from "cloudflare:workflows";
import { dailyCapUsd, type Env } from "./env";
import { runAiJob, type Step } from "./runner";

/** One instance per ai_jobs row (instance id = job id). Started by the queue consumer. */
export class AiJobWorkflow extends WorkflowEntrypoint<Env, AiJobMessage> {
  override async run(event: Readonly<WorkflowEvent<AiJobMessage>>, step: WorkflowStep) {
    const claude = {
      apiKey: this.env.ANTHROPIC_API_KEY,
      baseURL: this.env.ANTHROPIC_BASE_URL || undefined,
    };
    const files = this.env.FILES;
    const ctx = {
      db: createDb(this.env.DB),
      transport: anthropicTransport(claude),
      uploadFile: anthropicFileUploader(claude),
      files: {
        async get(key: string) {
          const o = await files.get(key);
          return o
            ? { body: o.body, contentType: o.httpMetadata?.contentType ?? null, size: o.size }
            : null;
        },
      },
      dailyCapUsd: dailyCapUsd(this.env),
    };
    return runAiJob(ctx, adaptStep(step), event.payload.jobId, (m) => new NonRetryableError(m));
  }
}

/** Narrow the real WorkflowStep to the runner's Step interface. */
function adaptStep(step: WorkflowStep): Step {
  return {
    async do<T>(
      name: string,
      config: Parameters<Step["do"]>[1],
      fn: (ctx: { attempt: number }) => Promise<T>,
    ): Promise<T> {
      // Step results here are plain JSON objects; the cast bridges the Rpc.Serializable bound.
      const run = fn as unknown as () => Promise<Rpc.Serializable<unknown>>;
      const result = config
        ? await step.do(
            name,
            { retries: { ...config.retries }, timeout: config.timeout as WorkflowTimeoutDuration },
            run,
          )
        : await step.do(name, run);
      return result as T;
    },
    sleepUntil: (name, until) => step.sleepUntil(name, until),
  };
}
