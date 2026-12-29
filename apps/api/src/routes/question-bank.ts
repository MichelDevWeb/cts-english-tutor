import { schema } from "@cts/db";
import {
  answerKey,
  createAssignmentsSchema,
  createQuestionSchema,
  createQuestionSetSchema,
  isAnswered,
  isVisibleToStudents,
  listQuestionsQuerySchema,
  mainSkill,
  questionSchema,
  questionSummary,
  responseSchema,
  updateQuestionStatusSchema,
  type AssignmentView,
  type MyAssignmentView,
  type Question,
  type QuestionSetView,
  type QuestionStat,
  type QuestionView,
} from "@cts/shared";
import { and, asc, count, desc, eq, inArray, isNotNull, isNull, sql, type SQL } from "drizzle-orm";
import type { SQLiteColumn } from "drizzle-orm/sqlite-core";
import { Hono } from "hono";
import type { AppEnv, Deps, SessionUser } from "../env";
import { HttpError, readJson } from "../http";
import { latestAttempts } from "../lib/attempt-summary";
import { chunkRows } from "../lib/d1";
import { requireRole } from "../middleware";

const {
  answers,
  assignments,
  attempts,
  contentItems,
  contentVersions,
  grades,
  grammarPoints,
  questionGrammarPoints,
  questionSetItems,
  questionSets,
  questions,
  studentProfiles,
  textbooks,
  units,
  users,
} = schema;

type QuestionRow = typeof questions.$inferSelect;

/** Admins see everything; teachers only their own rows. */
function own(table: { ownerId: SQLiteColumn }, user: SessionUser): SQL | undefined {
  return user.role === "admin" ? undefined : eq(table.ownerId, user.id);
}

function questionView(r: {
  q: QuestionRow;
  unitNumber: number | null;
  gradeLevel: number | null;
}): QuestionView {
  return {
    id: r.q.id,
    type: r.q.type,
    status: r.q.status,
    skill: r.q.skill,
    difficulty: r.q.difficulty,
    unitId: r.q.unitId,
    unitNumber: r.unitNumber,
    gradeLevel: r.gradeLevel,
    summary: r.q.stem,
    // Every row written by this API has a body; it was validated on the way in.
    question: r.q.body as unknown as Question,
    createdAt: r.q.createdAt.toISOString(),
  };
}

function selectQuestions(deps: Deps, where: SQL | undefined) {
  return deps.db
    .select({ q: questions, unitNumber: units.number, gradeLevel: grades.level })
    .from(questions)
    .leftJoin(units, eq(questions.unitId, units.id))
    .leftJoin(textbooks, eq(units.textbookId, textbooks.id))
    .leftJoin(grades, eq(textbooks.gradeId, grades.id))
    .where(where);
}

async function assertUnit(deps: Deps, unitId: string | null | undefined): Promise<string | null> {
  if (!unitId) return null;
  const [u] = await deps.db.select({ id: units.id }).from(units).where(eq(units.id, unitId));
  if (!u) throw new HttpError(400, "invalid_input", "unknown unit");
  return u.id;
}

/** The set with its content item, if `user` may manage it. */
async function findSet(deps: Deps, user: SessionUser, id: string) {
  const [row] = await deps.db
    .select({ set: questionSets, item: contentItems })
    .from(questionSets)
    .innerJoin(contentItems, eq(questionSets.contentItemId, contentItems.id))
    .where(and(eq(questionSets.id, id), own(contentItems, user)))
    .limit(1);
  if (!row) throw new HttpError(404, "not_found");
  return row;
}

