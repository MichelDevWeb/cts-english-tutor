import { roleSchema, type Role } from "@cts/shared";
import { createMiddleware } from "hono/factory";
import type { AppEnv } from "./env";
import { HttpError } from "./http";

/** Loads the Better Auth session (cookie or bearer) and rejects anonymous requests. */
export const requireUser = createMiddleware<AppEnv>(async (c, next) => {
  const session = await c.var.deps.auth.api.getSession({ headers: c.req.raw.headers });
  if (!session) throw new HttpError(401, "unauthenticated");
  const u = session.user as typeof session.user & { role?: unknown; username?: string | null };
  const role = roleSchema.safeParse(u.role);
  if (!role.success) throw new HttpError(403, "forbidden");
  c.set("user", {
    id: u.id,
    role: role.data,
    name: u.name,
    username: u.username ?? null,
    email: u.email ?? null,
  });
  await next();
});

/** Session required, and the user's role must be one of `roles`. Admin is never implied. */
export function requireRole(...roles: Role[]) {
  return createMiddleware<AppEnv>(async (c, next) => {
    await requireUser(c, async () => {
      if (!roles.includes(c.var.user.role)) throw new HttpError(403, "forbidden");
      await next();
    });
  });
}
