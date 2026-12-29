import { schema } from "@cts/db";
import { describe, expect, it } from "vitest";
import { hashPassword, verifyPassword } from "./auth/password";
import { fileMeta, pdfBytes, putFile, uploadDocument } from "./test/documents";
import { createHarness, PASSWORD } from "./test/harness";
import { setupQuestionBank } from "./test/question-bank";
import { questions as sampleQuestions } from "@cts/shared/fixtures";
import type { QuestionSetView } from "@cts/shared";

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

  const [draft] = await h.db
    .insert(schema.contentItems)
    .values({ ownerId: teacherA.id, type: "grammar_sheet", title: "Draft", status: "draft" })
    .returning();
  const [approved] = await h.db
    .insert(schema.contentItems)
    .values({ ownerId: teacherA.id, type: "grammar_sheet", title: "OK", status: "approved" })
    .returning();
  const [approvedB] = await h.db
    .insert(schema.contentItems)
    .values({ ownerId: teacherB.id, type: "grammar_sheet", title: "B", status: "approved" })
    .returning();

  return {
    ...h,
    admin,
    teacherA,
    teacherB,
    studentA: { ...studentA, cookie: studentACookie },
    draft: draft!,
    approved: approved!,
    approvedB: approvedB!,
  };
}

describe("authentication", () => {
  it("rejects anonymous requests to protected routes", async () => {
    const { call } = await createHarness();
    for (const [method, path] of [
      ["GET", "/me"],
      ["GET", "/teacher/students"],
      ["POST", "/teacher/students"],
      ["POST", "/teacher/invites"],
      ["POST", "/admin/teachers"],
      ["GET", "/content/x"],
      ["GET", "/documents"],
      ["POST", "/documents"],
      ["POST", "/documents/uploads"],
      ["GET", "/documents/x"],
      ["GET", "/documents/x/files/0"],
      ["POST", "/documents/x/extract"],
      ["GET", "/documents/x/extraction"],
      ["GET", "/curriculum/units?gradeLevel=6"],
    ] as const) {
      expect(
        (await call(method, path, method === "POST" ? { body: {} } : {})).status,
        `${method} ${path}`,
      ).toBe(401);
    }
  });

  it("does not allow public sign-up", async () => {
    const { call } = await createHarness();
    const res = await call("POST", "/auth/sign-up/email", {
      body: { name: "x", email: "x@example.com", password: PASSWORD },
    });
    expect(res.status).toBeGreaterThanOrEqual(400);
  });

  it("rejects a wrong password", async () => {
    const h = await createHarness();
    await h.staff("teacher", "t@example.com");
    const res = await h.call("POST", "/auth/sign-in/email", {
      body: { email: "t@example.com", password: "wrong-password" },
    });
    expect(res.status).toBe(401);
  });

  it("hashes passwords with PBKDF2 and verifies them", async () => {
    const hash = await hashPassword("mật khẩu 123");
    expect(hash).toMatch(/^pbkdf2\$100000\$/);
    expect(await verifyPassword({ hash, password: "mật khẩu 123" })).toBe(true);
    expect(await verifyPassword({ hash, password: "mat khau 123" })).toBe(false);
  });

  it("reports the signed-in user and role", async () => {
    const s = await setup();
    const me = await (await s.call("GET", "/me", { cookie: s.studentA.cookie })).json();
    expect(me).toMatchObject({ role: "student", username: "lan.6a" });
  });
});

describe("students never see drafts", () => {
  it("hides a draft from the teacher's own student", async () => {
    const s = await setup();
    const res = await s.call("GET", `/content/${s.draft.id}`, { cookie: s.studentA.cookie });
    expect(res.status).toBe(404);
  });

  it("shows approved content from the student's own teacher", async () => {
    const s = await setup();
    const res = await s.call("GET", `/content/${s.approved.id}`, { cookie: s.studentA.cookie });
    expect(res.status).toBe(200);
  });

  it("hides approved content from another teacher", async () => {
    const s = await setup();
    const res = await s.call("GET", `/content/${s.approvedB.id}`, { cookie: s.studentA.cookie });
    expect(res.status).toBe(404);
  });
});

