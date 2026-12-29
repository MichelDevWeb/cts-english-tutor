import { schema } from "@cts/db";
import { questions as sampleQuestions } from "@cts/shared/fixtures";
import type { AssignmentView, MyAssignmentView, QuestionSetView, QuestionView } from "@cts/shared";
import { eq } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import { setupQuestionBank as setup } from "./test/question-bank";

const json = async <T>(res: Response) => (await res.json()) as T;

describe("question bank", () => {
  it("stores each of the 11 types, with a summary and the unit's grade", async () => {
    const s = await setup();
    for (const [i, q] of sampleQuestions.entries()) {
      const v = await s.question(s.teacherA.cookie, i, false);
      expect(v).toMatchObject({ type: q.type, status: "draft", unitNumber: 1, gradeLevel: 6 });
      expect(v.question).toEqual(q);
      expect(v.summary.length).toBeGreaterThan(0);
    }
    const [row] = await s.db.select().from(schema.questions).limit(1);
    expect(row!.answer).toEqual({ answerIndex: 1 });
  });

  it("links grammar points by code", async () => {
    const s = await setup();
    await s.db
      .insert(schema.grammarPoints)
      .values({ code: "present_simple", name: "Present simple", levelMin: 3, levelMax: 12 });
    const q = await s.question(s.teacherA.cookie, 0, false);
    const links = await s.db
      .select()
      .from(schema.questionGrammarPoints)
      .where(eq(schema.questionGrammarPoints.questionId, q.id));
    expect(links).toHaveLength(1);
  });

  it("filters by type, difficulty, status and grade", async () => {
    const s = await setup();
    const c = s.teacherA.cookie;
    await s.question(c, 0);
    await s.question(c, 1, false);
    const list = async (query: string) =>
      (
        await json<{ questions: QuestionView[] }>(
          await s.call("GET", `/questions?${query}`, { cookie: c }),
        )
      ).questions.map((q) => q.type);
    expect(await list("type=mcq")).toEqual(["mcq"]);
    expect(await list("status=approved")).toEqual(["mcq"]);
    expect((await list("gradeLevel=6")).sort()).toEqual(["fill_blank", "mcq"]);
    expect(await list("gradeLevel=7")).toEqual([]);
    expect(await list("difficulty=van_dung")).toEqual([]);
    expect((await s.call("GET", "/questions?type=matching", { cookie: c })).status).toBe(400);
  });

  it("rejects an invalid question", async () => {
    const s = await setup();
    const bad = { ...sampleQuestions[0], answerIndex: 9 };
    const res = await s.call("POST", "/questions", {
      cookie: s.teacherA.cookie,
      body: { question: bad },
    });
    expect(res.status).toBe(400);
  });
});

