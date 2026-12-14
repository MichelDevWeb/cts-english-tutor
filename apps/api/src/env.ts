import type { Db } from "@cts/db";
import type { AiJobMessage, Role } from "@cts/shared";
import type { Auth } from "./auth/auth";

/** Worker bindings and secrets (wrangler.jsonc vars, `wrangler secret put`, .dev.vars locally). */
export interface Bindings {
  DB: D1Database;
  BETTER_AUTH_SECRET: string;
  BETTER_AUTH_URL: string;
  /** Comma-separated origins allowed to call auth endpoints (web app, Expo dev server). */
  TRUSTED_ORIGINS?: string;
  /** Producer for the cts-ai-jobs queue; apps/worker consumes it. */
  AI_QUEUE: Queue<AiJobMessage>;
}

export interface Deps {
  db: Db;
  auth: Auth;
  /** Puts an AI job on the queue (a fake in tests). */
  enqueue: (message: AiJobMessage) => Promise<void>;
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