describe("teachers only see their own data", () => {
  it("teacher B cannot read teacher A's content", async () => {
    const s = await setup();
    const res = await s.call("GET", `/content/${s.draft.id}`, { cookie: s.teacherB.cookie });
    expect(res.status).toBe(404);
    const own = await s.call("GET", `/content/${s.draft.id}`, { cookie: s.teacherA.cookie });
    expect(own.status).toBe(200);
  });

  it("teacher B cannot list or read teacher A's students", async () => {
    const s = await setup();
    const list = (await (
      await s.call("GET", "/teacher/students", { cookie: s.teacherB.cookie })
    ).json()) as { students: unknown[] };
    expect(list.students).toHaveLength(0);
    const one = await s.call("GET", `/teacher/students/${s.studentA.id}`, {
      cookie: s.teacherB.cookie,
    });
    expect(one.status).toBe(404);

    const mine = (await (
      await s.call("GET", "/teacher/students", { cookie: s.teacherA.cookie })
    ).json()) as { students: { id: string }[] };
    expect(mine.students.map((x) => x.id)).toEqual([s.studentA.id]);
  });

  it("admin can read everything", async () => {
    const s = await setup();
    expect((await s.call("GET", `/content/${s.draft.id}`, { cookie: s.admin.cookie })).status).toBe(
      200,
    );
    expect(
      (await s.call("GET", `/teacher/students/${s.studentA.id}`, { cookie: s.admin.cookie }))
        .status,
    ).toBe(200);
  });
});

describe("role checks", () => {
  it("students cannot create students, invites or teachers", async () => {
    const s = await setup();
    const c = s.studentA.cookie;
    const body = { name: "x", username: "xyz", password: PASSWORD, gradeLevel: 6 };
    expect((await s.call("POST", "/teacher/students", { cookie: c, body })).status).toBe(403);
    expect(
      (await s.call("POST", "/teacher/invites", { cookie: c, body: { gradeLevel: 6 } })).status,
    ).toBe(403);
    expect(
      (
        await s.call("POST", "/admin/teachers", {
          cookie: c,
          body: { name: "x", email: "x@example.com", password: PASSWORD },
        })
      ).status,
    ).toBe(403);
  });

  it("teachers cannot create teachers; admins can", async () => {
    const s = await setup();
    const body = { name: "C", email: "c@example.com", password: PASSWORD };
    expect(
      (await s.call("POST", "/admin/teachers", { cookie: s.teacherA.cookie, body })).status,
    ).toBe(403);
    expect((await s.call("POST", "/admin/teachers", { cookie: s.admin.cookie, body })).status).toBe(
      201,
    );
    await s.signInEmail("c@example.com");
  });

  it("users cannot set their own role", async () => {
    const s = await setup();
    const res = await s.call("POST", "/auth/update-user", {
      cookie: s.studentA.cookie,
      body: { role: "admin" },
    });
    expect(res.status).toBeGreaterThanOrEqual(400);
    const me = (await (await s.call("GET", "/me", { cookie: s.studentA.cookie })).json()) as {
      role: string;
    };
    expect(me.role).toBe("student");
  });
});

describe("input validation", () => {
  it("rejects a bad student body with 400", async () => {
    const s = await setup();
    const res = await s.call("POST", "/teacher/students", {
      cookie: s.teacherA.cookie,
      body: { name: "", username: "A B", password: "short", gradeLevel: 13 },
    });
    expect(res.status).toBe(400);
  });

  it("rejects a duplicate username with 409", async () => {
    const s = await setup();
    const res = await s.call("POST", "/teacher/students", {
      cookie: s.teacherB.cookie,
      body: { name: "Lan 2", username: "lan.6a", password: PASSWORD, gradeLevel: 6 },
    });
    expect(res.status).toBe(409);
  });
});

