/** Test accounts shared by phone-test (local) and deploy-cloud (Cloudflare). */
import { spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import type { CreatedStudent, QuestionSetView, QuestionView } from "@cts/shared";

/** apps/api */
export const DIR = join(dirname(fileURLToPath(import.meta.url)), "..");

export interface Account {
  admin: string;
  teacher: string;
  /** Password of the admin and the teacher. */
  staffPassword: string;
  student: string;
  /** Shorter: it is typed on a phone. */
  studentPassword: string;
}

/** New names every time, so a run that failed halfway can simply be repeated. */
export function newAccount(): Account {
  const id = randomBytes(2).toString("hex");
  return {
    admin: `admin.${id}@cts.test`,
    teacher: `giaovien.${id}@cts.test`,
    staffPassword: randomBytes(12).toString("hex"),
    student: `hocsinh.${id}`,
    studentPassword: randomBytes(5).toString("hex"),
  };
}

export const readJson = <T>(file: string): T | null =>
  existsSync(file) ? (JSON.parse(readFileSync(file, "utf8")) as T) : null;
export const writeJson = (file: string, value: unknown) =>
  writeFileSync(file, JSON.stringify(value, null, 2), { mode: 0o600 });

export const pnpmStatus = (
  args: string[],
  env: Record<string, string> = {},
  stdio: "inherit" | "ignore" = "inherit",
) => spawnSync("pnpm", args, { cwd: DIR, stdio, env: { ...process.env, ...env } }).status;

/** `CI`: wrangler does its work without asking for a confirmation. */
export function pnpm(args: string[], env: Record<string, string> = {}) {
  if (pnpmStatus(args, { CI: "1", ...env }) !== 0)
    throw new Error(`Lệnh lỗi: pnpm ${args.join(" ")}`);
}

export async function waitForApi(origin: string, seconds: number) {
  for (let i = 0; !(await healthy(origin)); i++) {
    if (i >= seconds) throw new Error(`API không trả lời ở ${origin}, xem lỗi ở trên.`);
    await new Promise((r) => setTimeout(r, 1000));
  }
}

export const healthy = (origin: string) =>
  fetch(`${origin}/api/health`).then(
    (r) => r.ok,
    () => false,
  );

async function signIn(origin: string, email: string, password: string) {
  const attempt = () =>
    fetch(`${origin}/api/auth/sign-in/email`, {
      method: "POST",
      headers: { "content-type": "application/json", origin },
      body: JSON.stringify({ email, password }),
    });
  let res = await attempt();
  // Right after a deploy some requests still reach the previous version, which has another
  // public address and refuses this origin.
  for (let i = 0; res.status === 403 && i < 20; i++) {
    await new Promise((r) => setTimeout(r, 3000));
    res = await attempt();
  }
  if (!res.ok) throw new Error(`Không đăng nhập được ${email}: ${res.status}`);
  const cookie = res.headers
    .getSetCookie()
    .map((c) => c.split(";")[0])
    .join("; ");
  return async <T>(method: string, path: string, body?: unknown): Promise<T> => {
    const r = await fetch(`${origin}/api${path}`, {
      method,
      headers: { "content-type": "application/json", origin, cookie },
      body: body ? JSON.stringify(body) : undefined,
    });
    if (!r.ok) throw new Error(`${method} ${path}: ${r.status} ${await r.text()}`);
    return (await r.json()) as T;
  };
}

/**
 * The admin, a teacher, a student and one set of the sample questions given to the student.
 * The API at `origin` must already run; `flags` is ["--remote"] for the real D1.
 */
export async function createAccounts(origin: string, a: Account, flags: string[] = []) {
  pnpm(["create-admin", "--", "--email", a.admin, "--name", "Admin thử", ...flags], {
    ADMIN_PASSWORD: a.staffPassword,
  });
  const admin = await signIn(origin, a.admin, a.staffPassword);
  await admin("POST", "/admin/teachers", {
    name: "Giáo viên thử",
    email: a.teacher,
    password: a.staffPassword,
  });
  pnpm(["seed-sample-questions", "--", "--email", a.teacher, ...flags]);
  const teacher = await signIn(origin, a.teacher, a.staffPassword);
  const student = await teacher<CreatedStudent>("POST", "/teacher/students", {
    name: "Học sinh thử",
    username: a.student,
    password: a.studentPassword,
    gradeLevel: 6,
  });
  const { questions } = await teacher<{ questions: QuestionView[] }>("GET", "/questions");
  const { set } = await teacher<{ set: QuestionSetView }>("POST", "/question-sets", {
    title: "Bài thử trên điện thoại",
    questionIds: questions.map((q) => q.id),
  });
  await teacher("POST", `/question-sets/${set.id}/assignments`, {
    studentIds: [student.id],
    dueAt: null,
  });
}
