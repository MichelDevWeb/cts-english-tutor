/**
 * Create the first admin account (public sign-up is disabled).
 *
 *   pnpm --filter @cts/api create-admin -- --email you@example.com --name "Tên" [--remote]
 *
 * The password is read from ADMIN_PASSWORD or asked for on the terminal; it is hashed here
 * and only the hash reaches the database.
 */
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createInterface } from "node:readline/promises";
import { parseArgs } from "node:util";
import { createTeacherSchema } from "@cts/shared";
import { hashPassword } from "../src/auth/password";

const DB_NAME = "cts-english-tutor-db";

// `pnpm create-admin -- --email ...` forwards the "--" separator: drop it.
const argv = process.argv.slice(2);
const { values } = parseArgs({
  args: argv[0] === "--" ? argv.slice(1) : argv,
  options: {
    email: { type: "string" },
    name: { type: "string" },
    remote: { type: "boolean", default: false },
  },
});

async function readPassword(): Promise<string> {
  if (process.env.ADMIN_PASSWORD) return process.env.ADMIN_PASSWORD;
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  const pw = await rl.question("Mật khẩu admin (tối thiểu 8 ký tự): ");
  rl.close();
  return pw;
}

const q = (s: string) => `'${s.replaceAll("'", "''")}'`;

async function main() {
  const input = createTeacherSchema.parse({
    email: values.email,
    name: values.name ?? values.email,
    password: await readPassword(),
  });
  const now = Date.now();
  const userId = crypto.randomUUID();
  const hash = await hashPassword(input.password);
  const sql = [
    `INSERT INTO users (id, created_at, updated_at, role, name, email, email_verified) VALUES (${q(userId)}, ${now}, ${now}, 'admin', ${q(input.name)}, ${q(input.email)}, 0);`,
    `INSERT INTO accounts (id, created_at, updated_at, user_id, account_id, provider_id, password) VALUES (${q(crypto.randomUUID())}, ${now}, ${now}, ${q(userId)}, ${q(userId)}, 'credential', ${q(hash)});`,
  ].join("\n");

  const dir = mkdtempSync(join(tmpdir(), "cts-admin-"));
  const file = join(dir, "admin.sql");
  writeFileSync(file, sql);
  try {
    execFileSync(
      "npx",
      [
        "wrangler",
        "d1",
        "execute",
        DB_NAME,
        values.remote ? "--remote" : "--local",
        "--file",
        file,
      ],
      { stdio: "inherit" },
    );
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
  console.log(`Admin ${input.email} created (${values.remote ? "remote" : "local"} D1).`);
}

main().catch((err: unknown) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
