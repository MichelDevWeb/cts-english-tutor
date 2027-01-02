import { roleSchema } from "@cts/shared";
import { Hono } from "hono";
import { cors } from "hono/cors";
import type { AppEnv, Bindings, Deps } from "./env";
import { HttpError } from "./http";
import { requireUser } from "./middleware";
import { accountRoutes } from "./routes/accounts";
import { adminRoutes } from "./routes/admin";
import { contentRoutes } from "./routes/content";
import { curriculumRoutes } from "./routes/curriculum";
import { documentRoutes, uploadRoutes } from "./routes/documents";
import { jobRoutes } from "./routes/jobs";
import { attemptRoutes } from "./routes/attempts";
import { resultRoutes, myReviewRoutes } from "./routes/results";
import { scheduleRoutes } from "./routes/schedule";
import { myAssignmentRoutes, questionBankRoutes } from "./routes/question-bank";

/**
 * The HTTP app. Dependencies come from a factory so tests can pass an in-memory database
 * and call app.request() without Workers; worker.ts builds them from the D1 binding.
 *
 * Every route except /api/health, /api/meta/*, /api/auth/* and /api/invites/redeem goes through
 * requireUser or requireRole. PUT /api/uploads/:token is authorized by its signed token instead.
 */
export function trustedOrigins(env: Partial<Bindings> | undefined): string[] {
  return (env?.TRUSTED_ORIGINS ?? "")
    .split(",")
    .map((o) => o.trim())
    .filter(Boolean);
}

export function createApp(getDeps: (env: Bindings) => Deps) {
  // Everything lives under /api so the web app can proxy one path (same-origin cookies).
  const app = new Hono<AppEnv>().basePath("/api");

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

  // Browsers on other origins (Expo web in development) need CORS with credentials.
  // Only trusted origins get it; the web app itself is same-origin through its /api proxy.
  app.use(
    cors({
      origin: (origin, c) => (trustedOrigins(c.env).includes(origin) ? origin : null),
      credentials: true,
      allowHeaders: ["content-type", "authorization"],
      allowMethods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    }),
  );

  app.get("/health", (c) => c.json({ status: "ok", service: "api" }));
  app.get("/meta/roles", (c) => c.json({ roles: roleSchema.options }));

  // Better Auth: sign-in (email or username), sign-out, session.
  app.on(["GET", "POST"], "/auth/*", (c) => c.var.deps.auth.handler(c.req.raw));

  app.get("/me", requireUser, (c) => c.json(c.var.user));

  app.route("/", accountRoutes);
  app.route("/", adminRoutes);
  app.route("/", contentRoutes);
  app.route("/", jobRoutes);
  app.route("/", curriculumRoutes);
  app.route("/", documentRoutes);
  app.route("/", uploadRoutes);
  app.route("/", questionBankRoutes);
  app.route("/", myAssignmentRoutes);
  app.route("/", attemptRoutes);
  app.route("/", resultRoutes);
  app.route("/", myReviewRoutes);
  app.route("/", scheduleRoutes);

  return app;
}