describe("invite codes", () => {
  it("links the new student to the inviting teacher, once", async () => {
    const s = await setup();
    const inv = (await (
      await s.call("POST", "/teacher/invites", {
        cookie: s.teacherB.cookie,
        body: { gradeLevel: 9 },
      })
    ).json()) as { code: string };
    expect(inv.code).toMatch(/^[A-Z2-9]{8}$/);

    const body = { code: inv.code, name: "Minh", username: "minh9", password: PASSWORD };
    expect((await s.call("POST", "/invites/redeem", { body })).status).toBe(201);
    expect(
      (await s.call("POST", "/invites/redeem", { body: { ...body, username: "minh9b" } })).status,
    ).toBe(404);

    const cookie = await s.signInUsername("minh9");
    expect((await s.call("GET", `/content/${s.approvedB.id}`, { cookie })).status).toBe(200);
    expect((await s.call("GET", `/content/${s.approved.id}`, { cookie })).status).toBe(404);
  });

  it("frees the code if sign-up fails", async () => {
    const s = await setup();
    const { code } = (await (
      await s.call("POST", "/teacher/invites", {
        cookie: s.teacherA.cookie,
        body: { gradeLevel: 3 },
      })
    ).json()) as { code: string };
    const taken = { code, name: "X", username: "lan.6a", password: PASSWORD };
    expect((await s.call("POST", "/invites/redeem", { body: taken })).status).toBe(409);
    const ok = { ...taken, username: "new.one" };
    expect((await s.call("POST", "/invites/redeem", { body: ok })).status).toBe(201);
  });

  it("rejects an unknown code", async () => {
    const s = await setup();
    const res = await s.call("POST", "/invites/redeem", {
      body: { code: "ZZZZZZZZ", name: "X", username: "xyz", password: PASSWORD },
    });
    expect(res.status).toBe(404);
  });
});

describe("CORS", () => {
  it("allows credentials only for trusted origins", async () => {
    const { app } = await createHarness();
    const env = { TRUSTED_ORIGINS: "http://localhost:8081" };
    const ok = await app.request(
      "http://localhost:8787/api/health",
      {
        method: "OPTIONS",
        headers: { origin: "http://localhost:8081", "access-control-request-method": "GET" },
      },
      env,
    );
    expect(ok.headers.get("access-control-allow-origin")).toBe("http://localhost:8081");
    expect(ok.headers.get("access-control-allow-credentials")).toBe("true");
    const bad = await app.request(
      "http://localhost:8787/api/health",
      {
        method: "OPTIONS",
        headers: { origin: "https://evil.example", "access-control-request-method": "GET" },
      },
      env,
    );
    expect(bad.headers.get("access-control-allow-origin")).toBeNull();
  });
});

describe("AI jobs", () => {
  const body = { grammarPoint: "present perfect", grade: 8 };

  it("a teacher queues a sample job and reads its status", async () => {
    const s = await setup();
    const res = await s.call("POST", "/jobs/sample", { cookie: s.teacherA.cookie, body });
    expect(res.status).toBe(202);
    const { job } = (await res.json()) as { job: { id: string; status: string } };
    expect(job.status).toBe("queued");
    expect(s.queued).toEqual([{ jobId: job.id }]);

    const got = await s.call("GET", `/jobs/${job.id}`, { cookie: s.teacherA.cookie });
    expect(got.status).toBe(200);
    const list = await s.call("GET", "/jobs", { cookie: s.teacherA.cookie });
    expect(((await list.json()) as { jobs: unknown[] }).jobs).toHaveLength(1);
  });

  it("another teacher gets 404 and an empty list; admin sees the job", async () => {
    const s = await setup();
    const res = await s.call("POST", "/jobs/sample", { cookie: s.teacherA.cookie, body });
    const { job } = (await res.json()) as { job: { id: string } };

    expect((await s.call("GET", `/jobs/${job.id}`, { cookie: s.teacherB.cookie })).status).toBe(
      404,
    );
    const list = await s.call("GET", "/jobs", { cookie: s.teacherB.cookie });
    expect(((await list.json()) as { jobs: unknown[] }).jobs).toHaveLength(0);
    expect((await s.call("GET", `/jobs/${job.id}`, { cookie: s.admin.cookie })).status).toBe(200);
  });

  it("students and anonymous users cannot create or read jobs", async () => {
    const s = await setup();
    const res = await s.call("POST", "/jobs/sample", { cookie: s.teacherA.cookie, body });
    const { job } = (await res.json()) as { job: { id: string } };
    const c = s.studentA.cookie;
    expect((await s.call("POST", "/jobs/sample", { cookie: c, body })).status).toBe(403);
    expect((await s.call("GET", "/jobs", { cookie: c })).status).toBe(403);
    expect((await s.call("GET", `/jobs/${job.id}`, { cookie: c })).status).toBe(403);
    expect((await s.call("POST", "/jobs/sample", { body })).status).toBe(401);
    expect(s.queued).toHaveLength(1);
  });

  it("validates the body", async () => {
    const s = await setup();
    const bad = await s.call("POST", "/jobs/sample", {
      cookie: s.teacherA.cookie,
      body: { grammarPoint: "", grade: 13 },
    });
    expect(bad.status).toBe(400);
    expect(s.queued).toHaveLength(0);
  });
});

