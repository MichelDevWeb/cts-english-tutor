import { schema } from "@cts/db";
import { toTenPointScale, type AttemptSummary } from "@cts/shared";
import { asc, eq, sql, type SQL } from "drizzle-orm";
import type { Deps } from "../env";

const { answers, attempts } = schema;

/**
 * Latest attempt per assignment for every attempt matching `where` (a condition on attempts,
 * such as its set or its student), with the number of answers still waiting for a teacher.
 * Filters by a join condition rather than an id list, so it stays under D1's parameter limit.
 */
export async function latestAttempts(deps: Deps, where: SQL): Promise<Map<string, AttemptSummary>> {
  const [rows, pending] = await Promise.all([
    deps.db.select().from(attempts).where(where).orderBy(asc(attempts.startedAt)),
    deps.db
      .select({
        attemptId: answers.attemptId,
        n: sql<number>`sum(case when ${answers.points} is null and ${answers.teacherOverride} is null then 1 else 0 end)`,
      })
      .from(answers)
      .innerJoin(attempts, eq(answers.attemptId, attempts.id))
      .where(where)
      .groupBy(answers.attemptId),
  ]);
  const waiting = new Map(pending.map((p) => [p.attemptId, Number(p.n) || 0]));
  const out = new Map<string, AttemptSummary>();
  // Ordered oldest first, so the latest attempt of each assignment wins.
  for (const a of rows) {
    if (!a.assignmentId) continue;
    const submitted = a.submittedAt !== null;
    out.set(a.assignmentId, {
      id: a.id,
      submittedAt: a.submittedAt?.toISOString() ?? null,
      score: submitted ? a.score : null,
      maxScore: submitted ? a.maxScore : null,
      scoreTen: submitted ? toTenPointScale(a.score ?? 0, a.maxScore ?? 0) : null,
      pending: submitted ? (waiting.get(a.id) ?? 0) : 0,
    });
  }
  return out;
}
