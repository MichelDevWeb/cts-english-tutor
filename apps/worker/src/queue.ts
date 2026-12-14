import { aiJobMessageSchema, type AiJobMessage } from "@cts/shared";

/** The part of the Workflow binding the consumer needs. */
export interface WorkflowStarter {
  create(options: { id: string; params: AiJobMessage }): Promise<unknown>;
}

/** Workflows refuses a second instance with the same id: the job was already started. */
function isAlreadyStarted(err: unknown): boolean {
  const text = err instanceof Error ? err.message : String(err);
  return /already.exists|10405/i.test(text);
}

/**
 * Queue consumer for cts-ai-jobs. Each message starts one Workflow instance whose id is the
 * job id, so a message delivered twice (queues are at-least-once) never runs a job twice.
 * The queue absorbs bursts above the Workflow creation rate limit; failures retry with backoff.
 */
export async function consumeAiJobs(
  batch: MessageBatch<unknown>,
  workflow: WorkflowStarter,
): Promise<void> {
  for (const message of batch.messages) {
    const parsed = aiJobMessageSchema.safeParse(message.body);
    if (!parsed.success) {
      console.error({ event: "ai_job_bad_message", id: message.id });
      message.ack();
      continue;
    }
    try {
      await workflow.create({ id: parsed.data.jobId, params: parsed.data });
      message.ack();
    } catch (err) {
      if (isAlreadyStarted(err)) {
        message.ack();
        continue;
      }
      const delaySeconds = Math.min(300, 30 * 2 ** (message.attempts - 1));
      console.error({
        event: "ai_job_start_failed",
        jobId: parsed.data.jobId,
        attempts: message.attempts,
        error: err instanceof Error ? err.message : String(err),
      });
      message.retry({ delaySeconds });
    }
  }
}
