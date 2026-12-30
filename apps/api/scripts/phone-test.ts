/**
 * Everything the test APK needs, in one command: `pnpm phone-test`.
 *
 * Prepares the local database (secret, migrations, curriculum), starts the API for the whole
 * Wi-Fi network, creates a test teacher and student with exercises the first time, then prints
 * what to type on the phone. Only the local database is used. The generated passwords are kept
 * in apps/api/.phone-test.json (gitignored).
 */
import { spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { networkInterfaces } from "node:os";
import { join } from "node:path";
import {
  createAccounts,
  DIR,
  healthy,
  newAccount,
  pnpm,
  readJson,
  waitForApi,
  writeJson,
  type Account,
} from "./test-accounts";

const VARS = join(DIR, ".dev.vars");
const STATE = join(DIR, ".phone-test.json");
const ORIGIN = "http://localhost:8787";

async function main() {
  if (await healthy(ORIGIN))
    throw new Error("Cổng 8787 đang được dùng. Tắt `pnpm dev` rồi chạy lại.");
  const vars = existsSync(VARS) ? readFileSync(VARS, "utf8") : "";
  if (!/^BETTER_AUTH_SECRET=.+/m.test(vars)) {
    const rest = vars.replace(/^BETTER_AUTH_SECRET=.*\n?/m, "");
    writeFileSync(VARS, `${rest}BETTER_AUTH_SECRET=${randomBytes(32).toString("base64")}\n`);
  }
  pnpm(["db:migrate:local"]);
  pnpm(["db:seed:local"]);

  const server = spawn("pnpm", ["dev", "--ip", "0.0.0.0"], { cwd: DIR, stdio: "inherit" });
  server.on("exit", (code) => process.exit(code ?? 0));
  let account = readJson<Account>(STATE);
  try {
    await waitForApi(ORIGIN, 60);
    // Files from before the student had a password of its own are replaced.
    if (!account?.studentPassword) {
      account = newAccount();
      await createAccounts(ORIGIN, account);
      writeJson(STATE, account);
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
Mật khẩu:        ${account.studentPassword}

Web giáo viên (chạy thêm: pnpm --filter @cts/web dev): ${account.teacher}
Mật khẩu giáo viên: ${account.staffPassword}
Để nguyên cửa sổ này khi thử. Bấm Ctrl+C để dừng.
`);
}

main().catch((err: unknown) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
