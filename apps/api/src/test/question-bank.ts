import { questions as sampleQuestions } from "@cts/shared/fixtures";
import type { QuestionView } from "@cts/shared";
import { expect } from "vitest";
import { seedUnits } from "./documents";
import { createHarness, PASSWORD } from "./harness";

/** Harness with an admin, two teachers, Units, and helpers to add students, questions and sets. */
export async function setupQuestionBank() {
  const h = await createHarness();
  const admin = await h.staff("admin", "admin@example.com");
  const teacherA = await h.staff("teacher", "a@example.com");
  const teacherB = await h.staff("teacher", "b@example.com");
  const units = await seedUnits(h);

  async function student(teacherCookie: string, username: string) {
    const res = await h.call("POST", "/teacher/students", {
      cookie: teacherCookie,
      body: { name: username, username, password: PASSWORD, gradeLevel: 6 },
    });
    const { id } = (await res.json()) as { id: string };
    return { id, cookie: await h.signInUsername(username) };
  }

  async function question(cookie: string, i = 0, approve = true) {
    const res = await h.call("POST", "/questions", {
      cookie,
      body: { question: sampleQuestions[i], unitId: units.unit6a.id },
    });
    expect(res.status).toBe(201);
    const { question: q } = (await res.json()) as { question: QuestionView };
    if (approve) {
      const ok = await h.call("PATCH", `/questions/${q.id}`, {
        cookie,
        body: { status: "approved" },
      });
      expect(ok.status).toBe(200);
    }
    return q;
  }

  async function set(cookie: string, questionIds: string[], title = "Unit 1 - Luyện tập") {
    const res = await h.call("POST", "/question-sets", {
      cookie,
      body: { title, questionIds, unitId: units.unit6a.id },
    });
    return res;
  }

  return { ...h, admin, teacherA, teacherB, units, student, question, set };
}
