import { schema } from "@cts/db";
import {
  averageTen,
  gradeAnswerSchema,
  gradeQuestion,
  responseSchema,
  toTenPointScale,
  totalScore,
  type Question,
  type StudentProgressRow,
  type StudentResultsView,
  type TeacherAttemptView,
} from "@cts/shared";
import { and, asc, desc, eq } from "drizzle-orm";
import { Hono } from "hono";
import type { AppEnv, Deps, SessionUser } from "../env";
import { HttpError, readJson } from "../http";
import { latestAttempts } from "../lib/attempt-summary";
import { requireRole } from "../middleware";

const {
  answers,
  assignments,
  attempts,
  contentItems,
  questionSetItems,
  questionSets,
  questions,
  studentProfiles,
  users,
} = schema;

/** An attempt on a set the teacher owns (admins: any); otherwise 404. */
async function findAttempt(deps: Deps, user: SessionUser, id: string) {
  const [row] = await deps.db
    .select({ attempt: attempts, set: questionSets, studentName: users.name })
    .from(attempts)
    .innerJoin(questionSets, eq(attempts.setId, questionSets.id))
    .innerJoin(contentItems, eq(questionSets.contentItemId, contentItems.id))
    .innerJoin(users, eq(attempts.studentId, users.id))
    .where(
      and(
        eq(attempts.id, id),
        user.role === "admin" ? undefined : eq(contentItems.ownerId, user.id),
      ),
    )
    .limit(1);
  if (!row) throw new HttpError(404, "not_found");
  return row;
}

async function attemptItems(deps: Deps, attemptId: string, setId: string) {
  const [items, rows] = await Promise.all([
    deps.db
      .select({ id: questions.id, points: questionSetItems.points, body: questions.body })
      .from(questionSetItems)
      .innerJoin(questions, eq(questionSetItems.questionId, questions.id))
      .where(eq(questionSetItems.setId, setId))
      .orderBy(asc(questionSetItems.order)),
    deps.db.select().from(answers).where(eq(answers.attemptId, attemptId)),
  ]);
  const byQuestion = new Map(rows.map((r) => [r.questionId, r]));
  return items.map((it) => {
    const row = byQuestion.get(it.id);
    const parsed = row ? responseSchema.safeParse(row.response) : null;
    const question = it.body as unknown as Question;
    const maxPoints = gradeQuestion(question, null).maxPoints * it.points;
    const points = row?.teacherOverride ?? row?.points ?? null;
    return {
      questionId: it.id,
      question,
      response: parsed?.success ? parsed.data : null,
      points,
      maxPoints,
      autoPoints: row?.points ?? null,
      teacherOverride: row?.teacherOverride ?? null,
      isCorrect: points === null ? null : points >= maxPoints,
    };
  });
}

async function teacherAttemptView(
  deps: Deps,
  row: Awaited<ReturnType<typeof findAttempt>>,
): Promise<TeacherAttemptView> {
  const items = await attemptItems(deps, row.attempt.id, row.set.id);
  const total = totalScore(items);
  return {
    id: row.attempt.id,
    assignmentId: row.attempt.assignmentId,
    setId: row.set.id,
    title: row.set.title,
    studentId: row.attempt.studentId,
    studentName: row.studentName,
    submittedAt: row.attempt.submittedAt?.toISOString() ?? null,
    ...total,
    scoreTen: toTenPointScale(total.score, total.maxScore),
    items,
  };
}

/** The teacher's own students (admins: everyone's), or one of them; otherwise 404. */
function myStudents(user: SessionUser) {
  return user.role === "admin" ? undefined : eq(studentProfiles.teacherId, user.id);
}

/**
 * Results and progress (T1.14): the class overview, one student's assignments, one attempt with
 * the student's answers, and grading of open answers (writing, speaking).
 */
