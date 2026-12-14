import { sql } from "drizzle-orm";
import { check, index, integer, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";
import { baseColumns, inList } from "./common";
import { EXAM_KINDS, LESSON_TYPES, SCHOOL_STAGES } from "./enums";

export const grades = sqliteTable(
  "grades",
  {
    ...baseColumns,
    level: integer().notNull(),
    stage: text({ enum: SCHOOL_STAGES }).notNull(),
  },
  (t) => [
    uniqueIndex("grades_level_uq").on(t.level),
    check("grades_level_range", sql`${t.level} between 1 and 12`),
    check("grades_stage_ck", inList(t.stage, SCHOOL_STAGES)),
  ],
);

export const textbookSeries = sqliteTable(
  "textbook_series",
  {
    ...baseColumns,
    code: text().notNull(),
    name: text().notNull(),
    publisher: text(),
  },
  (t) => [uniqueIndex("textbook_series_code_uq").on(t.code)],
);

export const textbooks = sqliteTable(
  "textbooks",
  {
    ...baseColumns,
    seriesId: text()
      .notNull()
      .references(() => textbookSeries.id, { onDelete: "cascade" }),
    gradeId: text()
      .notNull()
      .references(() => grades.id, { onDelete: "restrict" }),
    /** Tập 1 / Tập 2. */
    volume: integer().notNull().default(1),
    title: text().notNull(),
  },
  (t) => [uniqueIndex("textbooks_series_grade_volume_uq").on(t.seriesId, t.gradeId, t.volume)],
);

export const units = sqliteTable(
  "units",
  {
    ...baseColumns,
    textbookId: text()
      .notNull()
      .references(() => textbooks.id, { onDelete: "cascade" }),
    number: integer().notNull(),
    title: text().notNull(),
    topic: text(),
  },
  (t) => [uniqueIndex("units_textbook_number_uq").on(t.textbookId, t.number)],
);

export const lessons = sqliteTable(
  "lessons",
  {
    ...baseColumns,
    unitId: text()
      .notNull()
      .references(() => units.id, { onDelete: "cascade" }),
    type: text({ enum: LESSON_TYPES }).notNull(),
    title: text().notNull(),
    order: integer().notNull(),
  },
  (t) => [
    uniqueIndex("lessons_unit_order_uq").on(t.unitId, t.order),
    check("lessons_type_ck", inList(t.type, LESSON_TYPES)),
  ],
);

/** Canonical grammar topics (present_simple, passive_voice...) used to tag content. */
export const grammarPoints = sqliteTable(
  "grammar_points",
  {
    ...baseColumns,
    code: text().notNull(),
    name: text().notNull(),
    nameVi: text(),
    levelMin: integer().notNull(),
    levelMax: integer().notNull(),
  },
  (t) => [
    uniqueIndex("grammar_points_code_uq").on(t.code),
    check("grammar_points_level_range", sql`${t.levelMin} between 1 and ${t.levelMax}`),
  ],
);

export interface BlueprintSection {
  name: string;
  questionType: string;
  count: number;
  difficulty: Record<string, number>;
  pointsEach: number;
}

/** Exam matrix (ma trận đề): editable data, varies by grade, exam kind and province. */
export const examBlueprints = sqliteTable(
  "exam_blueprints",
  {
    ...baseColumns,
    kind: text({ enum: EXAM_KINDS }).notNull(),
    gradeId: text()
      .notNull()
      .references(() => grades.id, { onDelete: "restrict" }),
    province: text(),
    name: text().notNull(),
    durationMin: integer(),
    sections: text({ mode: "json" }).$type<BlueprintSection[]>().notNull(),
  },
  (t) => [
    index("exam_blueprints_grade_kind_idx").on(t.gradeId, t.kind),
    check("exam_blueprints_kind_ck", inList(t.kind, EXAM_KINDS)),
  ],
);
