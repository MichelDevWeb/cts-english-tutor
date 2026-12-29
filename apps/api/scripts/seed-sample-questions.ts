/**
 * Put the 11 sample questions (one per type, @cts/shared/fixtures) into a teacher's question bank,
 * already approved, so sets and assignments can be tried before generation exists (T1.9).
 *
 *   pnpm --filter @cts/api seed-sample-questions -- --email teacher@example.com [--remote]
 *
 * Questions are tagged Global Success grade 6, Unit 1. Running it twice adds them twice.
 */
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { answerKey, questionSchema, questionSummary } from "@cts/shared";
import { questions } from "@cts/shared/fixtures";

const DB_NAME = "cts-english-tutor-db";
const UNIT_ID = "unit:global_success:6:1:1";

const argv = process.argv.slice(2);
const { values } = parseArgs({
  args: argv[0] === "--" ? argv.slice(1) : argv,
  options: { email: { type: "string" }, remote: { type: "boolean", default: false } },
});
const email = values.email?.toLowerCase() ?? "";
if (!email) {
  console.error("--email <teacher email> is required");
  process.exit(1);
}

const q = (s: string) => `'${s.replaceAll("'", "''")}'`;
const owner = `(SELECT id FROM users WHERE email = ${q(email)} AND role IN ('teacher','admin'))`;
const now = Date.now();
const sql = questions
  .map((raw) => {
    const question = questionSchema.parse(raw);
    return `INSERT INTO questions (id, created_at, updated_at, owner_id, type, stem, answer, explanation_vi, skill, unit_id, difficulty, status, body) SELECT ${q(crypto.randomUUID())}, ${now}, ${now}, ${owner}, ${q(question.type)}, ${q(questionSummary(question))}, ${q(JSON.stringify(answerKey(question)))}, ${q(question.explanationVi)}, ${q(question.skill)}, (SELECT id FROM units WHERE id = ${q(UNIT_ID)}), ${q(question.difficulty)}, 'approved', ${q(JSON.stringify(question))} WHERE ${owner} IS NOT NULL;`;
  })
  .join("\n");

const dir = mkdtempSync(join(tmpdir(), "cts-questions-"));
const file = join(dir, "questions.sql");
writeFileSync(file, sql);
try {
  execFileSync(
    "npx",
    ["wrangler", "d1", "execute", DB_NAME, values.remote ? "--remote" : "--local", "--file", file],
    { stdio: "inherit" },
  );
} finally {
  rmSync(dir, { recursive: true, force: true });
}
console.log(
  `Up to ${questions.length} sample questions added for ${email} (no rows if that teacher does not exist).`,
);
