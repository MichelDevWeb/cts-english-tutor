import { schema } from "@cts/db";
import {
  monthSchema,
  tuitionBalance,
  vietnamToday,
  type AdminOverview,
} from "@cts/shared";
import { eq, gte, inArray, sql, sum } from "drizzle-orm";
import { Hono } from "hono";
import type { AppEnv } from "../env";
import { HttpError } from "../http";
import { requireRole } from "../middleware";
import { computeMonthlyTuition } from "./schedule";

const { aiJobs, aiUsage, teacherProfiles, users } = schema;

const DEFAULT_DAILY_CAP_USD = 5;

function dailyCapUsd(raw: string | undefined): number {
  const n = Number(raw);
  return raw !== undefined && raw !== "" && Number.isFinite(n) && n >= 0
    ? n
    : DEFAULT_DAILY_CAP_USD;
}

export const adminRoutes = new Hono<AppEnv>().get(
  "/admin/overview",
  requireRole("admin"),
  async (c) => {
    const today = vietnamToday();
    const rawMonth = c.req.query("month");
    const month = rawMonth ? monthSchema.safeParse(rawMonth) : { success: true as const, data: today.slice(0, 7) };
    if (!month.success) throw new HttpError(400, "invalid_input");

    const dayStart = new Date(`${today}T00:00:00+07:00`);
    const monthStart = new Date(`${month.data}-01T00:00:00+07:00`);
    const { db } = c.var.deps;

    const [roleRows, pendingTeachers, activeRows, failedRows, todaySpend, monthSpend, tuition] = await Promise.all([
      db
        .select({ role: users.role, count: sql<number>`count(*)` })
        .from(users)
        .where(inArray(users.role, ["teacher", "student"]))
        .groupBy(users.role),
      db
        .select({ id: teacherProfiles.id })
        .from(teacherProfiles)
        .where(eq(teacherProfiles.status, "pending")),
      db
        .select({ id: aiJobs.id })
        .from(aiJobs)
        .where(inArray(aiJobs.status, ["queued", "running"])),
      db.select({ id: aiJobs.id }).from(aiJobs).where(eq(aiJobs.status, "failed")),
      db
        .select({ total: sum(aiUsage.costMicroUsd) })
        .from(aiUsage)
        .where(gte(aiUsage.createdAt, dayStart)),
      db
        .select({ total: sum(aiUsage.costMicroUsd) })
        .from(aiUsage)
        .where(gte(aiUsage.createdAt, monthStart)),
      computeMonthlyTuition(c.var.deps, c.var.user, month.data),
    ]);

    let teacherCount = 0;
    let studentCount = 0;
    for (const r of roleRows) {
      if (r.role === "teacher") teacherCount = Number(r.count ?? 0);
      if (r.role === "student") studentCount = Number(r.count ?? 0);
    }

    let tuitionCollectedVnd = 0;
    let tuitionDueVnd = 0;
    for (const s of tuition.students) {
      if (s.payment) tuitionCollectedVnd += s.payment.amount;
      const { due } = tuitionBalance(s);
      if (due > 0) tuitionDueVnd += due;
    }

    const overview: AdminOverview = {
      teacherCount,
      pendingTeacherCount: pendingTeachers.length,
      studentCount,
      activeJobCount: activeRows.length,
      failedJobCount: failedRows.length,
      aiCostTodayMicroUsd: Number(todaySpend[0]?.total ?? 0),
      aiCostMonthMicroUsd: Number(monthSpend[0]?.total ?? 0),
      aiDailyCapUsd: dailyCapUsd(c.env?.AI_DAILY_CAP_USD),
      month: month.data,
      tuitionCollectedVnd,
      tuitionDueVnd,
    };
    return c.json(overview);
  },
);