export const resultRoutes = new Hono<AppEnv>()
  .use("/attempts/*", requireRole("teacher", "admin"))
  .use("/teacher/results/*", requireRole("teacher", "admin"))

  .get("/attempts/:id", async (c) => {
    const deps = c.var.deps;
    const row = await findAttempt(deps, c.var.user, c.req.param("id"));
    return c.json({ attempt: await teacherAttemptView(deps, row) });
  })

  /** Sets or clears the teacher's score for one answer, then updates the attempt's total. */
  .patch("/attempts/:id/answers/:questionId", async (c) => {
    const deps = c.var.deps;
    const input = await readJson(c, gradeAnswerSchema);
    const row = await findAttempt(deps, c.var.user, c.req.param("id"));
    if (!row.attempt.submittedAt) throw new HttpError(409, "not_submitted");
    const items = await attemptItems(deps, row.attempt.id, row.set.id);
    const item = items.find((i) => i.questionId === c.req.param("questionId"));
    if (!item) throw new HttpError(404, "not_found");
    if (input.points !== null && input.points > item.maxPoints) {
      throw new HttpError(400, "invalid_input", `at most ${item.maxPoints} points`);
    }
    await deps.db
      .update(answers)
      .set({ teacherOverride: input.points })
      .where(and(eq(answers.attemptId, row.attempt.id), eq(answers.questionId, item.questionId)));
    const view = await teacherAttemptView(deps, row);
    await deps.db
      .update(attempts)
      .set({ score: view.score, maxScore: view.maxScore })
      .where(eq(attempts.id, row.attempt.id));
    if (row.attempt.assignmentId) {
      await deps.db
        .update(assignments)
        .set({ status: view.pending > 0 ? "submitted" : "graded" })
        .where(eq(assignments.id, row.attempt.assignmentId));
    }
    return c.json({ attempt: view });
  })

  /** One row per student: assignments given, submitted, and the average 10-point score. */
  .get("/teacher/results/students", async (c) => {
    const deps = c.var.deps;
    const where = myStudents(c.var.user);
    const [students, given, done] = await Promise.all([
      deps.db
        .select({ id: users.id, name: users.name, username: users.username })
        .from(studentProfiles)
        .innerJoin(users, eq(users.id, studentProfiles.userId))
        .where(where)
        .orderBy(asc(users.name)),
      deps.db
        .select({ studentId: assignments.studentId, id: assignments.id })
        .from(assignments)
        .innerJoin(studentProfiles, eq(assignments.studentId, studentProfiles.userId))
        .where(where),
      deps.db
        .select({ a: attempts })
        .from(attempts)
        .innerJoin(studentProfiles, eq(attempts.studentId, studentProfiles.userId))
        .where(where)
        .orderBy(asc(attempts.startedAt)),
    ]);
    // Latest submitted attempt per assignment.
    const latest = new Map<string, { studentId: string; ten: number }>();
    for (const { a } of done) {
      if (!a.assignmentId || !a.submittedAt) continue;
      latest.set(a.assignmentId, {
        studentId: a.studentId,
        ten: toTenPointScale(a.score ?? 0, a.maxScore ?? 0),
      });
    }
    const rows: StudentProgressRow[] = students.map((s) => {
      const scores = [...latest.values()].filter((l) => l.studentId === s.id).map((l) => l.ten);
      return {
        studentId: s.id,
        name: s.name,
        username: s.username,
        assigned: given.filter((g) => g.studentId === s.id).length,
        submitted: scores.length,
        averageTen: averageTen(scores),
      };
    });
    return c.json({ students: rows });
  })

  .get("/teacher/results/students/:id", async (c) => {
    const deps = c.var.deps;
    const user = c.var.user;
    const [student] = await deps.db
      .select({ id: users.id, name: users.name, username: users.username })
      .from(studentProfiles)
      .innerJoin(users, eq(users.id, studentProfiles.userId))
      .where(and(eq(users.id, c.req.param("id")), myStudents(user)))
      .limit(1);
    if (!student) throw new HttpError(404, "not_found");
    const [rows, latest] = await Promise.all([
      deps.db
        .select({ a: assignments, title: questionSets.title })
        .from(assignments)
        .innerJoin(questionSets, eq(assignments.setId, questionSets.id))
        .where(eq(assignments.studentId, student.id))
        .orderBy(desc(assignments.createdAt)),
      latestAttempts(deps, eq(attempts.studentId, student.id)),
    ]);
    const view: StudentResultsView = {
      student,
      averageTen: averageTen(
        rows.flatMap(({ a }) => {
          const ten = latest.get(a.id)?.scoreTen;
          return ten === null || ten === undefined ? [] : [ten];
        }),
      ),
      assignments: rows.map(({ a, title }) => ({
        assignmentId: a.id,
        setId: a.setId,
        title,
        status: a.status,
        dueAt: a.dueAt?.toISOString() ?? null,
        attempt: latest.get(a.id) ?? null,
      })),
    };
    return c.json(view);
  });
