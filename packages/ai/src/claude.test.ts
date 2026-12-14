import type { BetaMessage } from "@anthropic-ai/sdk/resources/beta/messages/messages";
import { schema, type Db } from "@cts/db";
import { createTestDb } from "@cts/db/testing";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { BudgetExceededError, budgetDayStart, nextBudgetDayStart } from "./budget";
import { ClaudeOutputError, ClaudeRefusalError, type ClaudeRequest } from "./claude";
import { runSampleJob } from "./pipelines/sample";

const NOW = new Date("2026-12-14T10:00:00Z"); // 17:00 in Vietnam

function reply(overrides: Partial<BetaMessage> = {}): BetaMessage {
  return {
    id: "msg_test",
    type: "message",
    role: "assistant",
    model: "claude-opus-5-5",
    content: [
      {
        type: "text",
        text: JSON.stringify({ example: "She has lived here for 3 years.", explanationVi: "..." }),
        citations: null,
      },
    ],
    stop_reason: "end_turn",
    stop_sequence: null,
    stop_details: null,
    container: null,
    context_management: null,
    usage: {
      input_tokens: 1_200,
      output_tokens: 300,
      cache_read_input_tokens: 0,
      cache_creation_input_tokens: 0,
    },
    ...overrides,
  } as BetaMessage;
}

describe("callClaude (sample job)", () => {
  let db: Db;
  let ownerId: string;

  beforeEach(async () => {
    db = (await createTestDb()).db as unknown as Db;
    const [user] = await db
      .insert(schema.users)
      .values({ role: "teacher", name: "T", email: "t@example.com" })
      .returning();
    ownerId = user!.id;
    await db.insert(schema.aiJobs).values({ id: "job-1", ownerId, type: "sample", input: {} });
  });

  const job = () => ({
    id: "job-1",
    ownerId,
    input: { grammarPoint: "present perfect", grade: 8 },
  });

  it("sends an explicit effort, a JSON schema and fallbacks; logs tokens and cost", async () => {
    const transport = vi.fn(async (_req: ClaudeRequest) => reply());
    const result = await runSampleJob({ db, transport, dailyCapUsd: 1, now: () => NOW }, job());

    expect(result.data.example).toContain("lived");
    const req = transport.mock.calls[0]![0];
    expect(req.model).toBe("claude-opus-5-5");
    expect(req.output_config?.effort).toBe("medium");
    expect(req.output_config?.format?.type).toBe("json_schema");
    expect(req.fallbacks).toBe("default");
    expect(req.betas).toContain("server-side-fallback-2026-07-01");
    expect(req).not.toHaveProperty("thinking");

    const rows = await db.select().from(schema.aiUsage);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      jobId: "job-1",
      userId: ownerId,
      model: "claude-opus-5-5",
      inputTokens: 1_200,
      outputTokens: 300,
      // 1200 * $4 + 300 * $20 per 1M tokens = $0.0108
      costMicroUsd: 10_800,
    });
    expect(result.costMicroUsd).toBe(10_800);
  });

  it("prices a fallback reply by the model that answered", async () => {
    const transport = vi.fn(async () => reply({ model: "claude-opus-4-8" }));
    const result = await runSampleJob({ db, transport, dailyCapUsd: 1, now: () => NOW }, job());
    expect(result.model).toBe("claude-opus-4-8");
    expect(result.costMicroUsd).toBe(1_200 * 5 + 300 * 25);
  });

  it("does not call the API once today's spend reaches the cap", async () => {
    await db.insert(schema.aiUsage).values({
      model: "claude-opus-5-5",
      inputTokens: 1,
      outputTokens: 1,
      costMicroUsd: 500_000,
      createdAt: new Date("2026-12-14T02:00:00Z"), // 09:00 Vietnam, same budget day
    });
    const transport = vi.fn(async () => reply());
    const call = runSampleJob({ db, transport, dailyCapUsd: 0.5, now: () => NOW }, job());

    await expect(call).rejects.toBeInstanceOf(BudgetExceededError);
    await expect(call).rejects.toMatchObject({ resetsAt: new Date("2026-12-14T17:00:00Z") });
    expect(transport).not.toHaveBeenCalled();
  });

  it("ignores spend from the previous budget day", async () => {
    await db.insert(schema.aiUsage).values({
      model: "claude-opus-5-5",
      inputTokens: 1,
      outputTokens: 1,
      costMicroUsd: 900_000,
      createdAt: new Date("2026-12-13T16:59:00Z"), // 23:59 Vietnam, the day before
    });
    const transport = vi.fn(async () => reply());
    await runSampleJob({ db, transport, dailyCapUsd: 0.5, now: () => NOW }, job());
    expect(transport).toHaveBeenCalledOnce();
  });

  it("records usage, then raises on a refusal", async () => {
    const transport = vi.fn(async () =>
      reply({
        stop_reason: "refusal",
        stop_details: {
          type: "refusal",
          category: "cyber",
          explanation: null,
          fallback_credit_token: null,
          fallback_has_prefill_claim: null,
          recommended_model: null,
        },
        content: [],
      } as unknown as Partial<BetaMessage>),
    );
    const call = runSampleJob({ db, transport, dailyCapUsd: 1, now: () => NOW }, job());
    await expect(call).rejects.toBeInstanceOf(ClaudeRefusalError);
    expect(await db.select().from(schema.aiUsage)).toHaveLength(1);
  });

  it("raises on a truncated or invalid reply", async () => {
    const cut = vi.fn(async () => reply({ stop_reason: "max_tokens" }));
    await expect(
      runSampleJob({ db, transport: cut, dailyCapUsd: 1, now: () => NOW }, job()),
    ).rejects.toBeInstanceOf(ClaudeOutputError);

    const bad = vi.fn(async () =>
      reply({ content: [{ type: "text", text: '{"example": 1}', citations: null }] }),
    );
    await expect(
      runSampleJob({ db, transport: bad, dailyCapUsd: 1, now: () => NOW }, job()),
    ).rejects.toBeInstanceOf(ClaudeOutputError);
  });
});

describe("budget day", () => {
  it("starts at midnight Vietnam time", () => {
    expect(budgetDayStart(NOW).toISOString()).toBe("2026-12-13T17:00:00.000Z");
    expect(nextBudgetDayStart(NOW).toISOString()).toBe("2026-12-14T17:00:00.000Z");
    // 23:30 UTC is 06:30 next day in Vietnam
    expect(budgetDayStart(new Date("2026-12-14T23:30:00Z")).toISOString()).toBe(
      "2026-12-14T17:00:00.000Z",
    );
  });
});
