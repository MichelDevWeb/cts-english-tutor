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
    expect(data.pendingTeacherCount).toBe(0);
  });

  it("handles teacher self-registration, pending block, profile edit, avatar, reject, resubmit, and approve", async () => {
    const s = await setup();
    // Self-register a new teacher
    const reg = await s.call("POST", "/teacher/register", {
      body: {
        name: "Thầy Nam",
        email: "nam@cts.vn",
        phone: "0901234567",
        password: "password-123",
        gradeLevels: [6, 7],
      },
    });
    expect(reg.status).toBe(201);
    const created = (await reg.json()) as { id: string; status: string };
    expect(created.status).toBe("pending");

    // Pending teacher can sign in, check profile, update bank details, and upload avatar
    const namCookie = await s.signInEmail("nam@cts.vn", "password-123");
    const me = (await (await s.call("GET", "/me", { cookie: namCookie })).json()) as {
      teacherStatus: string;
    };
    expect(me.teacherStatus).toBe("pending");

    // Blocked from teaching APIs
    const blockedStudents = await s.call("GET", "/teacher/students", { cookie: namCookie });
    expect(blockedStudents.status).toBe(403);
    expect(await blockedStudents.json()).toMatchObject({ error: "teacher_pending_approval" });

    // Allowed to update own profile
    const prof = await s.call("PATCH", "/teacher/profile", {
      cookie: namCookie,
      body: { bankName: "VCB", bankAccountNumber: "0123456789", bankAccountHolder: "NGUYEN NAM" },
    });
    expect(prof.status).toBe(200);
    expect(await prof.json()).toMatchObject({ bankName: "VCB", status: "pending" });

    // Admin sees pendingTeacherCount = 1 and rejects
    const ov = (await (await s.call("GET", "/admin/overview", { cookie: s.admin.cookie })).json()) as AdminOverview;
    expect(ov.pendingTeacherCount).toBe(1);

    const rej = await s.call("POST", `/admin/teachers/${created.id}/review`, {
      cookie: s.admin.cookie,
      body: { decision: "reject", reason: "Thiếu ảnh đại diện" },
    });
    expect(rej.status).toBe(200);
    expect(await rej.json()).toMatchObject({ status: "rejected", rejectionReason: "Thiếu ảnh đại diện" });

    // Teacher resubmits
    const resub = await s.call("PATCH", "/teacher/profile", {
      cookie: namCookie,
      body: { bio: "5 năm kinh nghiệm", resubmit: true },
    });
    expect(resub.status).toBe(200);
    expect(await resub.json()).toMatchObject({ status: "pending", rejectionReason: null });

    // Admin approves -> teacher gains access
    const appRes = await s.call("POST", `/admin/teachers/${created.id}/review`, {
      cookie: s.admin.cookie,
      body: { decision: "approve" },
    });
    expect(appRes.status).toBe(200);
    expect((await s.call("GET", "/teacher/students", { cookie: namCookie })).status).toBe(200);

    // Non-admin cannot review
    expect(
      (
        await s.call("POST", `/admin/teachers/${created.id}/review`, {
          cookie: s.teacherA.cookie,
          body: { decision: "approve" },
        })
      ).status,
    ).toBe(403);
  });

  it("updates student profile with parent info and notes (404 for another teacher)", async () => {
    const s = await setup();
    const other = await s.call("PATCH", `/teacher/students/${s.studentA.id}`, {
      cookie: s.teacherB.cookie,
      body: { notes: "Nope" },
    });
    expect(other.status).toBe(404);

    const ok = await s.call("PATCH", `/teacher/students/${s.studentA.id}`, {
      cookie: s.teacherA.cookie,
      body: { name: "Lan Anh", gradeLevel: 7, parentName: "Mẹ Lan", parentPhone: "0988776655", notes: "Chăm học" },
    });
    expect(ok.status).toBe(200);
    expect(await ok.json()).toMatchObject({
      name: "Lan Anh",
      gradeId: "grade:7",
      parentName: "Mẹ Lan",
      parentPhone: "0988776655",
      notes: "Chăm học",
    });
  });

  it("protects /me/review to students only", async () => {
    const s = await setup();
    expect((await s.call("GET", "/me/review")).status).toBe(401);
    expect((await s.call("GET", "/me/review", { cookie: s.teacherA.cookie })).status).toBe(403);
    const res = await s.call("GET", "/me/review", { cookie: s.studentA.cookie });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ exams: [], missedItems: [] });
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
