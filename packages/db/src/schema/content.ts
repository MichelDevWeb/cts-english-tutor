import {
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  real,
  smallint,
  text,
  uniqueIndex,
  uuid,
  type AnyPgColumn,
} from "drizzle-orm/pg-core";
import { baseColumns } from "./common";
import { grammarPoints, examBlueprints, units } from "./curriculum";
import { sourceDocuments } from "./documents";
import {
  contentStatusEnum,
  contentTypeEnum,
  difficultyEnum,
  questionTypeEnum,
  skillEnum,
  versionAuthorEnum,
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
export const contentItems = pgTable(
  "content_items",
  {
    ...baseColumns,
    ownerId: ownerId(),
    type: contentTypeEnum().notNull(),
    title: text().notNull(),
    unitId: uuid().references(() => units.id, { onDelete: "set null" }),
    status: contentStatusEnum().notNull().default("draft"),
    currentVersionId: uuid().references((): AnyPgColumn => contentVersions.id, {
      onDelete: "set null",
    }),
  },
  (t) => [
    index("content_items_owner_type_idx").on(t.ownerId, t.type),
    index("content_items_unit_idx").on(t.unitId),
  ],
);

export const contentItemSources = pgTable(
  "content_item_sources",
  {
    contentItemId: uuid()
      .notNull()
      .references(() => contentItems.id, { onDelete: "cascade" }),
    documentId: uuid()
      .notNull()
      .references(() => sourceDocuments.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.contentItemId, t.documentId] })],
);

/** Version history. `body` is validated by the Zod schema of the item's type (T1.7). */
export const contentVersions = pgTable(
  "content_versions",
  {
    ...baseColumns,
    itemId: uuid()
      .notNull()
      .references((): AnyPgColumn => contentItems.id, { onDelete: "cascade" }),
    versionNo: integer().notNull(),
    body: jsonb().$type<Record<string, unknown>>().notNull(),
    createdBy: versionAuthorEnum().notNull(),
    /** Prompt name and version that produced this body, e.g. "lesson_plan.v1". */
    promptRef: text(),
  },
  (t) => [uniqueIndex("content_versions_item_version_uq").on(t.itemId, t.versionNo)],
);

export const lessonPlanTemplates = pgTable(
  "lesson_plan_templates",
  {
    ...baseColumns,
    code: text().notNull(),
    name: text().notNull(),
    schema: jsonb().$type<Record<string, unknown>>().notNull(),
  },
  (t) => [uniqueIndex("lesson_plan_templates_code_uq").on(t.code)],
);

export const questions = pgTable(
  "questions",
  {
    ...baseColumns,
    ownerId: ownerId(),
    type: questionTypeEnum().notNull(),
    stem: text().notNull(),
    options: jsonb().$type<string[]>(),
    /** Accepted answers; shape depends on `type`. */
    answer: jsonb().$type<unknown>().notNull(),
    explanationVi: text(),
    skill: skillEnum().notNull(),
    unitId: uuid().references(() => units.id, { onDelete: "set null" }),
    difficulty: difficultyEnum().notNull(),
    sourceRef: jsonb().$type<SourceRef>(),
    status: contentStatusEnum().notNull().default("draft"),
  },
  (t) => [
    index("questions_owner_idx").on(t.ownerId),
    index("questions_unit_type_idx").on(t.unitId, t.type),
  ],
);

export const questionGrammarPoints = pgTable(
  "question_grammar_points",
  {
    questionId: uuid()
      .notNull()
      .references(() => questions.id, { onDelete: "cascade" }),
    grammarPointId: uuid()
      .notNull()
      .references(() => grammarPoints.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.questionId, t.grammarPointId] })],
);

export const vocabItems = pgTable(
  "vocab_items",
  {
    ...baseColumns,
    ownerId: ownerId(),
    unitId: uuid().references(() => units.id, { onDelete: "set null" }),
    word: text().notNull(),
    ipa: text(),
    pos: text(),
    meaningVi: text().notNull(),
    example: text(),
    audioKey: text(),
    status: contentStatusEnum().notNull().default("draft"),
  },
  (t) => [index("vocab_items_unit_idx").on(t.unitId)],
);

export const questionSets = pgTable("question_sets", {
  ...baseColumns,
  contentItemId: uuid()
    .notNull()
    .references(() => contentItems.id, { onDelete: "cascade" }),
  title: text().notNull(),
  timeLimitMin: smallint(),
  shuffle: boolean().notNull().default(false),
  blueprintId: uuid().references(() => examBlueprints.id, { onDelete: "set null" }),
});

export const questionSetItems = pgTable(
  "question_set_items",
  {
    setId: uuid()
      .notNull()
      .references(() => questionSets.id, { onDelete: "cascade" }),
    questionId: uuid()
      .notNull()
      .references(() => questions.id, { onDelete: "restrict" }),
    order: smallint().notNull(),
    points: real().notNull().default(1),
  },
  (t) => [
    primaryKey({ columns: [t.setId, t.questionId] }),
    uniqueIndex("question_set_items_order_uq").on(t.setId, t.order),
  ],
);
