import { schema } from "@cts/db";
import { isVisibleToStudents } from "@cts/shared";
import { eq } from "drizzle-orm";
import { Hono } from "hono";
import type { AppEnv, Deps, SessionUser } from "../env";
import { HttpError } from "../http";
import { requireRole } from "../middleware";

const { contentItems, studentProfiles } = schema;

type ContentItem = typeof contentItems.$inferSelect;

/**
 * Who may read a content item:
 * - admin: everything
 * - teacher: only items they own
 * - student: only `approved` items owned by their own teacher
 */
export async function canReadContent(
  deps: Deps,
  user: SessionUser,
  item: ContentItem,
): Promise<boolean> {
  if (user.role === "admin") return true;
  if (user.role === "teacher") return item.ownerId === user.id;
  if (user.role === "student") {
    if (!isVisibleToStudents(item.status)) return false;
    const [profile] = await deps.db
      .select({ teacherId: studentProfiles.teacherId })
      .from(studentProfiles)
      .where(eq(studentProfiles.userId, user.id))
      .limit(1);
    return profile?.teacherId === item.ownerId;
  }
  return false;
}

export const contentRoutes = new Hono<AppEnv>().get(
  "/content/:id",
  requireRole("admin", "teacher", "student"),
  async (c) => {
    const deps = c.var.deps;
    const [item] = await deps.db
      .select()
      .from(contentItems)
      .where(eq(contentItems.id, c.req.param("id")))
      .limit(1);
    if (!item || !(await canReadContent(deps, c.var.user, item))) {
      throw new HttpError(404, "not_found");
    }
    return c.json(item);
  },
);
