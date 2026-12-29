import { schema } from "@cts/db";
import {
  toTenPointScale,
  type AssignmentView,
  type AttemptView,
  type MyAssignmentView,
  type QuestionSetView,
  type QuestionStat,
  type StudentProgressRow,
  type StudentResultsView,
  type TeacherAttemptView,
} from "@cts/shared";
import { eq } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import { setupQuestionBank } from "./test/question-bank";

const json = async <T>(res: Response) => (await res.json()) as T;

/** mcq (index 0), fill_blank (1), writing (9), given to 3 students who answer differently. */
async function classWithResults() {
  const s = await setupQuestionBank();
  const c = s.teacherA.cookie;
  const qs = [await s.question(c, 0), await s.question(c, 1), await s.question(c, 9)];
  const { set } = await json<{ set: QuestionSetView }>(
    await s.set(
      c,
      qs.map((q) => q.id),
    ),
  );
  const students = [
    await s.student(c, "an.6a"),
    await s.student(c, "binh.6a"),
    await s.student(c, "chi.6a"),
  ];
  await s.call("POST", `/question-sets/${set.id}/assignments`, {
    cookie: c,
    body: { studentIds: students.map((x) => x.id), dueAt: null },
  });
  const [mcq, fill, writing] = qs.map((q) => q.id) as [string, string, string];
  const answersFor = [
    // An: all right, writes something.
    [
      { questionId: mcq, response: { type: "mcq", choice: 1 } },
      { questionId: fill, response: { type: "fill_blank", blanks: ["have", "leave"] } },
      { questionId: writing, response: { type: "writing", text: "My school is big." } },
    ],
    // Binh: mcq wrong, half the blanks.
    [
      { questionId: mcq, response: { type: "mcq", choice: 0 } },
      { questionId: fill, response: { type: "fill_blank", blanks: ["eat", "go"] } },
    ],
    // Chi: starts but does not submit.
    null,
  ];
  const attempts: string[] = [];
  for (const [i, st] of students.entries()) {
    const [mine] = (
      await json<{ assignments: MyAssignmentView[] }>(
        await s.call("GET", "/me/assignments", { cookie: st.cookie }),
      )
    ).assignments;
    const { attempt } = await json<{ attempt: AttemptView }>(
      await s.call("POST", `/me/assignments/${mine!.id}/attempt`, { cookie: st.cookie, body: {} }),
    );
    attempts.push(attempt.id);
    const answers = answersFor[i];
    if (answers) {
      const res = await s.call("POST", `/me/attempts/${attempt.id}/submit`, {
        cookie: st.cookie,
        body: { answers },
      });
      expect(res.status).toBe(200);
    }
  }
  return { s, c, set, students, attempts, mcq, fill, writing };
}

