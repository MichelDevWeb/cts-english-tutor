import {
  BudgetExceededError,
  ClaudeOutputError,
  ClaudeRefusalError,
  runSampleJob,
  sampleJobInput,
  type ClaudeContext,
} from "@cts/ai";
import { schema } from "@cts/db";
import { eq } from "drizzle-orm";

/** Retries for a Claude call: 3 more attempts, 30 s then 60 s then 120 s apart. */
export const CALL_RETRIES = { limit: 3, delay: "30 seconds", backoff: "exponential" } as const;

/** Waiting for the budget gives up after this many days (the job is marked failed). */
export const MAX_BUDGET_WAIT_DAYS = 7;

/**
 * The parts of a Workflow step this runner uses. workflow.ts adapts the real WorkflowStep;
 * tests pass a fake that runs callbacks inline and records sleeps.
 */
export interface Step {
  do<T>(
    name: string,
    config: { retries: typeof CALL_RETRIES; timeout: string } | null,
    fn: (ctx: { attempt: number }) => Promise<T>,
  ): Promise<T>;
  sleepUntil(name: string, until: Date): Promise<void>;
}

/** Marks an error so the Workflow does not retry it (refusals, bad input, schema mismatches). */
export type MakeNonRetryable = (message: string) => Error;

type CallOutcome =
  { kind: "done"; output: Record<string, unknown> } | { kind: "over_budget"; resetsAt: string };

/**
 * Runs one ai_jobs row to the end. Every side effect is a named step, so a Workflow that
 * restarts after a crash replays finished steps from storage instead of calling Claude again.
 *
 * Over the daily cap the job is set to waiting_budget and sleeps until the cap resets, then
 * tries again: it never calls the API while over budget.
 */
export async function runAiJob(
  ctx: ClaudeContext,
  step: Step,
  jobId: string,
  nonRetryable: MakeNonRetryable,
): Promise<{ status: "succeeded" | "failed" }> {
  const { db } = ctx;
  const { aiJobs } = schema;
  const setJob = (values: Partial<typeof aiJobs.$inferInsert>) =>
    db.update(aiJobs).set(values).where(eq(aiJobs.id, jobId));

  try {
    const job = await step.do("load job", null, async () => {
      const [row] = await db.select().from(aiJobs).where(eq(aiJobs.id, jobId)).limit(1);
      if (!row) throw nonRetryable(`job ${jobId} not found`);
      await setJob({ status: "running", progress: 0.1 });
      return { id: row.id, ownerId: row.ownerId, type: row.type, input: row.input };
    });

    for (let day = 0; day <= MAX_BUDGET_WAIT_DAYS; day++) {
      const outcome = await step.do<CallOutcome>(
        `call claude #${day}`,
        { retries: CALL_RETRIES, timeout: "10 minutes" },
        async ({ attempt }) => {
          await setJob({ status: "running", attempts: attempt });
          try {
            switch (job.type) {
              case "sample": {
                const input = sampleJobInput.safeParse(job.input);
                if (!input.success) throw nonRetryable("invalid job input");
                const result = await runSampleJob(ctx, { ...job, input: input.data });
                return {
                  kind: "done",
                  output: {
                    ...result.data,
                    model: result.model,
                    promptRef: result.promptRef,
                    costMicroUsd: result.costMicroUsd,
                  },
                };
              }
              default:
                throw nonRetryable(`job type ${job.type} is not implemented yet`);
            }
          } catch (err) {
            if (err instanceof BudgetExceededError) {
              return { kind: "over_budget", resetsAt: err.resetsAt.toISOString() };
            }
            if (err instanceof ClaudeRefusalError || err instanceof ClaudeOutputError) {
              throw nonRetryable(err.message);
            }
            throw err;
          }
        },
      );

      if (outcome.kind === "done") {
        await step.do("save result", null, async () => {
          await setJob({ status: "succeeded", progress: 1, output: outcome.output, error: null });
          return null;
        });
        return { status: "succeeded" };
      }

      await step.do(`wait for budget #${day}`, null, async () => {
        await setJob({ status: "waiting_budget", error: null });
        return null;
      });
      await step.sleepUntil(`budget resets #${day}`, new Date(outcome.resetsAt));
    }
    throw nonRetryable(`daily AI budget still exhausted after ${MAX_BUDGET_WAIT_DAYS} days`);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    await step.do("mark failed", null, async () => {
      await setJob({ status: "failed", error: message.slice(0, 500) });
      return null;
    });
    return { status: "failed" };
  }
}
