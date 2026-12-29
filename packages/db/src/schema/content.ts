import {
  check,
  index,
  integer,
  primaryKey,
  real,
  sqliteTable,
  text,
  uniqueIndex,
  type AnySQLiteColumn,
} from "drizzle-orm/sqlite-core";
import { baseColumns, inList } from "./common";
import { examBlueprints, grammarPoints, units } from "./curriculum";
import { sourceDocuments } from "./documents";
import {
  CONTENT_STATUSES,
  CONTENT_TYPES,
  DIFFICULTIES,
  QUESTION_TYPES,
  SKILLS,
  VERSION_AUTHORS,
} from "./enums";
import { ownerId } from "./users";

/** Where a generated item came from, so teachers can check it against the source page. */
export interface SourceRef {
  documentId: string;
  pageFrom: number;
  pageTo?: number;
  quote?: string;
}

/** One item a teacher sees in the library: a lesson plan, a grammar sheet, an exercise set... */
export const contentItems = sqliteTable(
  "content_items",
  {
    ...baseColumns,
    ownerId: ownerId(),
    type: text({ enum: CONTENT_TYPES }).notNull(),
    title: text().notNull(),
    unitId: text().references(() => units.id, { onDelete: "set null" }),
    status: text({ enum: CONTENT_STATUSES }).notNull().default("draft"),
    currentVersionId: text().references((): AnySQLiteColumn => contentVersions.id, {
      onDelete: "set null",
    }),
  },
  (t) => [
    index("content_items_owner_type_idx").on(t.ownerId, t.type),
    index("content_items_unit_idx").on(t.unitId),
    check("content_items_type_ck", inList(t.type, CONTENT_TYPES)),
    check("content_items_status_ck", inList(t.status, CONTENT_STATUSES)),
  ],
);

export const contentItemSources = sqliteTable(
  "content_item_sources",
  {
    contentItemId: text()
      .notNull()
      .references(() => contentItems.id, { onDelete: "cascade" }),
    documentId: text()
      .notNull()
      .references(() => sourceDocuments.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.contentItemId, t.documentId] })],
);

/** Version history. `body` is validated by the Zod schema of the item's type (T1.7). */
export const contentVersions = sqliteTable(
  "content_versions",
  {
    ...baseColumns,
    itemId: text()
      .notNull()
      .references((): AnySQLiteColumn => contentItems.id, { onDelete: "cascade" }),
    versionNo: integer().notNull(),
    body: text({ mode: "json" }).$type<Record<string, unknown>>().notNull(),
    createdBy: text({ enum: VERSION_AUTHORS }).notNull(),
    /** Prompt name and version that produced this body, e.g. "lesson_plan.v1". */
    promptRef: text(),
  },
  (t) => [
    uniqueIndex("content_versions_item_version_uq").on(t.itemId, t.versionNo),
    check("content_versions_author_ck", inList(t.createdBy, VERSION_AUTHORS)),
  ],
);

export const lessonPlanTemplates = sqliteTable(
  "lesson_plan_templates",
  {
    ...baseColumns,
    code: text().notNull(),
    name: text().notNull(),
    schema: text({ mode: "json" }).$type<Record<string, unknown>>().notNull(),
  },
  (t) => [uniqueIndex("lesson_plan_templates_code_uq").on(t.code)],
);

export const questions = sqliteTable(
  "questions",
  {
    ...baseColumns,
    ownerId: ownerId(),
    type: text({ enum: QUESTION_TYPES }).notNull(),
    stem: text().notNull(),
    options: text({ mode: "json" }).$type<string[]>(),
    /** Accepted answers; shape depends on `type`. */
    answer: text({ mode: "json" }).$type<unknown>().notNull(),
    explanationVi: text(),
    skill: text({ enum: SKILLS }).notNull(),
    unitId: text().references(() => units.id, { onDelete: "set null" }),
    difficulty: text({ enum: DIFFICULTIES }).notNull(),
    sourceRef: text({ mode: "json" }).$type<SourceRef>(),
    status: text({ enum: CONTENT_STATUSES }).notNull().default("draft"),
    /**
     * The whole question as validated by questionSchema (@cts/shared, T1.7). `stem` holds a
     * one-line summary for lists and `answer` the type's answer fields; `body` is the source.
     */
    body: text({ mode: "json" }).$type<Record<string, unknown>>(),
  },
  (t) => [
    index("questions_owner_idx").on(t.ownerId),
    index("questions_unit_type_idx").on(t.unitId, t.type),
    check("questions_type_ck", inList(t.type, QUESTION_TYPES)),
    check("questions_skill_ck", inList(t.skill, SKILLS)),
    check("questions_difficulty_ck", inList(t.difficulty, DIFFICULTIES)),
    check("questions_status_ck", inList(t.status, CONTENT_STATUSES)),
  ],
);

export const questionGrammarPoints = sqliteTable(
  "question_grammar_points",
  {
    questionId: text()
      .notNull()
      .references(() => questions.id, { onDelete: "cascade" }),
    grammarPointId: text()
      .notNull()
      .references(() => grammarPoints.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.questionId, t.grammarPointId] })],
);

export const vocabItems = sqliteTable(
  "vocab_items",
  {
    ...baseColumns,
    ownerId: ownerId(),
    unitId: text().references(() => units.id, { onDelete: "set null" }),
    word: text().notNull(),
    ipa: text(),
    pos: text(),
    meaningVi: text().notNull(),
    example: text(),
    audioKey: text(),
    status: text({ enum: CONTENT_STATUSES }).notNull().default("draft"),
  },
  (t) => [
    index("vocab_items_unit_idx").on(t.unitId),
    check("vocab_items_status_ck", inList(t.status, CONTENT_STATUSES)),
  ],
);

export const questionSets = sqliteTable("question_sets", {
  ...baseColumns,
  contentItemId: text()
    .notNull()
    .references(() => contentItems.id, { onDelete: "cascade" }),
  title: text().notNull(),
  timeLimitMin: integer(),
  shuffle: integer({ mode: "boolean" }).notNull().default(false),
  blueprintId: text().references(() => examBlueprints.id, { onDelete: "set null" }),
});

export const questionSetItems = sqliteTable(
  "question_set_items",
  {
    setId: text()
      .notNull()
      .references(() => questionSets.id, { onDelete: "cascade" }),
    questionId: text()
      .notNull()
      .references(() => questions.id, { onDelete: "restrict" }),
    order: integer().notNull(),
    points: real().notNull().default(1),
  },
  (t) => [
    primaryKey({ columns: [t.setId, t.questionId] }),
    uniqueIndex("question_set_items_order_uq").on(t.setId, t.order),
  ],
);
