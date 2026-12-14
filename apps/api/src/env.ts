import type { Db } from "@cts/db";
import type { Role } from "@cts/shared";
import type { Auth } from "./auth/auth";

/** Worker bindings and secrets (wrangler.jsonc vars, `wrangler secret put`, .dev.vars locally). */
export interface Bindings {
  DB: D1Database;
  BETTER_AUTH_SECRET: string;
  BETTER_AUTH_URL: string;
  /** Comma-separated origins allowed to call auth endpoints (web app, Expo dev server). */
  TRUSTED_ORIGINS?: string;
}

export interface Deps {
  db: Db;
  auth: Auth;
}

export interface SessionUser {
  id: string;
  role: Role;
  name: string;
  username: string | null;
  email: string | null;
}

export interface AppEnv {
  Bindings: Bindings;
  Variables: { deps: Deps; user: SessionUser };
}
