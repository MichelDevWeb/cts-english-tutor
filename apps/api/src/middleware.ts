import { schema } from "@cts/db";
import { roleSchema, type Role, type TeacherApprovalStatus } from "@cts/shared";
import { eq } from "drizzle-orm";
import { createMiddleware } from "hono/factory";
import type { AppEnv } from "./env";
import { HttpError } from "./http";

const { teacherProfiles, users } = schema;

/** Loads the Better Auth session (cookie or bearer) and rejects anonymous requests. */
export const requireUser = createMiddleware<AppEnv>(async (c, next) => {
  const session = await c.var.deps.auth.api.getSession({ headers: c.req.raw.headers });
  if (!session) throw new HttpError(401, "unauthenticated");
  const u = session.user as typeof session.user & {
    role?: unknown;
    username?: string | null;
    image?: string | null;
  };
  const role = roleSchema.safeParse(u.role);
  if (!role.success) throw new HttpError(403, "forbidden");

  let teacherStatus: TeacherApprovalStatus | null = null;
  let image: string | null = u.image ?? null;
  if (role.data === "teacher") {
    const [tp, userRow] = await Promise.all([
      c.var.deps.db
        .select({ status: teacherProfiles.status })
        .from(teacherProfiles)
        .where(eq(teacherProfiles.userId, u.id))
        .limit(1),
      c.var.deps.db
        .select({ image: users.image })
        .from(users)
        .where(eq(users.id, u.id))
        .limit(1),
    ]);
    // Legacy teachers created before teacher_profiles existed count as approved.
    teacherStatus = tp[0]?.status ?? "approved";
    image = userRow[0]?.image ?? image;
  }

  c.set("user", {
    id: u.id,
    role: role.data,
    name: u.name,
    username: u.username ?? null,
    email: u.email ?? null,
    image,
    teacherStatus,
  });
  await next();
});

/** Session required, and the user's role must be one of `roles`. Pending/rejected teachers are blocked. */
export function requireRole(...roles: Role[]) {
  return createMiddleware<AppEnv>(async (c, next) => {
    await requireUser(c, async () => {
      if (!roles.includes(c.var.user.role)) throw new HttpError(403, "forbidden");
      if (c.var.user.role === "teacher" && c.var.user.teacherStatus !== "approved") {
        throw new HttpError(403, "teacher_pending_approval");
      }
      await next();
    });
  });
}

/** Allows teachers regardless of approval status (and admins) to view/edit their own profile. */
export const requireAnyTeacher = createMiddleware<AppEnv>(async (c, next) => {
  await requireUser(c, async () => {
    if (c.var.user.role !== "teacher" && c.var.user.role !== "admin") {
      throw new HttpError(403, "forbidden");
    }
    await next();
  });
});
