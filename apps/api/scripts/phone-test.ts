/**
 * Everything the test APK needs, in one command: `pnpm phone-test`.
 *
 * Prepares the local database (secret, migrations, curriculum), starts the API for the whole
 * Wi-Fi network, creates a test teacher and student with exercises the first time, then prints
 * what to type on the phone. Only the local database is used. The generated password is kept in
 * apps/api/.phone-test.json (gitignored).
 */
import { spawn, spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { networkInterfaces } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import type { CreatedStudent, QuestionSetView, QuestionView } from "@cts/shared";

const DIR = join(dirname(fileURLToPath(import.meta.url)), "..");
const VARS = join(DIR, ".dev.vars");
const ACCOUNT = join(DIR, ".phone-test.json");
const API = "http://localhost:8787/api";
const ORIGIN = "http://localhost:3000";

interface Account {
  admin: string;
  teacher: string;
  student: string;
  password: string;
}

/** New names every time, so a run that failed halfway can simply be repeated. */
function newAccount(): Account {
  const id = randomBytes(2).toString("hex");
  return {
    admin: `admin.${id}@cts.test`,
    teacher: `giaovien.${id}@cts.test`,
    student: `hocsinh.${id}`,
    password: randomBytes(5).toString("hex"),
  };
}

function run(args: string[], env: Record<string, string> = {}) {
  const { status } = spawnSync("pnpm", args, {
    cwd: DIR,
    stdio: "inherit",
    env: { ...process.env, CI: "1", ...env }, // CI: wrangler applies migrations without asking
  });
  if (status !== 0) throw new Error(`Lệnh lỗi: pnpm ${args.join(" ")}`);
}

const healthy = () =>
  fetch(`${API}/health`).then(
    (r) => r.ok,
    () => false,
  );

async function signIn(kind: "email" | "username", name: string, password: string) {
  const res = await fetch(`${API}/auth/sign-in/${kind}`, {
    method: "POST",
    headers: { "content-type": "application/json", origin: ORIGIN },
    body: JSON.stringify({ [kind]: name, password }),
  });
  if (!res.ok) throw new Error(`Không đăng nhập được ${name}: ${res.status}`);
  const cookie = res.headers
    .getSetCookie()
    .map((c) => c.split(";")[0])
    .join("; ");
  return async <T>(method: string, path: string, body?: unknown): Promise<T> => {
    const r = await fetch(API + path, {
      method,
      headers: { "content-type": "application/json", origin: ORIGIN, cookie },
      body: body ? JSON.stringify(body) : undefined,
    });
    if (!r.ok) throw new Error(`${method} ${path}: ${r.status} ${await r.text()}`);
    return (await r.json()) as T;
  };
}

/** A teacher, a student and one set of the sample questions given to the student. */
async function createAccounts({
  admin: adminEmail,
  teacher: email,
  student: username,
  password,
}: Account) {
  const admin = await signIn("email", adminEmail, password);
  await admin("POST", "/admin/teachers", { name: "Giáo viên thử", email, password });
  run(["seed-sample-questions", "--", "--email", email]);
  const teacher = await signIn("email", email, password);
  const student = await teacher<CreatedStudent>("POST", "/teacher/students", {
    name: "Học sinh thử",
    username,
    password,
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

async function main() {
  if (await healthy()) throw new Error("Cổng 8787 đang được dùng. Tắt `pnpm dev` rồi chạy lại.");
  if (!existsSync(VARS) || !/^BETTER_AUTH_SECRET=.+/m.test(readFileSync(VARS, "utf8"))) {
    const old = existsSync(VARS)
      ? readFileSync(VARS, "utf8").replace(/^BETTER_AUTH_SECRET=.*\n?/m, "")
      : "";
    writeFileSync(VARS, `${old}BETTER_AUTH_SECRET=${randomBytes(32).toString("base64")}\n`);
  }
  run(["db:migrate:local"]);
  run(["db:seed:local"]);

  const first = !existsSync(ACCOUNT);
  const account = first ? newAccount() : (JSON.parse(readFileSync(ACCOUNT, "utf8")) as Account);
  if (first)
    run(["create-admin", "--", "--email", account.admin, "--name", "Admin thử"], {
      ADMIN_PASSWORD: account.password,
    });

  const server = spawn("pnpm", ["dev", "--ip", "0.0.0.0"], { cwd: DIR, stdio: "inherit" });
  server.on("exit", (code) => process.exit(code ?? 0));
  try {
    for (let i = 0; !(await healthy()); i++) {
      if (i > 60) throw new Error("API không khởi động được, xem lỗi ở trên.");
      await new Promise((r) => setTimeout(r, 1000));
    }
    if (first) {
      await createAccounts(account);
      writeFileSync(ACCOUNT, JSON.stringify(account, null, 2));
    }
  } catch (err) {
    server.kill();
    throw err;
  }

  const addresses = Object.values(networkInterfaces())
    .flatMap((list) => list ?? [])
    .filter((a) => a.family === "IPv4" && !a.internal)
    .map((a) => a.address);
  console.log(`
=== Nhập vào app trên điện thoại (cùng Wi-Fi với máy này) ===
Địa chỉ máy chủ: ${addresses.join("  hoặc  ") || "không thấy mạng, kiểm tra Wi-Fi"}
Tên đăng nhập:   ${account.student}
Mật khẩu:        ${account.password}

Web giáo viên (chạy thêm: pnpm --filter @cts/web dev): ${account.teacher}, cùng mật khẩu.
Để nguyên cửa sổ này khi thử. Bấm Ctrl+C để dừng.
`);
}

main().catch((err: unknown) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
