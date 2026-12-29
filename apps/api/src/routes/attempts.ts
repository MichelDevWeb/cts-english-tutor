import { schema } from "@cts/db";
import {
  correctAnswerText,
  emptyResponse,
  gradeQuestion,
  responseSchema,
  saveAnswersSchema,
  toStudentQuestion,
  toTenPointScale,
  totalScore,
  type AttemptItemResult,
  type AttemptView,
  type Question,
  type QuestionResponse,
  type SaveAnswersInput,
} from "@cts/shared";
import { and, asc, desc, eq, sql } from "drizzle-orm";
import { Hono } from "hono";
import type { AppEnv, Deps, SessionUser } from "../env";
import { HttpError, readJson } from "../http";
import { chunkRows } from "../lib/d1";
import { requireRole } from "../middleware";

const { answers, assignments, attempts, contentItems, questionSetItems, questionSets, questions } =
  schema;

type SetRow = typeof questionSets.$inferSelect;
type AttemptRow = typeof attempts.$inferSelect;
type AssignmentRow = typeof assignments.$inferSelect;

interface SetQuestion {
  id: string;
  points: number;
  question: Question;
}

/** The student's own assignment, only if the set's content is approved; otherwise 404. */
async function findAssignment(deps: Deps, user: SessionUser, id: string) {
  const [row] = await deps.db
    .select({ a: assignments, set: questionSets })
    .from(assignments)
    .innerJoin(questionSets, eq(assignments.setId, questionSets.id))
    .innerJoin(contentItems, eq(questionSets.contentItemId, contentItems.id))
    .where(
      and(
        eq(assignments.id, id),
        eq(assignments.studentId, user.id),
        eq(contentItems.status, "approved"),
      ),
    )
    .limit(1);
  if (!row) throw new HttpError(404, "not_found");
  return row;
}

/** The student's own attempt on an assignment they can still see; otherwise 404. */
async function findAttempt(deps: Deps, user: SessionUser, id: string) {
  const [row] = await deps.db
    .select({ attempt: attempts, a: assignments, set: questionSets })
    .from(attempts)
    .innerJoin(assignments, eq(attempts.assignmentId, assignments.id))
    .innerJoin(questionSets, eq(attempts.setId, questionSets.id))
    .innerJoin(contentItems, eq(questionSets.contentItemId, contentItems.id))
    .where(
      and(
        eq(attempts.id, id),
        eq(attempts.studentId, user.id),
        eq(contentItems.status, "approved"),
      ),
    )
    .limit(1);
  if (!row) throw new HttpError(404, "not_found");
  return row;
}

async function setQuestions(deps: Deps, setId: string): Promise<SetQuestion[]> {
  const rows = await deps.db
    .select({ id: questions.id, points: questionSetItems.points, body: questions.body })
    .from(questionSetItems)
    .innerJoin(questions, eq(questionSetItems.questionId, questions.id))
    .where(eq(questionSetItems.setId, setId))
    .orderBy(asc(questionSetItems.order));
  // Every question in a set was validated with questionSchema when it was created.
  return rows.map((r) => ({ id: r.id, points: r.points, question: r.body as unknown as Question }));
}

/** FNV-1a, for a question order that is shuffled but stays the same for one attempt. */
function hash(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193);
  return h >>> 0;
}

function ordered(qs: SetQuestion[], set: SetRow, attemptId: string): SetQuestion[] {
  if (!set.shuffle) return qs;
  return [...qs].sort((x, y) => hash(attemptId + x.id) - hash(attemptId + y.id));
}

async function savedResponses(deps: Deps, attemptId: string) {
  const rows = await deps.db.select().from(answers).where(eq(answers.attemptId, attemptId));
  const responses: Record<string, QuestionResponse> = {};
  for (const r of rows) {
    const parsed = responseSchema.safeParse(r.response);
    if (parsed.success) responses[r.questionId] = parsed.data;
  }
  return { rows, responses };
}

async function attemptView(
  deps: Deps,
  attempt: AttemptRow,
  a: AssignmentRow,
  set: SetRow,
): Promise<AttemptView> {
  const qs = ordered(await setQuestions(deps, set.id), set, attempt.id);
  const { rows, responses } = await savedResponses(deps, attempt.id);
  let result: AttemptView["result"] = null;
  if (attempt.submittedAt) {
    const byQuestion = new Map(rows.map((r) => [r.questionId, r]));
    const items: AttemptItemResult[] = qs.map(({ id, points, question }) => {
      const row = byQuestion.get(id);
      const graded = gradeQuestion(question, responses[id]);
      // A teacher's score wins over the automatic one.
      const got = row?.teacherOverride ?? row?.points ?? null;
      return {
        questionId: id,
        points: got,
        maxPoints: graded.maxPoints * points,
        isCorrect: got === null ? null : got >= graded.maxPoints * points,
        parts: graded.parts,
        correctAnswer: correctAnswerText(question),
        explanationVi: question.explanationVi,
        itemExplanationsVi:
          question.type === "reading" ? question.items.map((i) => i.explanationVi) : null,
      };
    });
    const total = totalScore(items);
    result = { ...total, scoreTen: toTenPointScale(total.score, total.maxScore), items };
  }
  return {
    id: attempt.id,
    assignmentId: a.id,
    title: set.title,
    startedAt: attempt.startedAt.toISOString(),
    submittedAt: attempt.submittedAt?.toISOString() ?? null,
    questions: qs.map(({ id, points, question }) => ({
      id,
      points,
      question: toStudentQuestion(question),
    })),
    responses,
    result,
  };
}

