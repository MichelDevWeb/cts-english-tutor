import { sql } from "drizzle-orm";
import {
  check,
  index,
  integer,
  jsonb,
  pgTable,
  smallint,
  text,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { baseColumns } from "./common";
import { examKindEnum, lessonTypeEnum, schoolStageEnum } from "./enums";

export const grades = pgTable(
  "grades",
  {
    ...baseColumns,
    level: smallint().notNull(),
    stage: schoolStageEnum().notNull(),
  },
  (t) => [
    uniqueIndex("grades_level_uq").on(t.level),
    check("grades_level_range", sql`${t.level} between 1 and 12`),
  ],
);

export const textbookSeries = pgTable(
  "textbook_series",
  {
    ...baseColumns,
    code: text().notNull(),
    name: text().notNull(),
    publisher: text(),
  },
  (t) => [uniqueIndex("textbook_series_code_uq").on(t.code)],
);

export const textbooks = pgTable(
  "textbooks",
  {
    ...baseColumns,
    seriesId: uuid()
      .notNull()
      .references(() => textbookSeries.id, { onDelete: "cascade" }),
    gradeId: uuid()
      .notNull()
      .references(() => grades.id, { onDelete: "restrict" }),
    /** Tập 1 / Tập 2. */
    volume: smallint().notNull().default(1),
    title: text().notNull(),
  },
  (t) => [uniqueIndex("textbooks_series_grade_volume_uq").on(t.seriesId, t.gradeId, t.volume)],
);

export const units = pgTable(
  "units",
  {
    ...baseColumns,
    textbookId: uuid()
      .notNull()
      .references(() => textbooks.id, { onDelete: "cascade" }),
    number: smallint().notNull(),
    title: text().notNull(),
    topic: text(),
  },
  (t) => [uniqueIndex("units_textbook_number_uq").on(t.textbookId, t.number)],
);

export const lessons = pgTable(
  "lessons",
  {
    ...baseColumns,
    unitId: uuid()
      .notNull()
      .references(() => units.id, { onDelete: "cascade" }),
    type: lessonTypeEnum().notNull(),
    title: text().notNull(),
    order: smallint().notNull(),
  },
  (t) => [uniqueIndex("lessons_unit_order_uq").on(t.unitId, t.order)],
);

/** Canonical grammar topics (present_simple, passive_voice...) used to tag content. */
export const grammarPoints = pgTable(
  "grammar_points",
  {
    ...baseColumns,
    code: text().notNull(),
    name: text().notNull(),
    nameVi: text(),
    levelMin: smallint().notNull(),
    levelMax: smallint().notNull(),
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
export const examBlueprints = pgTable(
  "exam_blueprints",
  {
    ...baseColumns,
    kind: examKindEnum().notNull(),
    gradeId: uuid()
      .notNull()
      .references(() => grades.id, { onDelete: "restrict" }),
    province: text(),
    name: text().notNull(),
    durationMin: integer(),
    sections: jsonb().$type<BlueprintSection[]>().notNull(),
  },
  (t) => [index("exam_blueprints_grade_kind_idx").on(t.gradeId, t.kind)],
);
