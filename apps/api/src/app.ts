import { roleSchema } from "@cts/shared";
import { Hono } from "hono";
import type { AppEnv, Bindings, Deps } from "./env";
import { HttpError } from "./http";
import { requireUser } from "./middleware";
import { accountRoutes } from "./routes/accounts";
import { contentRoutes } from "./routes/content";

/**
 * The HTTP app. Dependencies come from a factory so tests can pass an in-memory database
 * and call app.request() without Workers; worker.ts builds them from the D1 binding.
 *
 * Every route except /health, /meta/*, /api/auth/* and /invites/redeem goes through
 * requireUser or requireRole.
 */
export function createApp(getDeps: (env: Bindings) => Deps) {
  const app = new Hono<AppEnv>();

  app.onError((err, c) => {
    if (err instanceof HttpError) {
      return c.json({ error: err.code, message: err.message }, err.status);
    }
    console.error(err);
    return c.json({ error: "internal_error" }, 500);
  });

  app.use(async (c, next) => {
    c.set("deps", getDeps(c.env));
    await next();
  });

  app.get("/health", (c) => c.json({ status: "ok", service: "api" }));
  app.get("/meta/roles", (c) => c.json({ roles: roleSchema.options }));

  // Better Auth: sign-in (email or username), sign-out, session.
  app.on(["GET", "POST"], "/api/auth/*", (c) => c.var.deps.auth.handler(c.req.raw));

  app.get("/me", requireUser, (c) => c.json(c.var.user));

  app.route("/", accountRoutes);
  app.route("/", contentRoutes);

  return app;
}
