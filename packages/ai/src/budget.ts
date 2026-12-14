import { schema, type Db } from "@cts/db";
import { gte, sum } from "drizzle-orm";

/** The daily cap resets at midnight in Vietnam (UTC+7), where teachers work. */
export const BUDGET_TZ_OFFSET_MS = 7 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

/** Start of the current budget day (00:00 Asia/Ho_Chi_Minh) as a UTC Date. */
export function budgetDayStart(now: Date): Date {
  const local = now.getTime() + BUDGET_TZ_OFFSET_MS;
  return new Date(local - (local % DAY_MS) - BUDGET_TZ_OFFSET_MS);
}

export function nextBudgetDayStart(now: Date): Date {
  return new Date(budgetDayStart(now).getTime() + DAY_MS);
}

export class BudgetExceededError extends Error {
  override readonly name = "BudgetExceededError";
  constructor(
    readonly spentMicroUsd: number,
    readonly capMicroUsd: number,
    /** When the cap resets: the job waits until then instead of calling the API. */
    readonly resetsAt: Date,
  ) {
    super(
      `Daily AI budget reached: spent $${(spentMicroUsd / 1e6).toFixed(4)} of $${(capMicroUsd / 1e6).toFixed(2)}; resets at ${resetsAt.toISOString()}`,
    );
  }
}

/** Sum of ai_usage cost since the start of the budget day, in micro-USD. */
export async function spentTodayMicroUsd(db: Db, now: Date): Promise<number> {
  const [row] = await db
    .select({ total: sum(schema.aiUsage.costMicroUsd) })
    .from(schema.aiUsage)
    .where(gte(schema.aiUsage.createdAt, budgetDayStart(now)));
  return Number(row?.total ?? 0);
}

/** Throws BudgetExceededError when today's spend has reached the cap. */
export async function assertBudget(db: Db, dailyCapUsd: number, now: Date): Promise<void> {
  const cap = Math.round(dailyCapUsd * 1_000_000);
  const spent = await spentTodayMicroUsd(db, now);
  if (spent >= cap) throw new BudgetExceededError(spent, cap, nextBudgetDayStart(now));
}
