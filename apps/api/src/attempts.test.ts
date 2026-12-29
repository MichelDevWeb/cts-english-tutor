import { schema } from "@cts/db";
import type { AttemptView, MyAssignmentView, QuestionSetView } from "@cts/shared";
import { eq } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import { setupQuestionBank } from "./test/question-bank";

const json = async <T>(res: Response) => (await res.json()) as T;

/** A teacher, a set of the given sample questions (by index), and one student it is given to. */
async function given(indexes: number[]) {
  const s = await setupQuestionBank();
  const c = s.teacherA.cookie;
  const qs = [];
  for (const i of indexes) qs.push(await s.question(c, i));
  const { set } = await json<{ set: QuestionSetView }>(
    await s.set(
      c,
      qs.map((q) => q.id),
    ),
  );
  const st = await s.student(c, "an.6a");
  await s.call("POST", `/question-sets/${set.id}/assignments`, {
    cookie: c,
    body: { studentIds: [st.id], dueAt: null },
  });
  const [mine] = (
    await json<{ assignments: MyAssignmentView[] }>(
      await s.call("GET", "/me/assignments", { cookie: st.cookie }),
    )
  ).assignments;
  const start = () =>
    s.call("POST", `/me/assignments/${mine!.id}/attempt`, { cookie: st.cookie, body: {} });
  return { s, qs, set, st, assignmentId: mine!.id, start };
}

describe("exercise player", () => {
  it("starts, saves a draft, resumes it, submits and grades", async () => {
    // mcq, fill_blank, reorder, writing
    const { s, qs, st, assignmentId, start } = await given([0, 1, 3, 9]);
    const res = await start();
    expect(res.status).toBe(200);
    const { attempt } = await json<{ attempt: AttemptView }>(res);
    expect(attempt.questions.map((q) => q.id)).toEqual(qs.map((q) => q.id));
    expect(attempt.result).toBeNull();
    // No answers reach the student before submitting.
    expect(JSON.stringify(attempt)).not.toMatch(/answerIndex|accepted|explanationVi/);

    const [mcq, fill, reorder, writing] = qs.map((q) => q.id);
    const draft = await s.call("PUT", `/me/attempts/${attempt.id}/answers`, {
      cookie: st.cookie,
      body: { answers: [{ questionId: mcq, response: { type: "mcq", choice: 1 } }] },
    });
    expect(draft.status).toBe(200);
    const [assignment] = await s.db
      .select()
      .from(schema.assignments)
      .where(eq(schema.assignments.id, assignmentId));
    expect(assignment!.status).toBe("in_progress");
    const listed = await json<{ assignments: MyAssignmentView[] }>(
      await s.call("GET", "/me/assignments", { cookie: st.cookie }),
    );
    expect(listed.assignments[0]).toMatchObject({ answered: 1, questionCount: 4 });

    // Leaving and coming back resumes the same attempt with the draft.
    const again = (await json<{ attempt: AttemptView }>(await start())).attempt;
    expect(again.id).toBe(attempt.id);
    expect(again.responses[mcq!]).toEqual({ type: "mcq", choice: 1 });

    const submit = await s.call("POST", `/me/attempts/${attempt.id}/submit`, {
      cookie: st.cookie,
      body: {
        answers: [
          { questionId: fill, response: { type: "fill_blank", blanks: [" Eat", "go"] } },
          { questionId: reorder, response: { type: "reorder", order: [1, 2, 3, 0] } },
          { questionId: writing, response: { type: "writing", text: "My school is big." } },
        ],
      },
    });
    expect(submit.status).toBe(200);
    const { attempt: done } = await json<{ attempt: AttemptView }>(submit);
    expect(done.submittedAt).not.toBeNull();
    expect(done.result).toMatchObject({ score: 2.5, maxScore: 4, pending: 1, scoreTen: 6.25 });
    expect(done.result!.items.map((i) => i.isCorrect)).toEqual([true, false, true, null]);
    expect(done.result!.items[1]).toMatchObject({
      parts: [true, false],
      correctAnswer: "have / leave",
    });
    expect(done.result!.items[0]!.explanationVi.length).toBeGreaterThan(0);

    const [row] = await s.db
      .select()
      .from(schema.attempts)
      .where(eq(schema.attempts.id, attempt.id));
    expect(row).toMatchObject({ score: 2.5, maxScore: 4 });
    const stored = await s.db
      .select()
      .from(schema.answers)
      .where(eq(schema.answers.attemptId, attempt.id));
    expect(stored).toHaveLength(4);
    // Writing waits for the teacher, so the assignment is submitted, not graded.
    const mine = await json<{ assignments: MyAssignmentView[] }>(
      await s.call("GET", "/me/assignments", { cookie: st.cookie }),
    );
    expect(mine.assignments[0]!.status).toBe("submitted");

    // Closed: no more changes; starting again shows the result.
    for (const [method, path] of [
      ["PUT", `/me/attempts/${attempt.id}/answers`],
      ["POST", `/me/attempts/${attempt.id}/submit`],
    ] as const) {
      expect(
        (await s.call(method, path, { cookie: st.cookie, body: { answers: [] } })).status,
      ).toBe(409);
    }
    const view = (await json<{ attempt: AttemptView }>(await start())).attempt;
    expect(view.result?.score).toBe(2.5);
  });

  it("marks the assignment graded when everything is auto-graded; blank answers score 0", async () => {
    const { s, st, start } = await given([0, 6]);
    const { attempt } = await json<{ attempt: AttemptView }>(await start());
    const done = (
      await json<{ attempt: AttemptView }>(
        await s.call("POST", `/me/attempts/${attempt.id}/submit`, {
          cookie: st.cookie,
          body: { answers: [] },
        }),
      )
    ).attempt;
    expect(done.result).toMatchObject({ score: 0, maxScore: 2, pending: 0, scoreTen: 0 });
    const mine = await json<{ assignments: MyAssignmentView[] }>(
      await s.call("GET", "/me/assignments", { cookie: st.cookie }),
    );
    expect(mine.assignments[0]!.status).toBe("graded");
  });

  it("rejects answers for other questions or of the wrong type", async () => {
    const { s, qs, st, start } = await given([0]);
    const other = await s.question(s.teacherA.cookie, 1);
    const { attempt } = await json<{ attempt: AttemptView }>(await start());
    const put = (answers: unknown) =>
      s.call("PUT", `/me/attempts/${attempt.id}/answers`, { cookie: st.cookie, body: { answers } });
    expect(
      (await put([{ questionId: other.id, response: { type: "fill_blank", blanks: [] } }])).status,
    ).toBe(400);
    expect(
      (await put([{ questionId: qs[0]!.id, response: { type: "stress", choice: 1 } }])).status,
    ).toBe(400);
    expect(
      (await put([{ questionId: qs[0]!.id, response: { type: "mcq", choice: "b" } }])).status,
    ).toBe(400);
  });

  it("keeps the order fixed for one attempt when the set is shuffled", async () => {
    const { s, set, start } = await given([0, 1, 2, 3, 4, 5]);
    await s.db
      .update(schema.questionSets)
      .set({ shuffle: true })
      .where(eq(schema.questionSets.id, set.id));
    const first = (await json<{ attempt: AttemptView }>(await start())).attempt;
    const second = (await json<{ attempt: AttemptView }>(await start())).attempt;
    expect(second.questions.map((q) => q.id)).toEqual(first.questions.map((q) => q.id));
  });
});
