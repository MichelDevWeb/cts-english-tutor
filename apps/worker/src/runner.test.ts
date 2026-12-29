import type { BetaMessage } from "@anthropic-ai/sdk/resources/beta/messages/messages";
import type { ClaudeTransport } from "@cts/ai";
import { schema, type Db } from "@cts/db";
import { createTestDb } from "@cts/db/testing";
import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { consumeAiJobs } from "./queue";
import { CALL_RETRIES, runAiJob, type Step } from "./runner";

class NonRetryable extends Error {}
const nonRetryable = (m: string) => new NonRetryable(m);

function reply(overrides: Partial<BetaMessage> = {}): BetaMessage {
  return {
    id: "msg_test",
    type: "message",
    role: "assistant",
    model: "claude-opus-5-5",
    content: [
      {
        type: "text",
        text: JSON.stringify({ example: "I have finished.", explanationVi: "Hiện tại hoàn thành" }),
        citations: null,
      },
    ],
    stop_reason: "end_turn",
    stop_sequence: null,
    stop_details: null,
    container: null,
    context_management: null,
    usage: { input_tokens: 1_000, output_tokens: 200 },
    ...overrides,
  } as BetaMessage;
}

/**
 * Runs steps inline like Workflows: retries a failing step up to its limit (no delay) unless
 * the error is non-retryable, records sleeps, and lets a sleep advance the fake clock.
 */
function fakeStep(clock: { now: Date }) {
  const sleeps: Date[] = [];
  const names: string[] = [];
  const step: Step = {
    async do(name, config, fn) {
      names.push(name);
      const limit = config?.retries.limit ?? 0;
      for (let attempt = 1; ; attempt++) {
        try {
          return await fn({ attempt });
        } catch (err) {
          if (err instanceof NonRetryable || attempt > limit) throw err;
        }
      }
    },
    async sleepUntil(_name, until) {
      sleeps.push(until);
      clock.now = until;
    },
  };
  return { step, sleeps, names };
}

