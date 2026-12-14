import { Hono } from "hono";
import { roleSchema } from "@cts/shared";

/**
 * The HTTP app, kept separate from server.ts so tests can call app.request()
 * without opening a port. Auth, OpenAPI and real routes arrive in T0.4 / T0.5.
 */
export const app = new Hono();

app.get("/health", (c) => c.json({ status: "ok", service: "api" }));

app.get("/meta/roles", (c) => c.json({ roles: roleSchema.options }));