describe("results and progress", () => {
  it("set results, class overview and student page match the raw rows in the database", async () => {
    const { s, c, set, students } = await classWithResults();

    const raw = await s.db.select().from(schema.attempts).where(eq(schema.attempts.setId, set.id));
    const rawByStudent = new Map(raw.map((r) => [r.studentId, r]));
    // The 3 test accounts in the DB: An 2/3, Binh 0.5/3, Chi not submitted.
    expect(rawByStudent.get(students[0]!.id)).toMatchObject({ score: 2, maxScore: 3 });
    expect(rawByStudent.get(students[1]!.id)).toMatchObject({ score: 0.5, maxScore: 3 });
    expect(rawByStudent.get(students[2]!.id)!.submittedAt).toBeNull();

    const detail = await json<{ assignments: AssignmentView[]; questionStats: QuestionStat[] }>(
      await s.call("GET", `/question-sets/${set.id}`, { cookie: c }),
    );
    for (const a of detail.assignments) {
      const r = rawByStudent.get(a.studentId)!;
      expect(a.attempt?.id).toBe(r.id);
      expect(a.attempt?.score).toBe(r.submittedAt ? r.score : null);
      expect(a.attempt?.scoreTen).toBe(
        r.submittedAt ? toTenPointScale(r.score!, r.maxScore!) : null,
      );
    }
    const an = detail.assignments.find((a) => a.studentId === students[0]!.id)!;
    expect(an).toMatchObject({ status: "submitted", attempt: { pending: 1, scoreTen: 6.75 } });
    const chi = detail.assignments.find((a) => a.studentId === students[2]!.id)!;
    expect(chi).toMatchObject({
      status: "in_progress",
      attempt: { submittedAt: null, pending: 0 },
    });

    // Per question: mcq 1 of 2 right, fill 1 of 2 fully right.
    expect(detail.questionStats.map((q) => [q.answered, q.correct, q.correctRate])).toEqual([
      [2, 1, 0.5],
      [2, 1, 0.5],
      [2, 0, 0], // An's waits for the teacher; Binh left it blank (0)
    ]);

    const overview = await json<{ students: StudentProgressRow[] }>(
      await s.call("GET", "/teacher/results/students", { cookie: c }),
    );
    expect(overview.students).toEqual([
      {
        studentId: students[0]!.id,
        name: "an.6a",
        username: "an.6a",
        assigned: 1,
        submitted: 1,
        averageTen: 6.75,
        overdue: 0,
        toGrade: [
          {
            attemptId: rawByStudent.get(students[0]!.id)!.id,
            title: set.title,
            submittedAt: rawByStudent.get(students[0]!.id)!.submittedAt!.toISOString(),
            answers: 1,
          },
        ],
      },
      {
        studentId: students[1]!.id,
        name: "binh.6a",
        username: "binh.6a",
        assigned: 1,
        submitted: 1,
        averageTen: 1.75,
        overdue: 0,
        toGrade: [],
      },
      {
        studentId: students[2]!.id,
        name: "chi.6a",
        username: "chi.6a",
        assigned: 1,
        submitted: 0,
        averageTen: null,
        overdue: 0,
        toGrade: [],
      },
    ]);

    const page = await json<StudentResultsView>(
      await s.call("GET", `/teacher/results/students/${students[1]!.id}`, { cookie: c }),
    );
    expect(page).toMatchObject({
      student: { id: students[1]!.id, name: "binh.6a" },
      averageTen: 1.75,
      assignments: [{ setId: set.id, status: "graded", attempt: { score: 0.5, maxScore: 3 } }],
    });

    // The student sees the same score in the list.
    const mine = await json<{ assignments: MyAssignmentView[] }>(
      await s.call("GET", "/me/assignments", { cookie: students[1]!.cookie }),
    );
    expect(mine.assignments[0]!.scoreTen).toBe(1.75);
  });

  it("the class overview counts work that is past its due date and not submitted", async () => {
    const { s, c, set, students } = await classWithResults();
    await s.db
      .update(schema.assignments)
      .set({ dueAt: new Date("2026-01-01T00:00:00Z") })
      .where(eq(schema.assignments.setId, set.id));
    const { students: rows } = await json<{ students: StudentProgressRow[] }>(
      await s.call("GET", "/teacher/results/students", { cookie: c }),
    );
    expect(rows.map((r) => [r.studentId, r.overdue])).toEqual([
      [students[0]!.id, 0],
      [students[1]!.id, 0],
      [students[2]!.id, 1],
    ]);
  });

  it("the teacher grades the writing answer; totals and status follow", async () => {
    const { s, c, students, attempts, writing, mcq } = await classWithResults();
    const view = await json<{ attempt: TeacherAttemptView }>(
      await s.call("GET", `/attempts/${attempts[0]}`, { cookie: c }),
    );
    expect(view.attempt).toMatchObject({ studentName: "an.6a", score: 2, maxScore: 3, pending: 1 });
    expect(view.attempt.items[2]).toMatchObject({
      response: { type: "writing", text: "My school is big." },
      points: null,
    });

    const grade = (questionId: string, points: number | null) =>
      s.call("PATCH", `/attempts/${attempts[0]}/answers/${questionId}`, {
        cookie: c,
        body: { points },
      });
    expect((await grade(writing, 2)).status).toBe(400); // more than the question is worth
    const graded = await json<{ attempt: TeacherAttemptView }>(await grade(writing, 0.75));
    expect(graded.attempt).toMatchObject({ score: 2.75, pending: 0, scoreTen: 9.25 });
    const [row] = await s.db
      .select()
      .from(schema.attempts)
      .where(eq(schema.attempts.id, attempts[0]!));
    expect(row).toMatchObject({ score: 2.75, maxScore: 3 });

    // The student's result and list now show the graded score.
    const st = students[0]!;
    const mine = await json<{ assignments: MyAssignmentView[] }>(
      await s.call("GET", "/me/assignments", { cookie: st.cookie }),
    );
    expect(mine.assignments[0]).toMatchObject({ status: "graded", scoreTen: 9.25 });
    const result = await json<{ attempt: AttemptView }>(
      await s.call("GET", `/me/attempts/${attempts[0]}`, { cookie: st.cookie }),
    );
    expect(result.attempt.result).toMatchObject({ score: 2.75, pending: 0 });

    // A teacher can also correct an automatic score, and clear it again.
    expect((await json<{ attempt: TeacherAttemptView }>(await grade(mcq, 0))).attempt.score).toBe(
      1.75,
    );
    expect(
      (await json<{ attempt: TeacherAttemptView }>(await grade(mcq, null))).attempt.score,
    ).toBe(2.75);

    // Not submitted yet: nothing to grade.
    expect(
      (
        await s.call("PATCH", `/attempts/${attempts[2]}/answers/${mcq}`, {
          cookie: c,
          body: { points: 1 },
        })
      ).status,
    ).toBe(409);
  });
});
