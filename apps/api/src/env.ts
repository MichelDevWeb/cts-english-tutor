import type { Db } from "@cts/db";
import type { AiJobMessage, Role, TeacherApprovalStatus } from "@cts/shared";
import type { Auth } from "./auth/auth";
import type { FileStore } from "./lib/storage";

/** Worker bindings and secrets (wrangler.jsonc vars, `wrangler secret put`, .dev.vars locally). */
export interface Bindings {
  DB: D1Database;
  BETTER_AUTH_SECRET: string;
  BETTER_AUTH_URL: string;
  /** Comma-separated origins allowed to call auth endpoints (web app, Expo dev server). */
  TRUSTED_ORIGINS?: string;
  /** Producer for the cts-ai-jobs queue; apps/worker consumes it. */
  AI_QUEUE: Queue<AiJobMessage>;
  /** R2 bucket for uploaded documents (cts-english-tutor-files). */
  FILES: R2Bucket;
  /**
   * Origin that upload URLs point at, e.g. https://api.example.com. Empty: relative URLs,
   * so uploads go through the web app's /api proxy (fine locally, one extra hop in production).
   */
  UPLOAD_BASE_URL?: string;
  /** Optional display cap for AI spend on /api/admin/overview (USD). */
  AI_DAILY_CAP_USD?: string;
}

export interface Deps {
  db: Db;
  auth: Auth;
  /** Puts an AI job on the queue (a fake in tests). */
  enqueue: (message: AiJobMessage) => Promise<void>;
  /** Uploaded document files (R2; in memory in tests). */
  files: FileStore;
  /** HMAC key for upload URLs. */
  uploadSecret: string;
  /** See Bindings.UPLOAD_BASE_URL. */
  uploadBaseUrl: string;
}

export interface SessionUser {
  id: string;
  role: Role;
  name: string;
  username: string | null;
  email: string | null;
  image?: string | null;
  teacherStatus?: TeacherApprovalStatus | null;
}

export interface AppEnv {
  Bindings: Bindings;
  Variables: { deps: Deps; user: SessionUser };
}
