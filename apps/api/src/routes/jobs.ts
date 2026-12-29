import { schema } from "@cts/db";
import { createSampleJobSchema, type AiJobView } from "@cts/shared";
import { and, desc, eq } from "drizzle-orm";
import { Hono } from "hono";
import type { AppEnv } from "../env";
import { HttpError, readJson } from "../http";
import { requireRole } from "../middleware";

const { aiJobs } = schema;

export function jobView(row: typeof aiJobs.$inferSelect): AiJobView {
  return {
    id: row.id,
    type: row.type,
    status: row.status,
    progress: row.progress,
    attempts: row.attempts,
    error: row.error,
    output: row.output ?? null,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

/**
 * AI jobs: the API only records the job and puts it on the queue; apps/worker runs it.
 * Teachers see their own jobs, admins see all; another user's job is a 404.
 */
export const jobRoutes = new Hono<AppEnv>()
  .use("/jobs/*", requireRole("teacher", "admin"))
  .use("/jobs", requireRole("teacher", "admin"))

  .post("/jobs/sample", async (c) => {
    const input = await readJson(c, createSampleJobSchema);
    const { db, enqueue } = c.var.deps;
    const [row] = await db
      .insert(aiJobs)
      .values({ ownerId: c.var.user.id, type: "sample", input })
      .returning();
    try {
      await enqueue({ jobId: row!.id });
    } catch (err) {
      console.error(err);
      await db
        .update(aiJobs)
        .set({ status: "failed", error: "could not enqueue" })
        .where(eq(aiJobs.id, row!.id));
      return c.json({ error: "queue_unavailable" }, 503);
    }
    return c.json({ job: jobView(row!) }, 202);
  })

  .get("/jobs", async (c) => {
    const user = c.var.user;
    const rows = await c.var.deps.db
      .select()
      .from(aiJobs)
      .where(user.role === "admin" ? undefined : eq(aiJobs.ownerId, user.id))
      .orderBy(desc(aiJobs.createdAt))
      .limit(50);
    return c.json({ jobs: rows.map(jobView) });
  })

  .get("/jobs/:id", async (c) => {
    const user = c.var.user;
    const id = c.req.param("id");
    const [row] = await c.var.deps.db
      .select()
      .from(aiJobs)
      .where(
        user.role === "admin"
          ? eq(aiJobs.id, id)
          : and(eq(aiJobs.id, id), eq(aiJobs.ownerId, user.id)),
      )
      .limit(1);
    if (!row) throw new HttpError(404, "not_found");
    return c.json({ job: jobView(row) });
  });
