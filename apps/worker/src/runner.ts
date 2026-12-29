import { runSampleJob, sampleJobInput } from "@cts/ai";
import { schema } from "@cts/db";
import { eq } from "drizzle-orm";
import { runExtraction } from "./extract";
import {
  withBudget,
  type JobContext,
  type LoadedJob,
  type MakeNonRetryable,
  type SetJob,
  type Step,
} from "./steps";

export * from "./steps";

/**
 * Runs one ai_jobs row to the end. Every side effect is a named step, so a Workflow that
 * restarts after a crash replays finished steps from storage instead of calling Claude again.
 */
export async function runAiJob(
  ctx: JobContext,
  step: Step,
  jobId: string,
  nonRetryable: MakeNonRetryable,
): Promise<{ status: "succeeded" | "failed" }> {
  const { db } = ctx;
  const { aiJobs } = schema;
  const setJob: SetJob = (values) => db.update(aiJobs).set(values).where(eq(aiJobs.id, jobId));

  try {
    const job = await step.do<LoadedJob>("load job", null, async () => {
      const [row] = await db.select().from(aiJobs).where(eq(aiJobs.id, jobId)).limit(1);
      if (!row) throw nonRetryable(`job ${jobId} not found`);
      await setJob({ status: "running", progress: 0.1 });
      return { id: row.id, ownerId: row.ownerId, type: row.type, input: row.input };
    });

    let output: Record<string, unknown>;
    switch (job.type) {
      case "sample": {
        const input = sampleJobInput.safeParse(job.input);
        if (!input.success) throw nonRetryable("invalid job input");
        output = await withBudget(step, "call claude", setJob, nonRetryable, async () => {
          const result = await runSampleJob(ctx, { ...job, input: input.data });
          return {
            ...result.data,
            model: result.model,
            promptRef: result.promptRef,
            costMicroUsd: result.costMicroUsd,
          };
        });
        break;
      }
      case "extract": {
        const result = await runExtraction(ctx, step, job, setJob, nonRetryable);
        if (result.pagesDone === 0) {
          throw new Error(result.firstError ?? "no page could be extracted");
        }
        output = { ...result };
        break;
      }
      default:
        throw nonRetryable(`job type ${job.type} is not implemented yet`);
    }

    await step.do("save result", null, async () => {
      await setJob({ status: "succeeded", progress: 1, output, error: null });
      return null;
    });
    return { status: "succeeded" };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    await step.do("mark failed", null, async () => {
      await setJob({ status: "failed", error: message.slice(0, 500) });
      return null;
    });
    return { status: "failed" };
  }
}