describe("documents", () => {
  it("another teacher gets 404 and an empty list; admin sees the document", async () => {
    const s = await setup();
    const doc = await uploadDocument(s, s.teacherA.cookie, [pdfBytes("a")]);
    const b = s.teacherB.cookie;
    expect((await s.call("GET", `/documents/${doc.id}`, { cookie: b })).status).toBe(404);
    expect((await s.call("GET", `/documents/${doc.id}/files/0`, { cookie: b })).status).toBe(404);
    const list = await s.call("GET", "/documents", { cookie: b });
    expect(((await list.json()) as { documents: unknown[] }).documents).toHaveLength(0);
    expect((await s.call("GET", `/documents/${doc.id}`, { cookie: s.admin.cookie })).status).toBe(
      200,
    );
  });

  it("students cannot use the library or the Unit picker", async () => {
    const s = await setup();
    const doc = await uploadDocument(s, s.teacherA.cookie, [pdfBytes("a")]);
    const c = s.studentA.cookie;
    const body = { title: "x", kind: "pdf", gradeLevel: 6, files: [await fileMeta(pdfBytes("b"))] };
    expect((await s.call("POST", "/documents/uploads", { cookie: c, body })).status).toBe(403);
    expect((await s.call("GET", "/documents", { cookie: c })).status).toBe(403);
    expect((await s.call("GET", `/documents/${doc.id}`, { cookie: c })).status).toBe(403);
    expect((await s.call("GET", `/documents/${doc.id}/files/0`, { cookie: c })).status).toBe(403);
    expect((await s.call("POST", `/documents/${doc.id}/extract`, { cookie: c })).status).toBe(403);
    expect((await s.call("GET", `/documents/${doc.id}/extraction`, { cookie: c })).status).toBe(
      403,
    );
    expect((await s.call("GET", "/curriculum/units?gradeLevel=6", { cookie: c })).status).toBe(403);
  });

  it("another teacher cannot start or watch extraction (404, nothing queued)", async () => {
    const s = await setup();
    const doc = await uploadDocument(s, s.teacherA.cookie, [pdfBytes("a")]);
    const b = s.teacherB.cookie;
    expect((await s.call("POST", `/documents/${doc.id}/extract`, { cookie: b })).status).toBe(404);
    expect((await s.call("GET", `/documents/${doc.id}/extraction`, { cookie: b })).status).toBe(
      404,
    );
    expect(s.queued).toHaveLength(0);
  });

  it("a teacher cannot complete another teacher's upload", async () => {
    const s = await setup();
    const bytes = pdfBytes("mine");
    const body = { title: "x", kind: "pdf", gradeLevel: 6, files: [await fileMeta(bytes)] };
    const planRes = await s.call("POST", "/documents/uploads", { cookie: s.teacherA.cookie, body });
    const plan = (await planRes.json()) as { uploadId: string; uploads: { url: string }[] };
    expect((await putFile(s, plan.uploads[0]!.url, bytes)).status).toBe(204);
    const stolen = await s.call("POST", "/documents", {
      cookie: s.teacherB.cookie,
      body: { ...body, uploadId: plan.uploadId },
    });
    expect(stolen.status).toBe(409);
    const list = await s.call("GET", "/documents", { cookie: s.teacherB.cookie });
    expect(((await list.json()) as { documents: unknown[] }).documents).toHaveLength(0);
  });

  it("an upload URL without a valid token is refused", async () => {
    const s = await setup();
    expect((await putFile(s, "/api/uploads/not-a-token", pdfBytes("x"))).status).toBe(403);
    expect(s.files.objects.size).toBe(0);
  });
});

