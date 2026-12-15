import type { Db } from "@cts/db";
import { schema } from "@cts/db";
import { createTestDb } from "@cts/db/testing";
import type { AiJobMessage, Role } from "@cts/shared";
import { createApp } from "../app";
import { createUserWithPassword } from "../auth/accounts";
import { createAuth } from "../auth/auth";
import { memoryFileStore } from "../lib/storage";

export const BASE_URL = "http://localhost:8787";
export const PASSWORD = "correct-horse-1";

/** App over an in-memory SQLite DB with grades seeded, plus helpers to make users and sign in. */
export async function createHarness() {
  const { db } = await createTestDb();
  const typedDb = db as unknown as Db;
  await typedDb.insert(schema.grades).values(
    Array.from({ length: 12 }, (_, i) => ({
      id: `grade:${i + 1}`,
      level: i + 1,
      stage: i < 5 ? ("tieu_hoc" as const) : i < 9 ? ("thcs" as const) : ("thpt" as const),
    })),
  );
  const auth = createAuth(typedDb, {
    secret: "test-secret-test-secret-test-secret-0123",
    baseURL: BASE_URL,
    trustedOrigins: [BASE_URL],
  });
  const queued: AiJobMessage[] = [];
  const files = memoryFileStore();
  const app = createApp(() => ({
    db: typedDb,
    auth,
    enqueue: async (m) => {
      queued.push(m);
    },
    files,
    uploadSecret: "upload-secret-for-tests",
    uploadBaseUrl: "",
  }));

  async function call(
    method: string,
    path: string,
    opts: { cookie?: string; body?: unknown } = {},
  ) {
    const headers: Record<string, string> = { origin: BASE_URL };
    if (opts.cookie) headers.cookie = opts.cookie;
    if (opts.body !== undefined) headers["content-type"] = "application/json";
    return app.request(`${BASE_URL}/api${path}`, {
      method,
      headers,
      body: opts.body === undefined ? undefined : JSON.stringify(opts.body),
    });
  }

  function cookieOf(res: Response): string {
    const set = res.headers.getSetCookie();
    if (!set.length) throw new Error(`no session cookie (status ${res.status})`);
    return set.map((c) => c.split(";")[0]).join("; ");
  }

  async function signInEmail(email: string, password = PASSWORD) {
    const res = await call("POST", "/auth/sign-in/email", { body: { email, password } });
    return cookieOf(res);
  }

  async function signInUsername(username: string, password = PASSWORD) {
    const res = await call("POST", "/auth/sign-in/username", { body: { username, password } });
    return cookieOf(res);
  }

  /** A staff user (admin or teacher) created directly, signed in. */
  async function staff(role: Extract<Role, "admin" | "teacher">, email: string) {
    const user = await createUserWithPassword(auth, {
      name: email,
      email,
      role,
      password: PASSWORD,
    });
    return { id: user.id, cookie: await signInEmail(email) };
  }

  return { db: typedDb, auth, app, queued, files, call, signInEmail, signInUsername, staff };
}
