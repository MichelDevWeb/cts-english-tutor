import {
  BudgetExceededError,
  ClaudeOutputError,
  ClaudeRefusalError,
  type ClaudeContext,
} from "@cts/ai";
import type { schema } from "@cts/db";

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

type CallOutcome<T> = { kind: "done"; value: T } | { kind: "over_budget"; resetsAt: string };

/** An uploaded document file, as the worker reads it from R2 (a fake in tests). */
export interface StoredFile {
  body: ReadableStream<Uint8Array>;
  contentType: string | null;
  size: number;
}

export interface FileSource {
  get(key: string): Promise<StoredFile | null>;
}

/** What a job can use: Claude (with the budget) and the uploaded files. */
export interface JobContext extends ClaudeContext {
  files: FileSource;
}

export interface LoadedJob {
  id: string;
  ownerId: string;
  type: string;
  input: Record<string, unknown>;
}

/** Sets fields on the job row. */
export type SetJob = (values: Partial<typeof schema.aiJobs.$inferInsert>) => Promise<unknown>;

/** The daily budget stayed exhausted for MAX_BUDGET_WAIT_DAYS: the whole job gives up. */
export class BudgetGaveUpError extends Error {
  override readonly name = "BudgetGaveUpError";
  constructor() {
    super(`daily AI budget still exhausted after ${MAX_BUDGET_WAIT_DAYS} days`);
  }
}

/**
 * Runs `call` (one Claude request and what it needs) as a retried step named `${label} #<day>`.
 * Over the daily cap the job is set to waiting_budget and sleeps until the cap resets, then
 * tries again: it never calls the API while over budget. Refusals and schema mismatches are
 * not retried. The value must be plain JSON (Workflows stores it).
 */
export async function withBudget<T>(
  step: Step,
  label: string,
  setJob: SetJob,
  nonRetryable: MakeNonRetryable,
  call: () => Promise<T>,
): Promise<T> {
  for (let day = 0; day <= MAX_BUDGET_WAIT_DAYS; day++) {
    const outcome = await step.do<CallOutcome<T>>(
      `${label} #${day}`,
      { retries: CALL_RETRIES, timeout: "10 minutes" },
      async ({ attempt }) => {
        await setJob({ status: "running", attempts: attempt });
        try {
          return { kind: "done", value: await call() };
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
    if (outcome.kind === "done") return outcome.value;

    await step.do(`${label}: wait for budget #${day}`, null, async () => {
      await setJob({ status: "waiting_budget", error: null });
      return null;
    });
    await step.sleepUntil(`${label}: budget resets #${day}`, new Date(outcome.resetsAt));
  }
  throw new BudgetGaveUpError();
}
