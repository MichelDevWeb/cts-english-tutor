import { schema } from "@cts/db";
import {
  createInviteSchema,
  createStudentSchema,
  createTeacherSchema,
  redeemInviteSchema,
  updateTeacherSchema,
} from "@cts/shared";
import { and, desc, eq, gt, isNull, sql } from "drizzle-orm";
import { Hono } from "hono";
import { createUserWithPassword } from "../auth/accounts";
import { studentEmail } from "../auth/auth";
import { hashPassword } from "../auth/password";
import type { AppEnv, Deps } from "../env";
import { HttpError, readJson } from "../http";
import { requireRole } from "../middleware";

const { accounts, users, studentProfiles, inviteCodes, grades } = schema;

const gradeId = (level: number) => `grade:${level}`;

async function assertUsernameFree(deps: Deps, username: string) {
  const [taken] = await deps.db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.username, username))
    .limit(1);
  if (taken) throw new HttpError(409, "username_taken");
}

async function assertGradeExists(deps: Deps, level: number) {
  const [g] = await deps.db
    .select({ id: grades.id })
    .from(grades)
    .where(eq(grades.id, gradeId(level)))
    .limit(1);
  if (!g) throw new HttpError(400, "unknown_grade");
}

/** Create a student user and link it to its teacher; undo the user if the profile fails. */
async function createStudent(
  deps: Deps,
  teacherId: string,
  input: { name: string; username: string; password: string; gradeLevel: number },
) {
  await assertUsernameFree(deps, input.username);
  await assertGradeExists(deps, input.gradeLevel);
  const user = await createUserWithPassword(deps.auth, {
    name: input.name,
    email: studentEmail(input.username),
    username: input.username,
    role: "student",
    password: input.password,
  });
  try {
    await deps.db.insert(studentProfiles).values({
      userId: user.id,
      teacherId,
      gradeId: gradeId(input.gradeLevel),
    });
  } catch (err) {
    await deps.db.delete(users).where(eq(users.id, user.id));
    throw err;
  }
  return { id: user.id, name: input.name, username: input.username, gradeLevel: input.gradeLevel };
}

const INVITE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no 0/O, 1/I
function inviteCode(length = 8) {
  const bytes = crypto.getRandomValues(new Uint8Array(length));
  return Array.from(bytes, (b) => INVITE_ALPHABET[b % INVITE_ALPHABET.length]).join("");
}

