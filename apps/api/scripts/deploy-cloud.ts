/**
 * Puts the API on Cloudflare in one command: `pnpm deploy:cloud`. Safe to run again: it creates
 * only what is missing, and later runs are how a new version is deployed.
 *
 * Signs in to Cloudflare, creates the R2 bucket and the queue, applies the migrations to the real
 * D1, deploys the API to workers.dev with its own secret, and the first time creates a test
 * teacher and student. The generated passwords are kept in apps/api/.cloud.json (gitignored).
 * apps/worker (AI jobs) is not deployed: it needs a Claude API key.
 *
 * With CLOUD_API_URL set (the "Deploy API" GitHub workflow) it only updates an API that already
 * runs at that address: no sign-in, no new resources, no accounts.
 */
import { spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  createAccounts,
  DIR,
  newAccount,
  pnpm,
  pnpmStatus,
  readJson,
  waitForApi,
  writeJson,
  type Account,
} from "./test-accounts";

const STATE = join(DIR, ".cloud.json");
const BUCKET = "cts-english-tutor-files";
const QUEUE = "cts-ai-jobs";

interface State {
  url?: string;
  account?: Account;
}

const wrangler = (...args: string[]) => pnpm(["exec", "wrangler", ...args]);
const wranglerOk = (...args: string[]) =>
  pnpmStatus(["exec", "wrangler", ...args], { CI: "1" }, "ignore") === 0;

/** The names of the deployed Worker's secrets; empty when it is not deployed yet. */
function secretNames(): string[] {
  const { status, stdout, stderr } = spawnSync(
    "pnpm",
    ["exec", "wrangler", "secret", "list", "--format", "json"],
    { cwd: DIR, encoding: "utf8", env: { ...process.env, CI: "1" } },
  );
  if (status !== 0) {
    if (/Worker "cts-api" not found/.test(stdout + stderr)) return [];
    // Anything else must stop here: guessing "no secret" would replace the existing one.
    throw new Error(`Không đọc được danh sách secret:\n${stdout}${stderr}`);
  }
  return (JSON.parse(stdout) as { name: string }[]).map((s) => s.name);
}

/** Deploys with `url` as the API's public address and returns the address it really got. */
function deploy(url: string): string {
  const dir = mkdtempSync(join(tmpdir(), "cts-deploy-"));
  try {
    const output = join(dir, "output.ndjson");
    const args = [
      "exec",
      "wrangler",
      "deploy",
      "--var",
      `BETTER_AUTH_URL:${url}`,
      // Allow native app (`ctsenglish://`) and Expo Go (`exp://**`) on physical devices.
      "--var",
      "TRUSTED_ORIGINS:ctsenglish://,exp://**",
    ];
    // Set once: a new secret would sign everyone out.
    if (!secretNames().includes("BETTER_AUTH_SECRET")) {
      const secrets = join(dir, "secrets.json");
      const value = randomBytes(32).toString("base64");
      writeFileSync(secrets, JSON.stringify({ BETTER_AUTH_SECRET: value }), { mode: 0o600 });
      args.push("--secrets-file", secrets);
    }
    pnpm(args, { WRANGLER_OUTPUT_FILE_PATH: output });
    const found = /https:\/\/cts-api\.[a-z0-9-]+\.workers\.dev/.exec(readFileSync(output, "utf8"));
    if (!found) throw new Error("Không đọc được địa chỉ workers.dev sau khi deploy.");
    return found[0];
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

/** Updates the API that already runs at `url`. Used without a person at the machine. */
async function update(url: string) {
  // A missing secret means a wrong account or Worker name: never create one here.
  if (!secretNames().includes("BETTER_AUTH_SECRET"))
    throw new Error("Không thấy Worker cts-api đã có secret trong tài khoản Cloudflare này.");
  pnpm(["db:migrate:remote"]);
  const deployed = deploy(url);
  if (deployed !== url) throw new Error(`Đã deploy lên ${deployed}, không phải ${url}.`);
  await waitForApi(url, 60);
  console.log(`API đã cập nhật: ${url}`);
}

async function main() {
  if (process.env.CLOUD_API_URL) return update(process.env.CLOUD_API_URL);

  // Without CI, so that the browser sign-in can open.
  if (!wranglerOk("whoami", "--json") && pnpmStatus(["exec", "wrangler", "login"]) !== 0)
    throw new Error("Chưa đăng nhập được Cloudflare.");

  if (!wranglerOk("r2", "bucket", "info", BUCKET)) wrangler("r2", "bucket", "create", BUCKET);
  if (!wranglerOk("queues", "info", QUEUE)) wrangler("queues", "create", QUEUE);
  pnpm(["db:migrate:remote"]);

  const state = readJson<State>(STATE) ?? {};
  // The address is only known after the first deploy, so that one runs twice.
  const url = deploy(state.url ?? "https://cts-api.invalid");
  if (url !== state.url) {
    deploy(url);
    writeJson(STATE, { ...state, url });
  }
  // A new workers.dev address can take a minute to answer.
  await waitForApi(url, 120);

  let { account } = state;
  if (!account) {
    account = newAccount();
    await createAccounts(url, account, ["--remote"]);
    writeJson(STATE, { url, account });
  }
  console.log(`
=== API đã chạy trên Cloudflare. Nhập vào app trên điện thoại ===
Địa chỉ máy chủ: ${url}
Tên đăng nhập:   ${account.student}
Mật khẩu:        ${account.studentPassword}

Tài khoản giáo viên và admin thử nằm trong apps/api/.cloud.json, đừng gửi file này cho ai.
`);
}

main().catch((err: unknown) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
