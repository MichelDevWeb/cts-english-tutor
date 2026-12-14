import { stageOfGrade } from "@cts/shared";
import type { SeedData } from "./types";

/**
 * Seed rows use deterministic ids (e.g. "unit:global_success:6:1:3") so the seed can be
 * re-run safely with INSERT OR IGNORE and other rows can reference them across environments.
 */
export const seedIds = {
  grade: (level: number) => `grade:${level}`,
  series: (code: string) => `series:${code}`,
  textbook: (code: string, level: number, volume: number) => `textbook:${code}:${level}:${volume}`,
  unit: (code: string, level: number, volume: number, n: number) =>
    `unit:${code}:${level}:${volume}:${n}`,
  lesson: (unitId: string, order: number) => `${unitId}:lesson:${order}`,
  grammar: (code: string) => `grammar:${code}`,
};

type Row = Record<string, string | number | null>;

export interface SeedRows {
  grades: Row[];
  textbook_series: Row[];
  textbooks: Row[];
  units: Row[];
  lessons: Row[];
  grammar_points: Row[];
}

/** Turn validated seed files into table rows (snake_case columns, epoch-ms timestamps). */
export function buildSeedRows(data: SeedData, now = Date.UTC(2026, 0, 1)): SeedRows {
  const stamp = { created_at: now, updated_at: now };
  const rows: SeedRows = {
    grades: [],
    textbook_series: [],
    textbooks: [],
    units: [],
    lessons: [],
    grammar_points: [],
  };

  for (let level = 1; level <= 12; level++) {
    rows.grades.push({ id: seedIds.grade(level), ...stamp, level, stage: stageOfGrade(level) });
  }

  for (const series of data.series) {
    rows.textbook_series.push({
      id: seedIds.series(series.code),
      ...stamp,
      code: series.code,
      name: series.name,
      publisher: series.publisher ?? null,
    });
    for (const grade of series.grades) {
      const textbookId = seedIds.textbook(series.code, grade.level, grade.volume);
      rows.textbooks.push({
        id: textbookId,
        ...stamp,
        series_id: seedIds.series(series.code),
        grade_id: seedIds.grade(grade.level),
        volume: grade.volume,
        title: grade.textbookTitle,
      });
      const lessonTemplate = series.lessonTemplates[stageOfGrade(grade.level)] ?? [];
      for (const unit of grade.units) {
        const unitId = seedIds.unit(series.code, grade.level, grade.volume, unit.number);
        rows.units.push({
          id: unitId,
          ...stamp,
          textbook_id: textbookId,
          number: unit.number,
          title: unit.title,
          topic: unit.topic ?? null,
        });
        lessonTemplate.forEach((lesson, i) => {
          rows.lessons.push({
            id: seedIds.lesson(unitId, i + 1),
            ...stamp,
            unit_id: unitId,
            type: lesson.type,
            title: lesson.title,
            order: i + 1,
          });
        });
      }
    }
  }

  for (const g of data.grammarPoints) {
    rows.grammar_points.push({
      id: seedIds.grammar(g.code),
      ...stamp,
      code: g.code,
      name: g.name,
      name_vi: g.nameVi,
      level_min: g.levelMin,
      level_max: g.levelMax,
    });
  }
  return rows;
}

function sqlValue(v: string | number | null): string {
  if (v === null) return "NULL";
  if (typeof v === "number") return String(v);
  return `'${v.replaceAll("'", "''")}'`;
}

/** INSERT OR IGNORE statements in dependency order, ready for `wrangler d1 execute --file`. */
export function toSql(rows: SeedRows): string[] {
  const order: (keyof SeedRows)[] = [
    "grades",
    "textbook_series",
    "textbooks",
    "units",
    "lessons",
    "grammar_points",
  ];
  const statements: string[] = [];
  for (const table of order) {
    for (const row of rows[table]) {
      const cols = Object.keys(row);
      statements.push(
        `INSERT OR IGNORE INTO "${table}" (${cols.map((c) => `"${c}"`).join(", ")}) VALUES (${cols
          .map((c) => sqlValue(row[c] ?? null))
          .join(", ")});`,
      );
    }
  }
  return statements;
}