describe("sets and assignments", () => {
  it("gives one set to 3 students; each sees it in Hôm nay", async () => {
    const s = await setup();
    const c = s.teacherA.cookie;
    const qs = [await s.question(c, 0), await s.question(c, 1), await s.question(c, 2)];
    const res = await s.set(
      c,
      qs.map((q) => q.id),
    );
    expect(res.status).toBe(201);
    const { set } = await json<{ set: QuestionSetView }>(res);
    expect(set.questionCount).toBe(3);

    const students = [
      await s.student(c, "an.6a"),
      await s.student(c, "binh.6a"),
      await s.student(c, "chi.6a"),
    ];
    const dueAt = "2026-12-31T17:00:00.000Z";
    const given = await s.call("POST", `/question-sets/${set.id}/assignments`, {
      cookie: c,
      body: { studentIds: students.map((x) => x.id), dueAt },
    });
    expect(given.status).toBe(201);
    expect((await json<{ assignments: AssignmentView[] }>(given)).assignments).toHaveLength(3);

    for (const st of students) {
      const mine = await json<{ assignments: MyAssignmentView[] }>(
        await s.call("GET", "/me/assignments", { cookie: st.cookie }),
      );
      expect(mine.assignments).toEqual([
        {
          id: expect.any(String),
          title: "Unit 1 - Luyện tập",
          questionCount: 3,
          dueAt,
          status: "assigned",
          skill: "grammar",
          answered: 0,
          scoreTen: null,
        },
      ]);
    }

    // Giving it again does not duplicate.
    await s.call("POST", `/question-sets/${set.id}/assignments`, {
      cookie: c,
      body: { studentIds: [students[0]!.id], dueAt: null },
    });
    const detail = await json<{ assignments: AssignmentView[]; questions: QuestionView[] }>(
      await s.call("GET", `/question-sets/${set.id}`, { cookie: c }),
    );
    expect(detail.assignments).toHaveLength(3);
    expect(detail.questions.map((q) => q.id)).toEqual(qs.map((q) => q.id));
  });

  it("only approved questions go into a set", async () => {
    const s = await setup();
    const draft = await s.question(s.teacherA.cookie, 0, false);
    const res = await s.set(s.teacherA.cookie, [draft.id]);
    expect(res.status).toBe(409);
    expect(
      (
        await s.call("POST", "/question-sets", {
          cookie: s.teacherA.cookie,
          body: { title: "x", questionIds: [draft.id, draft.id] },
        })
      ).status,
    ).toBe(400);
  });

  it("students never see a set whose content is not approved", async () => {
    const s = await setup();
    const c = s.teacherA.cookie;
    const q = await s.question(c, 0);
    const { set } = await json<{ set: QuestionSetView }>(await s.set(c, [q.id]));
    const st = await s.student(c, "an.6a");
    await s.call("POST", `/question-sets/${set.id}/assignments`, {
      cookie: c,
      body: { studentIds: [st.id], dueAt: null },
    });
    const [row] = await s.db
      .select()
      .from(schema.questionSets)
      .where(eq(schema.questionSets.id, set.id));
    await s.db
      .update(schema.contentItems)
      .set({ status: "draft" })
      .where(eq(schema.contentItems.id, row!.contentItemId));
    const mine = await json<{ assignments: unknown[] }>(
      await s.call("GET", "/me/assignments", { cookie: st.cookie }),
    );
    expect(mine.assignments).toEqual([]);
    const again = await s.call("POST", `/question-sets/${set.id}/assignments`, {
      cookie: c,
      body: { studentIds: [st.id], dueAt: null },
    });
    expect(again.status).toBe(409);
  });

  it("stays under D1's 100-parameter limit for a large set and class", async () => {
    const s = await setup();
    const ids: string[] = [];
    for (let i = 0; i < 30; i++) ids.push((await s.question(s.teacherA.cookie, i % 9)).id);
    const res = await s.set(s.teacherA.cookie, ids);
    expect(res.status).toBe(201);
    const { set } = await json<{ set: QuestionSetView }>(res);
    expect(set.questionCount).toBe(30);
    const studentIds: string[] = [];
    for (let i = 0; i < 15; i++) {
      const r = await s.call("POST", "/teacher/students", {
        cookie: s.teacherA.cookie,
        body: { name: `HS ${i}`, username: `hs${i}`, password: "hocsinh-123", gradeLevel: 6 },
      });
      studentIds.push((await json<{ id: string }>(r)).id);
    }
    const assigned = await s.call("POST", `/question-sets/${set.id}/assignments`, {
      cookie: s.teacherA.cookie,
      body: { studentIds, dueAt: null },
    });
    expect(assigned.status).toBe(201);
    expect((await json<{ assignments: AssignmentView[] }>(assigned)).assignments).toHaveLength(15);
  });

  it("validates the due date", async () => {
    const s = await setup();
    const q = await s.question(s.teacherA.cookie, 0);
    const { set } = await json<{ set: QuestionSetView }>(await s.set(s.teacherA.cookie, [q.id]));
    const st = await s.student(s.teacherA.cookie, "an.6a");
    const res = await s.call("POST", `/question-sets/${set.id}/assignments`, {
      cookie: s.teacherA.cookie,
      body: { studentIds: [st.id], dueAt: "next friday" },
    });
    expect(res.status).toBe(400);
  });
});