async function setViews(deps: Deps, where: SQL | undefined): Promise<QuestionSetView[]> {
  const rows = await deps.db
    .select({ set: questionSets, item: contentItems })
    .from(questionSets)
    .innerJoin(contentItems, eq(questionSets.contentItemId, contentItems.id))
    .where(where)
    .orderBy(desc(questionSets.createdAt))
    .limit(100);
  if (rows.length === 0) return [];
  const ids = rows.map((r) => r.set.id);
  const [itemCounts, assignedCounts] = await Promise.all([
    deps.db
      .select({ setId: questionSetItems.setId, n: count() })
      .from(questionSetItems)
      .where(inArray(questionSetItems.setId, ids))
      .groupBy(questionSetItems.setId),
    deps.db
      .select({ setId: assignments.setId, n: count() })
      .from(assignments)
      .where(inArray(assignments.setId, ids))
      .groupBy(assignments.setId),
  ]);
  const items = new Map(itemCounts.map((r) => [r.setId, r.n]));
  const assigned = new Map(assignedCounts.map((r) => [r.setId, r.n]));
  return rows.map((r) => ({
    id: r.set.id,
    title: r.set.title,
    unitId: r.item.unitId,
    questionCount: items.get(r.set.id) ?? 0,
    shuffle: r.set.shuffle,
    assignedCount: assigned.get(r.set.id) ?? 0,
    createdAt: r.set.createdAt.toISOString(),
  }));
}

async function assignmentViews(deps: Deps, setId: string): Promise<AssignmentView[]> {
  const rows = await deps.db
    .select({ a: assignments, studentName: users.name })
    .from(assignments)
    .innerJoin(users, eq(assignments.studentId, users.id))
    .where(eq(assignments.setId, setId))
    .orderBy(asc(users.name));
  const latest = await latestAttempts(deps, eq(attempts.setId, setId));
  return rows.map(({ a, studentName }) => ({
    id: a.id,
    setId: a.setId,
    studentId: a.studentId,
    studentName,
    dueAt: a.dueAt?.toISOString() ?? null,
    status: a.status,
    createdAt: a.createdAt.toISOString(),
    attempt: latest.get(a.id) ?? null,
  }));
}

/**
 * Question bank, exercise sets and assignments (T1.12). Teachers manage their own; admins see all.
 * Another teacher's question, set or student is a 404.
 */