describe("runAiJob", () => {
  let db: Db;
  let ownerId: string;
  const clock = { now: new Date("2026-12-14T10:00:00Z") };

  beforeEach(async () => {
    clock.now = new Date("2026-12-14T10:00:00Z");
    db = (await createTestDb()).db as unknown as Db;
    const [u] = await db
      .insert(schema.users)
      .values({ role: "teacher", name: "T", email: "t@example.com" })
      .returning();
    ownerId = u!.id;
    await db.insert(schema.aiJobs).values({
      id: "job-1",
      ownerId,
      type: "sample",
      input: { grammarPoint: "present perfect", grade: 8 },
    });
  });

  const job = async () =>
    (await db.select().from(schema.aiJobs).where(eq(schema.aiJobs.id, "job-1")))[0]!;
  const ctx = (transport: ClaudeTransport, dailyCapUsd = 1) => ({
    db,
    transport,
    dailyCapUsd,
    now: () => clock.now,
    files: { get: async () => null },
  });

  it("runs a sample job: output saved, tokens and cost logged", async () => {
    const transport = vi.fn(async () => reply());
    const { step } = fakeStep(clock);
    await expect(runAiJob(ctx(transport), step, "job-1", nonRetryable)).resolves.toEqual({
      status: "succeeded",
    });
    const j = await job();
    expect(j.status).toBe("succeeded");
    expect(j.output).toMatchObject({ example: "I have finished.", promptRef: "sample.v1" });
    const usage = await db.select().from(schema.aiUsage);
    expect(usage).toEqual([
      expect.objectContaining({
        jobId: "job-1",
        inputTokens: 1_000,
        outputTokens: 200,
        costMicroUsd: 8_000,
      }),
    ]);
  });

  it("retries a transient failure 3 times, then marks the job failed", async () => {
    const transport = vi.fn(async (): Promise<BetaMessage> => {
      throw new Error("overloaded");
    });
    const { step } = fakeStep(clock);
    await runAiJob(ctx(transport), step, "job-1", nonRetryable);
    expect(transport).toHaveBeenCalledTimes(1 + CALL_RETRIES.limit);
    const j = await job();
    expect(j).toMatchObject({ status: "failed", error: "overloaded", attempts: 4 });
  });

  it("succeeds on a retry after a transient failure", async () => {
    const transport = vi
      .fn<ClaudeTransport>()
      .mockRejectedValueOnce(new Error("socket hang up"))
      .mockResolvedValue(reply());
    const { step } = fakeStep(clock);
    await runAiJob(ctx(transport), step, "job-1", nonRetryable);
    expect((await job()).status).toBe("succeeded");
  });

  it("does not retry a refusal", async () => {
    const transport = vi.fn(async () => reply({ stop_reason: "refusal", content: [] }));
    const { step } = fakeStep(clock);
    await runAiJob(ctx(transport), step, "job-1", nonRetryable);
    expect(transport).toHaveBeenCalledOnce();
    expect((await job()).status).toBe("failed");
  });

  it("over the cap: waits (waiting_budget) until the reset instead of calling the API", async () => {
    await db.insert(schema.aiUsage).values({
      model: "claude-opus-5-5",
      inputTokens: 1,
      outputTokens: 1,
      costMicroUsd: 2_000_000,
      createdAt: new Date("2026-12-14T09:00:00Z"),
    });
    const statusDuringSleep: string[] = [];
    const transport = vi.fn(async () => reply());
    const { step, sleeps } = fakeStep(clock);
    const sleepUntil = step.sleepUntil;
    step.sleepUntil = async (name, until) => {
      statusDuringSleep.push((await job()).status);
      expect(transport).not.toHaveBeenCalled();
      await sleepUntil(name, until);
    };

    await runAiJob(ctx(transport, 2), step, "job-1", nonRetryable);

    expect(statusDuringSleep).toEqual(["waiting_budget"]);
    expect(sleeps).toEqual([new Date("2026-12-14T17:00:00Z")]); // 00:00 next day in Vietnam
    expect(transport).toHaveBeenCalledOnce(); // after the reset
    expect((await job()).status).toBe("succeeded");
  });

  it("fails an unknown job type without calling the API", async () => {
    await db.update(schema.aiJobs).set({ type: "lesson_plan" });
    const transport = vi.fn(async () => reply());
    const { step } = fakeStep(clock);
    await runAiJob(ctx(transport), step, "job-1", nonRetryable);
    expect(transport).not.toHaveBeenCalled();
    expect(await job()).toMatchObject({ status: "failed" });
  });
});

describe("consumeAiJobs", () => {
  function message(body: unknown, attempts = 1) {
    return { id: "m", body, attempts, ack: vi.fn(), retry: vi.fn() };
  }
  const batchOf = (...messages: ReturnType<typeof message>[]) =>
    ({ messages }) as unknown as MessageBatch<unknown>;

  it("starts one workflow per job, with the job id as instance id", async () => {
    const create = vi.fn(async () => ({}));
    const m = message({ jobId: "job-1" });
    await consumeAiJobs(batchOf(m), { create });
    expect(create).toHaveBeenCalledWith({ id: "job-1", params: { jobId: "job-1" } });
    expect(m.ack).toHaveBeenCalled();
  });

  it("acks a duplicate delivery and retries other failures with backoff", async () => {
    const dup = message({ jobId: "a" });
    const flaky = message({ jobId: "b" }, 2);
    const create = vi.fn(async ({ id }: { id: string }) => {
      throw new Error(id === "a" ? "instance.already_exists" : "429 rate limited");
    });
    await consumeAiJobs(batchOf(dup, flaky), { create });
    expect(dup.ack).toHaveBeenCalled();
    expect(flaky.retry).toHaveBeenCalledWith({ delaySeconds: 60 });
  });
});
