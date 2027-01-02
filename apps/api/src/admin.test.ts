import { schema } from "@cts/db";
import type { AdminOverview, CurriculumOverview, InviteSummary, TeacherSummary } from "@cts/shared";
import { describe, expect, it } from "vitest";
import { createHarness, PASSWORD } from "./test/harness";

async function setup() {
  const h = await createHarness();
  const admin = await h.staff("admin", "admin@example.com");
  const teacherA = await h.staff("teacher", "a@example.com");
  const teacherB = await h.staff("teacher", "b@example.com");
  const res = await h.call("POST", "/teacher/students", {
    cookie: teacherA.cookie,
    body: { name: "Lan", username: "lan.6a", password: PASSWORD, gradeLevel: 6 },
  });
  expect(res.status).toBe(201);
  const studentA = (await res.json()) as { id: string };
  const studentACookie = await h.signInUsername("lan.6a");
  return { ...h, admin, teacherA, teacherB, studentA: { ...studentA, cookie: studentACookie } };
}

describe("admin routes & access control", () => {
  it("blocks anonymous, student, and teacher requests to /admin/*", async () => {
    const s = await setup();
    const routes = [
      ["GET", "/admin/overview", undefined],
      ["GET", "/admin/teachers", undefined],
      ["PATCH", `/admin/teachers/${s.teacherA.id}`, { name: "New Name" }],
    ] as const;
    for (const [method, path, body] of routes) {
      expect((await s.call(method, path, { body })).status, `anon ${method} ${path}`).toBe(401);
      expect(
        (await s.call(method, path, { cookie: s.studentA.cookie, body })).status,
        `student ${method} ${path}`,
      ).toBe(403);
      expect(
        (await s.call(method, path, { cookie: s.teacherA.cookie, body })).status,
        `teacher ${method} ${path}`,
      ).toBe(403);
    }
  });

  it("lists teachers with student counts", async () => {
    const s = await setup();
    const res = await s.call("GET", "/admin/teachers", { cookie: s.admin.cookie });
    expect(res.status).toBe(200);
    const { teachers } = (await res.json()) as { teachers: TeacherSummary[] };
    expect(teachers).toHaveLength(2);
    const a = teachers.find((t) => t.id === s.teacherA.id);
    const b = teachers.find((t) => t.id === s.teacherB.id);
    expect(a?.studentCount).toBe(1);
    expect(b?.studentCount).toBe(0);
  });

  it("updates teacher name and resets password so they can sign in with the new one", async () => {
    const s = await setup();
    const res = await s.call("PATCH", `/admin/teachers/${s.teacherB.id}`, {
      cookie: s.admin.cookie,
      body: { name: "Cô Bình", password: "new-password-123" },
    });
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({
      id: s.teacherB.id,
      name: "Cô Bình",
      email: "b@example.com",
    });

    const oldLogin = await s.call("POST", "/auth/sign-in/email", {
      body: { email: "b@example.com", password: PASSWORD },
    });
    expect(oldLogin.status).toBe(401);
    const newLogin = await s.call("POST", "/auth/sign-in/email", {
      body: { email: "b@example.com", password: "new-password-123" },
    });
    expect(newLogin.status).toBe(200);

    // Non-teacher / unknown ID returns 404.
    expect(
      (
        await s.call("PATCH", `/admin/teachers/${s.studentA.id}`, {
          cookie: s.admin.cookie,
          body: { name: "Nope" },
        })
      ).status,
    ).toBe(404);
    expect(
      (
        await s.call("PATCH", "/admin/teachers/missing-id", {
          cookie: s.admin.cookie,
          body: { name: "Nope" },
        })
      ).status,
    ).toBe(404);
  });

  it("returns admin overview with counts, AI spend, and tuition totals", async () => {
    const s = await setup();
    await s.db.insert(schema.aiUsage).values({
      userId: s.teacherA.id,
      model: "claude-opus-5-5",
      inputTokens: 100,
      outputTokens: 50,
      costMicroUsd: 250_000,
    });
    await s.db.insert(schema.aiJobs).values([
      { ownerId: s.teacherA.id, type: "sample", input: {}, status: "running" },
      { ownerId: s.teacherA.id, type: "sample", input: {}, status: "failed" },
    ]);

    const res = await s.call("GET", "/admin/overview", { cookie: s.admin.cookie });
    expect(res.status).toBe(200);
    const data = (await res.json()) as AdminOverview;
    expect(data.teacherCount).toBe(2);
    expect(data.studentCount).toBe(1);
    expect(data.activeJobCount).toBe(1);
    expect(data.failedJobCount).toBe(1);
    expect(data.aiCostTodayMicroUsd).toBe(250_000);
    expect(data.aiCostMonthMicroUsd).toBe(250_000);
    expect(data.aiDailyCapUsd).toBe(5);
  });
});

describe("teacher invites & curriculum overview", () => {
  it("lists only own invites for teachers and all for admins", async () => {
    const s = await setup();
    await s.call("POST", "/teacher/invites", {
      cookie: s.teacherA.cookie,
      body: { gradeLevel: 6 },
    });
    await s.call("POST", "/teacher/invites", {
      cookie: s.teacherB.cookie,
      body: { gradeLevel: 9 },
    });

    expect((await s.call("GET", "/teacher/invites")).status).toBe(401);
    expect((await s.call("GET", "/teacher/invites", { cookie: s.studentA.cookie })).status).toBe(
      403,
    );

    const mine = (await (
      await s.call("GET", "/teacher/invites", { cookie: s.teacherA.cookie })
    ).json()) as { invites: InviteSummary[] };
    expect(mine.invites).toHaveLength(1);
    expect(mine.invites[0]?.gradeLevel).toBe(6);

    const all = (await (
      await s.call("GET", "/teacher/invites", { cookie: s.admin.cookie })
    ).json()) as { invites: InviteSummary[] };
    expect(all.invites).toHaveLength(2);
  });

  it("serves curriculum overview to teachers and admins only", async () => {
    const s = await setup();
    expect((await s.call("GET", "/curriculum/overview")).status).toBe(401);
    expect(
      (await s.call("GET", "/curriculum/overview", { cookie: s.studentA.cookie })).status,
    ).toBe(403);

    const res = await s.call("GET", "/curriculum/overview", { cookie: s.teacherA.cookie });
    expect(res.status).toBe(200);
    const data = (await res.json()) as CurriculumOverview;
    expect(data.grades.length).toBeGreaterThan(0);
  });
});