export const questionBankRoutes = new Hono<AppEnv>()
  .use("/questions", requireRole("teacher", "admin"))
  .use("/questions/*", requireRole("teacher", "admin"))
  .use("/question-sets", requireRole("teacher", "admin"))
  .use("/question-sets/*", requireRole("teacher", "admin"))

  .post("/questions", async (c) => {
    const input = await readJson(c, createQuestionSchema);
    const deps = c.var.deps;
    const q = input.question;
    const unitId = await assertUnit(deps, input.unitId);
    const codes = [...new Set(q.grammarPointCodes)];
    const points = codes.length
      ? await deps.db
          .select({ id: grammarPoints.id, code: grammarPoints.code })
          .from(grammarPoints)
          .where(inArray(grammarPoints.code, codes))
      : [];
    const [row] = await deps.db
      .insert(questions)
      .values({
        ownerId: c.var.user.id,
        type: q.type,
        stem: questionSummary(q),
        options: null,
        answer: answerKey(q),
        explanationVi: q.explanationVi,
        skill: q.skill,
        unitId,
        difficulty: q.difficulty,
        sourceRef: null,
        status: "draft",
        body: q as unknown as Record<string, unknown>,
      })
      .returning();
    if (points.length) {
      await deps.db
        .insert(questionGrammarPoints)
        .values(points.map((p) => ({ questionId: row!.id, grammarPointId: p.id })));
    }
    const [view] = await selectQuestions(deps, eq(questions.id, row!.id));
    return c.json({ question: questionView(view!) }, 201);
  })

  .get("/questions", async (c) => {
    const parsed = listQuestionsQuerySchema.safeParse(c.req.query());
    if (!parsed.success) throw new HttpError(400, "invalid_input");
    const f = parsed.data;
    const where = and(
      own(questions, c.var.user),
      f.gradeLevel ? eq(grades.level, f.gradeLevel) : undefined,
      f.unitId ? eq(questions.unitId, f.unitId) : undefined,
      f.type ? eq(questions.type, f.type) : undefined,
      f.difficulty ? eq(questions.difficulty, f.difficulty) : undefined,
      f.skill ? eq(questions.skill, f.skill) : undefined,
      f.status ? eq(questions.status, f.status) : undefined,
    );
    const rows = await selectQuestions(c.var.deps, where)
      .orderBy(desc(questions.createdAt))
      .limit(200);
    return c.json({ questions: rows.map(questionView) });
  })

  .get("/questions/:id", async (c) => {
    const [row] = await selectQuestions(
      c.var.deps,
      and(eq(questions.id, c.req.param("id")), own(questions, c.var.user)),
    );
    if (!row) throw new HttpError(404, "not_found");
    return c.json({ question: questionView(row) });
  })

  .patch("/questions/:id", async (c) => {
    const { status } = await readJson(c, updateQuestionStatusSchema);
    const deps = c.var.deps;
    const where = and(eq(questions.id, c.req.param("id")), own(questions, c.var.user));
    const updated = await deps.db
      .update(questions)
      .set({ status })
      .where(where)
      .returning({ id: questions.id });
    if (updated.length === 0) throw new HttpError(404, "not_found");
    const [row] = await selectQuestions(deps, where);
    return c.json({ question: questionView(row!) });
  })

  .post("/question-sets", async (c) => {
    const input = createQuestionSetSchema.parse(await readJson(c, createQuestionSetSchema));
    const deps = c.var.deps;
    const user = c.var.user;
    const unitId = await assertUnit(deps, input.unitId);
    const rows = await deps.db
      .select()
      .from(questions)
      .where(and(inArray(questions.id, input.questionIds), eq(questions.ownerId, user.id)));
    const byId = new Map(rows.map((r) => [r.id, r]));
    // Someone else's question looks missing; a draft or archived one cannot go to students.
    if (byId.size !== input.questionIds.length) throw new HttpError(404, "not_found");
    if (rows.some((r) => !isVisibleToStudents(r.status))) {
      throw new HttpError(409, "question_not_approved");
    }
    const ordered = input.questionIds.map((id) => byId.get(id)!);
    const body = {
      title: input.title,
      instructionsVi: null,
      questions: ordered.map((r) => questionSchema.parse(r.body)),
    };

    // A set built from approved questions is approved by the teacher who builds it.
    const [item] = await deps.db
      .insert(contentItems)
      .values({
        ownerId: user.id,
        type: "exercise_set",
        title: input.title,
        unitId,
        status: "approved",
      })
      .returning();
    const [version] = await deps.db
      .insert(contentVersions)
      .values({ itemId: item!.id, versionNo: 1, body, createdBy: "teacher" })
      .returning();
    await deps.db
      .update(contentItems)
      .set({ currentVersionId: version!.id })
      .where(eq(contentItems.id, item!.id));
    const [set] = await deps.db
      .insert(questionSets)
      .values({ contentItemId: item!.id, title: input.title, shuffle: input.shuffle })
      .returning();
    const items = ordered.map((q, order) => ({
      setId: set!.id,
      questionId: q.id,
      order,
      points: 1,
    }));
    for (const chunk of chunkRows(items, 4)) {
      await deps.db.insert(questionSetItems).values(chunk);
    }
    const [view] = await setViews(deps, eq(questionSets.id, set!.id));
    return c.json({ set: view }, 201);
  })

  .get("/question-sets", async (c) => {
    return c.json({ sets: await setViews(c.var.deps, own(contentItems, c.var.user)) });
  })

  .get("/question-sets/:id", async (c) => {
    const deps = c.var.deps;
    const { set } = await findSet(deps, c.var.user, c.req.param("id"));
    const [view] = await setViews(deps, eq(questionSets.id, set.id));
    const items = await deps.db
      .select({ q: questions, unitNumber: units.number, gradeLevel: grades.level })
      .from(questionSetItems)
      .innerJoin(questions, eq(questionSetItems.questionId, questions.id))
      .leftJoin(units, eq(questions.unitId, units.id))
      .leftJoin(textbooks, eq(units.textbookId, textbooks.id))
      .leftJoin(grades, eq(textbooks.gradeId, grades.id))
      .where(eq(questionSetItems.setId, set.id))
      .orderBy(asc(questionSetItems.order));
    const stats = await deps.db
      .select({
        questionId: answers.questionId,
        answered: count(),
        correct: sql<number>`sum(case when ${answers.isCorrect} = 1 then 1 else 0 end)`,
        graded: sql<number>`sum(case when ${answers.isCorrect} is not null then 1 else 0 end)`,
      })
      .from(answers)
      .innerJoin(attempts, eq(answers.attemptId, attempts.id))
      .where(and(eq(attempts.setId, set.id), isNotNull(attempts.submittedAt)))
      .groupBy(answers.questionId);
    const byQuestion = new Map(stats.map((r) => [r.questionId, r]));
    const questionStats: QuestionStat[] = items.map(({ q }) => {
      const r = byQuestion.get(q.id);
      const graded = Number(r?.graded ?? 0);
      const correct = Number(r?.correct ?? 0);
      return {
        questionId: q.id,
        answered: r?.answered ?? 0,
        correct,
        correctRate: graded ? Math.round((correct / graded) * 100) / 100 : null,
      };
    });
    return c.json({
      set: view,
      questions: items.map(questionView),
      assignments: await assignmentViews(deps, set.id),
      questionStats,
    });
  })

  .post("/question-sets/:id/assignments", async (c) => {
    const input = await readJson(c, createAssignmentsSchema);
    const deps = c.var.deps;
    const user = c.var.user;
    const { set, item } = await findSet(deps, user, c.req.param("id"));
    if (!isVisibleToStudents(item.status)) throw new HttpError(409, "set_not_approved");
    // Only the set owner's own students; anyone else is reported as missing.
    const students = await deps.db
      .select({ id: studentProfiles.userId })
      .from(studentProfiles)
      .where(
        and(
          inArray(studentProfiles.userId, input.studentIds),
          eq(studentProfiles.teacherId, item.ownerId),
        ),
      );
    if (students.length !== input.studentIds.length) throw new HttpError(404, "student_not_found");
    const rows = input.studentIds.map((studentId) => ({
      setId: set.id,
      studentId,
      assignedBy: user.id,
      dueAt: input.dueAt ? new Date(input.dueAt) : null,
      mode: "practice" as const,
    }));
    // 9 columns per row (id and timestamps included).
    for (const chunk of chunkRows(rows, 9)) {
      await deps.db.insert(assignments).values(chunk).onConflictDoNothing();
    }
    return c.json({ assignments: await assignmentViews(deps, set.id) }, 201);
  });

