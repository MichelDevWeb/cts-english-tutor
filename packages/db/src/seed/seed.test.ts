import { cpSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { createTestDb } from "../test/sqlite";
import { buildSeedRows, seedIds, toSql } from "./build";
import { loadSeedData, SEED_DIR } from "./load";

async function count(client: Awaited<ReturnType<typeof createTestDb>>["client"], table: string) {
  const res = await client.execute(`SELECT count(*) AS n FROM "${table}"`);
  return Number(res.rows[0]?.n);
}

async function applySeed(
  client: Awaited<ReturnType<typeof createTestDb>>["client"],
  sql: string[],
) {
  await client.batch(sql, "write");
}

describe("curriculum seed", () => {
  it("covers grades 1-12, each with a textbook that has units and lessons", () => {
    const rows = buildSeedRows(loadSeedData());
    expect(rows.grades).toHaveLength(12);
    for (let level = 1; level <= 12; level++) {
      const books = rows.textbooks.filter((t) => t.grade_id === seedIds.grade(level));
      expect(books.length, `grade ${level} textbook`).toBeGreaterThan(0);
      const units = rows.units.filter((u) => books.some((b) => b.id === u.textbook_id));
      expect(units.length, `grade ${level} units`).toBeGreaterThan(0);
      const lessons = rows.lessons.filter((l) => units.some((u) => u.id === l.unit_id));
      expect(lessons.length, `grade ${level} lessons`).toBeGreaterThan(0);
    }
    expect(rows.grammar_points.length).toBeGreaterThan(40);
  });

  it("loads into the database and is idempotent", async () => {
    const { client } = await createTestDb();
    const rows = buildSeedRows(loadSeedData());
    const sql = toSql(rows);
    await applySeed(client, sql);
    await applySeed(client, sql);
    for (const table of Object.keys(rows) as (keyof typeof rows)[]) {
      expect(await count(client, table), table).toBe(rows[table].length);
    }
  });

  it("uses Global Success lesson names for THCS units", async () => {
    const { client } = await createTestDb();
    await applySeed(client, toSql(buildSeedRows(loadSeedData())));
    const res = await client.execute({
      sql: `SELECT type FROM lessons WHERE unit_id = ? ORDER BY "order"`,
      args: [seedIds.unit("global_success", 6, 1, 1)],
    });
    expect(res.rows.map((r) => r.type)).toEqual([
      "getting_started",
      "closer_look_1",
      "closer_look_2",
      "communication",
      "skills_1",
      "skills_2",
      "looking_back_project",
    ]);
  });

  it("adds a new series from a JSON file alone", async () => {
    const dir = mkdtempSync(join(tmpdir(), "cts-seed-"));
    cpSync(SEED_DIR, dir, { recursive: true, filter: (src) => !src.includes(".generated") });
    writeFileSync(
      join(dir, "series", "test-series.json"),
      JSON.stringify({
        code: "test_series",
        name: "Test Series",
        verified: false,
        lessonTemplates: { thcs: [{ type: "other", title: "Lesson" }] },
        grades: [{ level: 7, textbookTitle: "Test 7", units: [{ number: 1, title: "Hello" }] }],
      }),
    );
    const data = loadSeedData(dir);
    expect(data.series.map((s) => s.code)).toContain("test_series");

    const { client } = await createTestDb();
    await applySeed(client, toSql(buildSeedRows(data)));
    const res = await client.execute({
      sql: "SELECT count(*) AS n FROM lessons WHERE unit_id = ?",
      args: [seedIds.unit("test_series", 7, 1, 1)],
    });
    expect(Number(res.rows[0]?.n)).toBe(1);
  });

  it("rejects an invalid series file", () => {
    const dir = mkdtempSync(join(tmpdir(), "cts-seed-"));
    cpSync(SEED_DIR, dir, { recursive: true, filter: (src) => !src.includes(".generated") });
    writeFileSync(
      join(dir, "series", "bad.json"),
      JSON.stringify({
        code: "Bad Code",
        name: "x",
        verified: false,
        lessonTemplates: {},
        grades: [],
      }),
    );
    expect(() => loadSeedData(dir)).toThrow(/Invalid seed file bad.json/);
  });

  it("escapes quotes in SQL values", () => {
    const sql = toSql({
      grades: [],
      textbook_series: [],
      textbooks: [],
      units: [],
      lessons: [],
      grammar_points: [
        { id: "g", code: "x", name: "Teacher's", name_vi: "a", level_min: 1, level_max: 2 },
      ],
    });
    expect(sql[0]).toContain("'Teacher''s'");
  });
});