const json = async <T>(res: Response) => (await res.json()) as T;

describe("question bank access", () => {
  it("another teacher gets 404 for questions, sets and students; admin sees them", async () => {
    const s = await setupQuestionBank();
    const a = s.teacherA.cookie;
    const b = s.teacherB.cookie;
    const q = await s.question(a, 0);
    const { set } = await json<{ set: QuestionSetView }>(await s.set(a, [q.id]));
    const studentA = await s.student(a, "an.6a");
    const studentB = await s.student(b, "binh.6b");

    expect((await s.call("GET", `/questions/${q.id}`, { cookie: b })).status).toBe(404);
    expect(
      (await s.call("PATCH", `/questions/${q.id}`, { cookie: b, body: { status: "archived" } }))
        .status,
    ).toBe(404);
    expect(
      (await json<{ questions: unknown[] }>(await s.call("GET", "/questions", { cookie: b })))
        .questions,
    ).toEqual([]);
    expect((await s.set(b, [q.id])).status).toBe(404);
    expect((await s.call("GET", `/question-sets/${set.id}`, { cookie: b })).status).toBe(404);
    expect(
      (await json<{ sets: unknown[] }>(await s.call("GET", "/question-sets", { cookie: b }))).sets,
    ).toEqual([]);
    expect(
      (
        await s.call("POST", `/question-sets/${set.id}/assignments`, {
          cookie: b,
          body: { studentIds: [studentB.id], dueAt: null },
        })
      ).status,
    ).toBe(404);
    // Teacher A cannot give work to teacher B's student.
    expect(
      (
        await s.call("POST", `/question-sets/${set.id}/assignments`, {
          cookie: a,
          body: { studentIds: [studentA.id, studentB.id], dueAt: null },
        })
      ).status,
    ).toBe(404);
    const mineB = await json<{ assignments: unknown[] }>(
      await s.call("GET", "/me/assignments", { cookie: studentB.cookie }),
    );
    expect(mineB.assignments).toEqual([]);

    expect((await s.call("GET", `/questions/${q.id}`, { cookie: s.admin.cookie })).status).toBe(
      200,
    );
    expect(
      (await s.call("GET", `/question-sets/${set.id}`, { cookie: s.admin.cookie })).status,
    ).toBe(200);
  });

  it("students cannot use the bank; staff cannot use /me/assignments; anonymous gets 401", async () => {
    const s = await setupQuestionBank();
    const q = await s.question(s.teacherA.cookie, 0);
    const st = await s.student(s.teacherA.cookie, "an.6a");
    const c = st.cookie;
    expect((await s.call("GET", "/questions", { cookie: c })).status).toBe(403);
    expect(
      (await s.call("POST", "/questions", { cookie: c, body: { question: sampleQuestions[0] } }))
        .status,
    ).toBe(403);
    expect((await s.call("GET", `/questions/${q.id}`, { cookie: c })).status).toBe(403);
    expect((await s.call("POST", "/question-sets", { cookie: c, body: {} })).status).toBe(403);
    expect((await s.call("GET", "/question-sets", { cookie: c })).status).toBe(403);
    expect((await s.call("GET", "/me/assignments", { cookie: s.teacherA.cookie })).status).toBe(
      403,
    );
    for (const [m, p] of [
      ["GET", "/questions"],
      ["POST", "/question-sets"],
      ["GET", "/me/assignments"],
    ] as const) {
      expect((await s.call(m, p, m === "POST" ? { body: {} } : {})).status, p).toBe(401);
    }
  });
});