/** Checks that every answer belongs to the set and has its question's type. */
function checkAnswers(input: SaveAnswersInput, qs: SetQuestion[]) {
  const byId = new Map(qs.map((q) => [q.id, q]));
  const seen = new Set<string>();
  for (const { questionId, response } of input.answers) {
    const q = byId.get(questionId);
    if (!q) throw new HttpError(400, "unknown_question");
    if (q.question.type !== response.type) throw new HttpError(400, "wrong_type");
    if (seen.has(questionId)) throw new HttpError(400, "invalid_input", "duplicate question");
    seen.add(questionId);
  }
}

interface AnswerRow {
  attemptId: string;
  questionId: string;
  response: QuestionResponse;
  isCorrect: boolean | null;
  points: number | null;
}

async function upsertAnswers(deps: Deps, rows: AnswerRow[]) {
  // 10 columns per row (id, timestamps, ai_feedback and teacher_override included).
  for (const chunk of chunkRows(rows, 10)) {
    await deps.db
      .insert(answers)
      .values(chunk)
      .onConflictDoUpdate({
        target: [answers.attemptId, answers.questionId],
        set: {
          response: sql`excluded.response`,
          isCorrect: sql`excluded.is_correct`,
          points: sql`excluded.points`,
          updatedAt: sql`excluded.updated_at`,
        },
      });
  }
}

async function saveDraft(deps: Deps, attemptId: string, input: SaveAnswersInput) {
  await upsertAnswers(
    deps,
    input.answers.map((x) => ({
      attemptId,
      questionId: x.questionId,
      response: x.response,
      isCorrect: null,
      points: null,
    })),
  );
}

/**
 * The exercise player (T1.13), for students only. One attempt per assignment: starting again
 * resumes the draft, or shows the result once submitted. Answers are graded on the server with
 * the shared logic in packages/shared/src/grading.ts.
 */
export const attemptRoutes = new Hono<AppEnv>()
  .use("/me/attempts/*", requireRole("student"))
  .use("/me/assignments/*", requireRole("student"))

  .post("/me/assignments/:id/attempt", async (c) => {
    const deps = c.var.deps;
    const user = c.var.user;
    const { a, set } = await findAssignment(deps, user, c.req.param("id"));
    let [attempt] = await deps.db
      .select()
      .from(attempts)
      .where(and(eq(attempts.assignmentId, a.id), eq(attempts.studentId, user.id)))
      .orderBy(desc(attempts.startedAt))
      .limit(1);
    if (!attempt) {
      [attempt] = await deps.db
        .insert(attempts)
        .values({ assignmentId: a.id, studentId: user.id, setId: set.id })
        .returning();
      if (a.status === "assigned") {
        await deps.db
          .update(assignments)
          .set({ status: "in_progress" })
          .where(eq(assignments.id, a.id));
      }
    }
    return c.json({ attempt: await attemptView(deps, attempt!, a, set) });
  })

  .get("/me/attempts/:id", async (c) => {
    const deps = c.var.deps;
    const { attempt, a, set } = await findAttempt(deps, c.var.user, c.req.param("id"));
    return c.json({ attempt: await attemptView(deps, attempt, a, set) });
  })

  /** Saves a draft (the app calls this as the student goes and when it is closed). */
  .put("/me/attempts/:id/answers", async (c) => {
    const deps = c.var.deps;
    const input = await readJson(c, saveAnswersSchema);
    const { attempt, set } = await findAttempt(deps, c.var.user, c.req.param("id"));
    if (attempt.submittedAt) throw new HttpError(409, "already_submitted");
    checkAnswers(input, await setQuestions(deps, set.id));
    await saveDraft(deps, attempt.id, input);
    return c.json({ saved: input.answers.length });
  })

  /** Saves the last answers, grades every question and closes the attempt. */
  .post("/me/attempts/:id/submit", async (c) => {
    const deps = c.var.deps;
    const input = await readJson(c, saveAnswersSchema);
    const { attempt, a, set } = await findAttempt(deps, c.var.user, c.req.param("id"));
    if (attempt.submittedAt) throw new HttpError(409, "already_submitted");
    const qs = await setQuestions(deps, set.id);
    checkAnswers(input, qs);
    const { responses } = await savedResponses(deps, attempt.id);
    for (const x of input.answers) responses[x.questionId] = x.response;

    const graded = qs.map(({ id, points, question }) => {
      const response = responses[id] ?? emptyResponse(question);
      const g = gradeQuestion(question, response);
      return {
        row: {
          attemptId: attempt.id,
          questionId: id,
          response,
          isCorrect: g.isCorrect,
          points: g.points === null ? null : g.points * points,
        },
        maxPoints: g.maxPoints * points,
      };
    });
    await upsertAnswers(
      deps,
      graded.map((g) => g.row),
    );
    const total = totalScore(graded.map((g) => ({ points: g.row.points, maxPoints: g.maxPoints })));
    const [done] = await deps.db
      .update(attempts)
      .set({ submittedAt: new Date(), score: total.score, maxScore: total.maxScore })
      .where(eq(attempts.id, attempt.id))
      .returning();
    const status = total.pending > 0 ? "submitted" : "graded";
    await deps.db.update(assignments).set({ status }).where(eq(assignments.id, a.id));
    return c.json({ attempt: await attemptView(deps, done!, { ...a, status }, set) });
  });
