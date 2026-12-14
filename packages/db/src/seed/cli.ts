import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { buildSeedRows, toSql } from "./build";
import { SEED_DIR, loadSeedData } from "./load";

// Writes seed/.generated/seed.sql; apps/api runs it with `wrangler d1 execute --file`.
const rows = buildSeedRows(loadSeedData());
const outDir = join(SEED_DIR, ".generated");
mkdirSync(outDir, { recursive: true });
const out = join(outDir, "seed.sql");
writeFileSync(out, toSql(rows).join("\n") + "\n");
console.log(
  `Seed SQL written to ${out}: ${rows.grades.length} grades, ${rows.textbooks.length} textbooks, ` +
    `${rows.units.length} units, ${rows.lessons.length} lessons, ${rows.grammar_points.length} grammar points`,
);