describe("exercise player access", () => {
  it("only the assigned student opens an attempt; others get 404, staff 403, anonymous 401", async () => {
    const s = await setupQuestionBank();
    const a = s.teacherA.cookie;
    const q = await s.question(a, 0);
    const { set } = await json<{ set: QuestionSetView }>(await s.set(a, [q.id]));
    const mine = await s.student(a, "an.6a");
    const classmate = await s.student(a, "binh.6a");
    await s.call("POST", `/question-sets/${set.id}/assignments`, {
      cookie: a,
      body: { studentIds: [mine.id], dueAt: null },
    });
    const [assignment] = await s.db.select().from(schema.assignments);
    const started = await s.call("POST", `/me/assignments/${assignment!.id}/attempt`, {
      cookie: mine.cookie,
      body: {},
    });
    const { attempt } = (await started.json()) as { attempt: { id: string } };
    const body = { answers: [] };
    const routes = [
      ["POST", `/me/assignments/${assignment!.id}/attempt`],
      ["GET", `/me/attempts/${attempt.id}`],
      ["PUT", `/me/attempts/${attempt.id}/answers`],
      ["POST", `/me/attempts/${attempt.id}/submit`],
    ] as const;
    const opts = (method: string, cookie?: string) =>
      method === "GET" ? { cookie } : { cookie, body };
    for (const [method, path] of routes) {
      expect((await s.call(method, path, opts(method, classmate.cookie))).status).toBe(404);
      expect((await s.call(method, path, opts(method, a))).status).toBe(403);
      expect((await s.call(method, path, opts(method))).status).toBe(401);
    }
    // Once the set's content is no longer approved, the student cannot open it either.
    await s.db.update(schema.contentItems).set({ status: "archived" });
    for (const [method, path] of routes) {
      expect((await s.call(method, path, opts(method, mine.cookie))).status).toBe(404);
    }
  });
});

describe("results access", () => {
  it("another teacher gets 404 for attempts and students; students 403; anonymous 401", async () => {
    const s = await setupQuestionBank();
    const a = s.teacherA.cookie;
    const b = s.teacherB.cookie;
    const q = await s.question(a, 0);
    const { set } = await json<{ set: QuestionSetView }>(await s.set(a, [q.id]));
    const st = await s.student(a, "an.6a");
    await s.call("POST", `/question-sets/${set.id}/assignments`, {
      cookie: a,
      body: { studentIds: [st.id], dueAt: null },
    });
    const [assignment] = await s.db.select().from(schema.assignments);
    const { attempt } = (await (
      await s.call("POST", `/me/assignments/${assignment!.id}/attempt`, {
        cookie: st.cookie,
        body: {},
      })
    ).json()) as { attempt: { id: string } };
    await s.call("POST", `/me/attempts/${attempt.id}/submit`, {
      cookie: st.cookie,
      body: { answers: [] },
    });

    const grade = { points: 1 };
    const routes = [
      ["GET", `/attempts/${attempt.id}`, undefined],
      ["PATCH", `/attempts/${attempt.id}/answers/${q.id}`, grade],
      ["GET", `/teacher/results/students/${st.id}`, undefined],
    ] as const;
    for (const [method, path, body] of routes) {
      expect((await s.call(method, path, { cookie: a, body })).status).toBe(200);
      expect((await s.call(method, path, { cookie: s.admin.cookie, body })).status).toBe(200);
      expect((await s.call(method, path, { cookie: b, body })).status).toBe(404);
      expect((await s.call(method, path, { cookie: st.cookie, body })).status).toBe(403);
      expect((await s.call(method, path, { body })).status).toBe(401);
    }
    // The class overview lists only the teacher's own students.
    const overview = async (cookie: string) =>
      (
        (await (await s.call("GET", "/teacher/results/students", { cookie })).json()) as {
          students: { studentId: string }[];
        }
      ).students.map((x) => x.studentId);
    expect(await overview(a)).toEqual([st.id]);
    expect(await overview(b)).toEqual([]);
    expect((await s.call("GET", "/teacher/results/students", { cookie: st.cookie })).status).toBe(
      403,
    );
  });
});