export const accountRoutes = new Hono<AppEnv>()
  // Admin lists all teachers with their student counts.
  .get("/admin/teachers", requireRole("admin"), async (c) => {
    const { db } = c.var.deps;
    const rows = await db
      .select({
        id: users.id,
        name: users.name,
        email: users.email,
        createdAt: users.createdAt,
        studentCount: sql<number>`count(${studentProfiles.userId})`,
      })
      .from(users)
      .leftJoin(studentProfiles, eq(studentProfiles.teacherId, users.id))
      .where(eq(users.role, "teacher"))
      .groupBy(users.id)
      .orderBy(desc(users.createdAt));
    return c.json({
      teachers: rows.map((r) => ({
        id: r.id,
        name: r.name,
        email: r.email,
        studentCount: Number(r.studentCount),
        createdAt: r.createdAt.toISOString(),
      })),
    });
  })

  // Admin creates teacher accounts (public sign-up is disabled).
  .post("/admin/teachers", requireRole("admin"), async (c) => {
    const input = await readJson(c, createTeacherSchema);
    const deps = c.var.deps;
    const [exists] = await deps.db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, input.email))
      .limit(1);
    if (exists) throw new HttpError(409, "email_taken");
    const user = await createUserWithPassword(deps.auth, { ...input, role: "teacher" });
    return c.json({ id: user.id, name: input.name, email: input.email }, 201);
  })

  // Admin updates a teacher's name and/or resets their password (PBKDF2 via Web Crypto).
  .patch("/admin/teachers/:id", requireRole("admin"), async (c) => {
    const input = await readJson(c, updateTeacherSchema);
    const { db } = c.var.deps;
    const id = c.req.param("id");
    const [teacher] = await db
      .select({ id: users.id, name: users.name, email: users.email, role: users.role })
      .from(users)
      .where(and(eq(users.id, id), eq(users.role, "teacher")))
      .limit(1);
    if (!teacher) throw new HttpError(404, "not_found");

    let nextName = teacher.name;
    if (input.name !== undefined) {
      nextName = input.name;
      await db
        .update(users)
        .set({ name: input.name, updatedAt: new Date() })
        .where(eq(users.id, id));
    }
    if (input.password !== undefined) {
      const hashed = await hashPassword(input.password);
      await db
        .update(accounts)
        .set({ password: hashed, updatedAt: new Date() })
        .where(and(eq(accounts.userId, id), eq(accounts.providerId, "credential")));
    }
    return c.json({ id: teacher.id, name: nextName, email: teacher.email });
  })

  .post("/teacher/students", requireRole("teacher"), async (c) => {
    const input = await readJson(c, createStudentSchema);
    return c.json(await createStudent(c.var.deps, c.var.user.id, input), 201);
  })

  // Teachers see their own students; admins see everyone's.
  .get("/teacher/students", requireRole("teacher", "admin"), async (c) => {
    const { db } = c.var.deps;
    const me = c.var.user;
    const rows = await db
      .select({
        id: users.id,
        name: users.name,
        username: users.username,
        gradeId: studentProfiles.gradeId,
        teacherId: studentProfiles.teacherId,
      })
      .from(studentProfiles)
      .innerJoin(users, eq(users.id, studentProfiles.userId))
      .where(me.role === "admin" ? undefined : eq(studentProfiles.teacherId, me.id));
    return c.json({ students: rows });
  })

  .get("/teacher/students/:id", requireRole("teacher", "admin"), async (c) => {
    const { db } = c.var.deps;
    const me = c.var.user;
    const [row] = await db
      .select({
        id: users.id,
        name: users.name,
        username: users.username,
        gradeId: studentProfiles.gradeId,
        teacherId: studentProfiles.teacherId,
      })
      .from(studentProfiles)
      .innerJoin(users, eq(users.id, studentProfiles.userId))
      .where(eq(users.id, c.req.param("id")))
      .limit(1);
    // Another teacher's student is reported as missing, not forbidden, so ids can't be probed.
    if (!row || (me.role !== "admin" && row.teacherId !== me.id)) {
      throw new HttpError(404, "not_found");
    }
    return c.json(row);
  })

  .post("/teacher/invites", requireRole("teacher"), async (c) => {
    const input = await readJson(c, createInviteSchema);
    const deps = c.var.deps;
    await assertGradeExists(deps, input.gradeLevel);
    const expiresAt = new Date(Date.now() + input.expiresInDays * 24 * 60 * 60 * 1000);
    const code = inviteCode();
    await deps.db.insert(inviteCodes).values({
      code,
      teacherId: c.var.user.id,
      gradeLevel: input.gradeLevel,
      expiresAt,
    });
    return c.json({ code, gradeLevel: input.gradeLevel, expiresAt: expiresAt.toISOString() }, 201);
  })

  .get("/teacher/invites", requireRole("teacher", "admin"), async (c) => {
    const { db } = c.var.deps;
    const me = c.var.user;
    const rows = await db
      .select({
        id: inviteCodes.id,
        code: inviteCodes.code,
        gradeLevel: inviteCodes.gradeLevel,
        expiresAt: inviteCodes.expiresAt,
        usedAt: inviteCodes.usedAt,
        createdAt: inviteCodes.createdAt,
      })
      .from(inviteCodes)
      .where(me.role === "admin" ? undefined : eq(inviteCodes.teacherId, me.id))
      .orderBy(desc(inviteCodes.createdAt))
      .limit(50);
    return c.json({
      invites: rows.map((r) => ({
        id: r.id,
        code: r.code,
        gradeLevel: r.gradeLevel,
        expiresAt: r.expiresAt.toISOString(),
        usedAt: r.usedAt ? r.usedAt.toISOString() : null,
        createdAt: r.createdAt.toISOString(),
      })),
    });
  })

  // Public: a student signs up with a teacher's invite code, then signs in with the username.
  .post("/invites/redeem", async (c) => {
    const input = await readJson(c, redeemInviteSchema);
    const deps = c.var.deps;
    const now = new Date();
    // Claim the code first (single use, even under concurrent requests).
    const [invite] = await deps.db
      .update(inviteCodes)
      .set({ usedAt: now })
      .where(
        and(
          eq(inviteCodes.code, input.code),
          isNull(inviteCodes.usedAt),
          gt(inviteCodes.expiresAt, now),
        ),
      )
      .returning();
    if (!invite) throw new HttpError(404, "invalid_invite");
    try {
      const student = await createStudent(deps, invite.teacherId, {
        ...input,
        gradeLevel: invite.gradeLevel,
      });
      await deps.db
        .update(inviteCodes)
        .set({ usedBy: student.id })
        .where(eq(inviteCodes.id, invite.id));
      return c.json(student, 201);
    } catch (err) {
      await deps.db.update(inviteCodes).set({ usedAt: null }).where(eq(inviteCodes.id, invite.id));
      throw err;
    }
  });