/** A student's own assignments, newest first; only sets whose content is approved. */
export const myAssignmentRoutes = new Hono<AppEnv>().get(
  "/me/assignments",
  requireRole("student"),
  async (c) => {
    const deps = c.var.deps;
    const rows = await deps.db
      .select({ a: assignments, title: questionSets.title })
      .from(assignments)
      .innerJoin(questionSets, eq(assignments.setId, questionSets.id))
      .innerJoin(contentItems, eq(questionSets.contentItemId, contentItems.id))
      .where(and(eq(assignments.studentId, c.var.user.id), eq(contentItems.status, "approved")))
      .orderBy(desc(assignments.createdAt))
      .limit(60);
    const [counts, latest, drafts] = await Promise.all([
      rows.length
        ? deps.db
            .select({ setId: questionSetItems.setId, skill: questions.skill, n: count() })
            .from(questionSetItems)
            .innerJoin(questions, eq(questionSetItems.questionId, questions.id))
            .where(inArray(questionSetItems.setId, [...new Set(rows.map((r) => r.a.setId))]))
            .groupBy(questionSetItems.setId, questions.skill)
        : [],
      latestAttempts(deps, eq(attempts.studentId, c.var.user.id)),
      deps.db
        .select({ attemptId: answers.attemptId, response: answers.response })
        .from(answers)
        .innerJoin(attempts, eq(answers.attemptId, attempts.id))
        .where(and(eq(attempts.studentId, c.var.user.id), isNull(attempts.submittedAt))),
    ]);
    const out: MyAssignmentView[] = rows.map(({ a, title }) => {
      const skills = counts.filter((r) => r.setId === a.setId);
      const attempt = latest.get(a.id);
      return {
        id: a.id,
        title,
        questionCount: skills.reduce((n, r) => n + r.n, 0),
        dueAt: a.dueAt?.toISOString() ?? null,
        status: a.status,
        skill: mainSkill(skills) ?? "grammar",
        answered: drafts.filter((d) => {
          if (d.attemptId !== attempt?.id) return false;
          const parsed = responseSchema.safeParse(d.response);
          return parsed.success && isAnswered(parsed.data);
        }).length,
        scoreTen: attempt?.scoreTen ?? null,
      };
    });
    return c.json({ assignments: out });
  },
);