describe("schedule and tuition access", () => {
  it("another teacher gets 404 or nothing; students 403; anonymous 401", async () => {
    const s = await setupQuestionBank();
    const a = s.teacherA.cookie;
    const st = await s.student(a, "an.6a");
    const other = await s.student(s.teacherB.cookie, "binh.6b");
    const time = { startMinute: 1080, durationMinutes: 90, fee: 200_000 };
    const slotBody = { studentId: st.id, weekday: 2, ...time, startsOn: "2027-01-01" };
    const lesson = { date: "2027-01-05", ...time, plan: "", cancelled: false };
    const examBody = { title: "Giữa kỳ", date: "2027-01-09", focus: "" };
    const create = async (path: string, body: unknown) => {
      const res = await s.call("POST", path, { cookie: a, body });
      expect(res.status, path).toBe(201);
      return ((await res.json()) as { id: string }).id;
    };
    const slot = await create("/teacher/slots", slotBody);
    const oneOff = await create("/teacher/sessions", { studentId: st.id, ...lesson });
    const exam = await create("/teacher/exams", { studentId: st.id, ...examBody });
    const payment = `/teacher/tuition/${st.id}/2027-01`;
    const paymentBody = { amount: 500_000, paidOn: "2027-01-20", note: "" };
    expect((await s.call("PUT", payment, { cookie: a, body: paymentBody })).status).toBe(200);

    const range = "from=2027-01-04&to=2027-01-10";
    const routes = [
      ["POST", "/teacher/slots", slotBody],
      ["POST", "/teacher/sessions", { studentId: st.id, ...lesson }],
      ["POST", "/teacher/exams", { studentId: st.id, ...examBody }],
      ["PATCH", `/teacher/slots/${slot}`, { weekday: 3, ...time, from: "2027-01-01" }],
      ["PUT", `/teacher/slots/${slot}/sessions/2027-01-05`, lesson],
      ["PUT", `/teacher/sessions/${oneOff}`, lesson],
      ["PUT", `/teacher/exams/${exam}`, examBody],
      ["DELETE", `/teacher/sessions/${oneOff}`, undefined],
      ["DELETE", `/teacher/slots/${slot}?from=2027-01-01`, undefined],
      ["DELETE", `/teacher/exams/${exam}`, undefined],
      ["PUT", payment, { ...paymentBody, amount: 1 }],
      ["DELETE", payment, undefined],
    ] as const;
    for (const [method, path, body] of routes) {
      const as = async (cookie?: string) => (await s.call(method, path, { cookie, body })).status;
      expect(await as(s.teacherB.cookie), `${method} ${path}`).toBe(404);
      expect(await as(st.cookie), `${method} ${path}`).toBe(403);
      expect(await as(), `${method} ${path}`).toBe(401);
    }
    const views = [`/teacher/schedule?${range}`, "/teacher/tuition?month=2027-01"];
    for (const path of views) {
      const read = async (cookie: string) =>
        json<{ sessions: unknown[] }>(await s.call("GET", path, { cookie }));
      // Teacher A's rows are untouched by the attempts above; the admin sees them too.
      const expected = path.includes("tuition") ? 5 : 2;
      expect((await read(a)).sessions).toHaveLength(expected);
      expect((await read(s.admin.cookie)).sessions).toHaveLength(expected);
      expect((await read(s.teacherB.cookie)).sessions).toEqual([]);
      expect((await s.call("GET", path, { cookie: st.cookie })).status).toBe(403);
      expect((await s.call("GET", path)).status).toBe(401);
    }

    const tuition = await s.call("GET", "/teacher/tuition?month=2027-01", { cookie: a });
    const { students } = await json<{ students: unknown[] }>(tuition);
    expect(students).toEqual([expect.objectContaining({ payment: paymentBody })]);

    const mine = `/me/schedule?${range}`;
    expect(await json(await s.call("GET", mine, { cookie: other.cookie }))).toEqual({
      sessions: [],
      exams: [],
    });
    expect((await s.call("GET", mine, { cookie: a })).status).toBe(403);
    expect((await s.call("GET", mine)).status).toBe(401);
  });
});
