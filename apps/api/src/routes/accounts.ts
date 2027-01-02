import { schema } from "@cts/db";
import {
  createInviteSchema,
  createStudentSchema,
  createTeacherSchema,
  redeemInviteSchema,
  registerTeacherSchema,
  reviewTeacherSchema,
  updateStudentSchema,
  updateTeacherProfileSchema,
  updateTeacherSchema,
  type TeacherApprovalStatus,
  type TeacherProfileView,
  type TeacherSummary,
} from "@cts/shared";
import { and, desc, eq, gt, isNull, sql } from "drizzle-orm";
import { Hono } from "hono";
import { createUserWithPassword } from "../auth/accounts";
import { studentEmail } from "../auth/auth";
import { hashPassword } from "../auth/password";
import type { AppEnv, Deps } from "../env";
import { HttpError, readJson } from "../http";
import { requireAnyTeacher, requireRole, requireUser } from "../middleware";

const { accounts, users, studentProfiles, teacherProfiles, inviteCodes, grades } = schema;

const gradeId = (level: number) => `grade:${level}`;
const MAX_AVATAR_BYTES = 2 * 1024 * 1024;
const AVATAR_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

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
  input: {
    name: string;
    username: string;
    password: string;
    gradeLevel: number;
    parentName?: string | null;
    parentPhone?: string | null;
    notes?: string | null;
  },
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
      parentName: input.parentName ?? null,
      parentPhone: input.parentPhone ?? null,
      notes: input.notes ?? null,
    });
  } catch (err) {
    await deps.db.delete(users).where(eq(users.id, user.id));
    throw err;
  }
  return { id: user.id, name: input.name, username: input.username, gradeLevel: input.gradeLevel };
}

function cleanOpt(v: string | null | undefined): string | null | undefined {
  if (v === undefined) return undefined;
  if (v === null) return null;
  const trimmed = v.trim();
  return trimmed ? trimmed : null;
}

async function loadTeacherProfileView(deps: Deps, userId: string): Promise<TeacherProfileView> {
  const [row] = await deps.db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      image: users.image,
      status: teacherProfiles.status,
      phone: teacherProfiles.phone,
      bankName: teacherProfiles.bankName,
      bankAccountNumber: teacherProfiles.bankAccountNumber,
      bankAccountHolder: teacherProfiles.bankAccountHolder,
      address: teacherProfiles.address,
      bio: teacherProfiles.bio,
      gradeLevels: teacherProfiles.gradeLevels,
      rejectionReason: teacherProfiles.rejectionReason,
      reviewedAt: teacherProfiles.reviewedAt,
    })
    .from(users)
    .leftJoin(teacherProfiles, eq(teacherProfiles.userId, users.id))
    .where(eq(users.id, userId))
    .limit(1);
  if (!row) throw new HttpError(404, "not_found");
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    image: row.image ?? null,
    status: (row.status ?? "approved") as TeacherApprovalStatus,
    phone: row.phone ?? null,
    bankName: row.bankName ?? null,
    bankAccountNumber: row.bankAccountNumber ?? null,
    bankAccountHolder: row.bankAccountHolder ?? null,
    address: row.address ?? null,
    bio: row.bio ?? null,
    gradeLevels: Array.isArray(row.gradeLevels) ? row.gradeLevels : [],
    rejectionReason: row.rejectionReason ?? null,
    reviewedAt: row.reviewedAt ? row.reviewedAt.toISOString() : null,
  };
}

async function upsertTeacherProfile(
  deps: Deps,
  userId: string,
  values: {
    status?: TeacherApprovalStatus;
    phone?: string | null;
    bankName?: string | null;
    bankAccountNumber?: string | null;
    bankAccountHolder?: string | null;
    address?: string | null;
    bio?: string | null;
    gradeLevels?: number[];
    rejectionReason?: string | null;
    reviewedBy?: string | null;
    reviewedAt?: Date | null;
  },
) {
  const [existing] = await deps.db
    .select({ id: teacherProfiles.id })
    .from(teacherProfiles)
    .where(eq(teacherProfiles.userId, userId))
    .limit(1);
  const now = new Date();
  if (existing) {
    await deps.db
      .update(teacherProfiles)
      .set({ ...values, updatedAt: now })
      .where(eq(teacherProfiles.id, existing.id));
  } else {
    await deps.db.insert(teacherProfiles).values({
      userId,
      status: values.status ?? "approved",
      phone: values.phone ?? null,
      bankName: values.bankName ?? null,
      bankAccountNumber: values.bankAccountNumber ?? null,
      bankAccountHolder: values.bankAccountHolder ?? null,
      address: values.address ?? null,
      bio: values.bio ?? null,
      gradeLevels: values.gradeLevels ?? [],
      rejectionReason: values.rejectionReason ?? null,
      reviewedBy: values.reviewedBy ?? null,
      reviewedAt: values.reviewedAt ?? null,
    });
  }
}

const INVITE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no 0/O, 1/I
function inviteCode(length = 8) {
  const bytes = crypto.getRandomValues(new Uint8Array(length));
  return Array.from(bytes, (b) => INVITE_ALPHABET[b % INVITE_ALPHABET.length]).join("");
}

export const accountRoutes = new Hono<AppEnv>()
  // Public self-registration proposal for teachers (starts pending admin review).
  .post("/teacher/register", async (c) => {
    const input = await readJson(c, registerTeacherSchema);
    const deps = c.var.deps;
    const [exists] = await deps.db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, input.email))
      .limit(1);
    if (exists) throw new HttpError(409, "email_taken");
    const user = await createUserWithPassword(deps.auth, {
      name: input.name,
      email: input.email,
      password: input.password,
      role: "teacher",
    });
    try {
      await deps.db.insert(teacherProfiles).values({
        userId: user.id,
        status: "pending",
        phone: input.phone.trim(),
        bankName: cleanOpt(input.bankName) ?? null,
        bankAccountNumber: cleanOpt(input.bankAccountNumber) ?? null,
        bankAccountHolder: cleanOpt(input.bankAccountHolder) ?? null,
        address: cleanOpt(input.address) ?? null,
        bio: cleanOpt(input.bio) ?? null,
        gradeLevels: input.gradeLevels ?? [],
      });
    } catch (err) {
      await deps.db.delete(users).where(eq(users.id, user.id));
      throw err;
    }
    return c.json(await loadTeacherProfileView(deps, user.id), 201);
  })

  // Teacher (even pending/rejected) reads their own profile & approval state.
  .get("/teacher/profile", requireAnyTeacher, async (c) => {
    return c.json(await loadTeacherProfileView(c.var.deps, c.var.user.id));
  })

  // Teacher updates optional profile fields (bank, address, bio, grades) and can resubmit if rejected.
  .patch("/teacher/profile", requireAnyTeacher, async (c) => {
    const input = await readJson(c, updateTeacherProfileSchema);
    const deps = c.var.deps;
    const me = c.var.user;
    if (input.name !== undefined) {
      await deps.db
        .update(users)
        .set({ name: input.name, updatedAt: new Date() })
        .where(eq(users.id, me.id));
    }
    const current = await loadTeacherProfileView(deps, me.id);
    const nextStatus =
      input.resubmit && current.status === "rejected" ? "pending" : current.status;
    await upsertTeacherProfile(deps, me.id, {
      status: nextStatus,
      ...(input.phone !== undefined ? { phone: cleanOpt(input.phone) ?? null } : {}),
      ...(input.bankName !== undefined ? { bankName: cleanOpt(input.bankName) ?? null } : {}),
      ...(input.bankAccountNumber !== undefined
        ? { bankAccountNumber: cleanOpt(input.bankAccountNumber) ?? null }
        : {}),
      ...(input.bankAccountHolder !== undefined
        ? { bankAccountHolder: cleanOpt(input.bankAccountHolder) ?? null }
        : {}),
      ...(input.address !== undefined ? { address: cleanOpt(input.address) ?? null } : {}),
      ...(input.bio !== undefined ? { bio: cleanOpt(input.bio) ?? null } : {}),
      ...(input.gradeLevels !== undefined ? { gradeLevels: input.gradeLevels } : {}),
      ...(input.resubmit && current.status === "rejected" ? { rejectionReason: null } : {}),
    });
    return c.json(await loadTeacherProfileView(deps, me.id));
  })

  // Upload user avatar directly into R2 (<= 2MB JPEG/PNG/WebP).
  .put("/me/avatar", requireUser, async (c) => {
    const contentType = (c.req.header("content-type") ?? "").split(";")[0]?.trim() ?? "";
    if (!AVATAR_TYPES.has(contentType)) throw new HttpError(400, "invalid_image_type");
    const buf = await c.req.arrayBuffer();
    if (buf.byteLength === 0 || buf.byteLength > MAX_AVATAR_BYTES) {
      throw new HttpError(400, "invalid_image_size");
    }
    const key = `avatars/${c.var.user.id}`;
    const digest = await crypto.subtle.digest("SHA-256", buf);
    const sha256 = Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join(
      "",
    );
    await c.var.deps.files.put(key, new Response(buf).body!, {
      sha256,
      contentType,
      size: buf.byteLength,
    });
    const image = `/api/avatars/${c.var.user.id}?v=${Date.now()}`;
    await c.var.deps.db
      .update(users)
      .set({ image, updatedAt: new Date() })
      .where(eq(users.id, c.var.user.id));
    return c.json({ image });
  })

  // Serve avatar image from R2 (opaque UUID path).
  .get("/avatars/:userId", async (c) => {
    const userId = c.req.param("userId");
    const obj = await c.var.deps.files.get(`avatars/${userId}`);
    if (!obj) throw new HttpError(404, "not_found");
    return new Response(obj.body, {
      headers: {
        "content-type": obj.contentType || "image/jpeg",
        "cache-control": "public, max-age=3600",
      },
    });
  })

  // Admin lists all teachers (pending first) with full profiles and student counts.
  .get("/admin/teachers", requireRole("admin"), async (c) => {
    const { db } = c.var.deps;
    const rows = await db
      .select({
        id: users.id,
        name: users.name,
        email: users.email,
        image: users.image,
        createdAt: users.createdAt,
        status: teacherProfiles.status,
        phone: teacherProfiles.phone,
        bankName: teacherProfiles.bankName,
        bankAccountNumber: teacherProfiles.bankAccountNumber,
        bankAccountHolder: teacherProfiles.bankAccountHolder,
        address: teacherProfiles.address,
        bio: teacherProfiles.bio,
        gradeLevels: teacherProfiles.gradeLevels,
        rejectionReason: teacherProfiles.rejectionReason,
        studentCount: sql<number>`count(${studentProfiles.userId})`,
      })
      .from(users)
      .leftJoin(teacherProfiles, eq(teacherProfiles.userId, users.id))
      .leftJoin(studentProfiles, eq(studentProfiles.teacherId, users.id))
      .where(eq(users.role, "teacher"))
      .groupBy(users.id, teacherProfiles.id)
      .orderBy(desc(users.createdAt));

    const order: Record<TeacherApprovalStatus, number> = {
      pending: 0,
      approved: 1,
      rejected: 2,
    };
    const teachers: TeacherSummary[] = rows
      .map((r) => ({
        id: r.id,
        name: r.name,
        email: r.email,
        image: r.image ?? null,
        status: (r.status ?? "approved") as TeacherApprovalStatus,
        phone: r.phone ?? null,
        bankName: r.bankName ?? null,
        bankAccountNumber: r.bankAccountNumber ?? null,
        bankAccountHolder: r.bankAccountHolder ?? null,
        address: r.address ?? null,
        bio: r.bio ?? null,
        gradeLevels: Array.isArray(r.gradeLevels) ? r.gradeLevels : [],
        rejectionReason: r.rejectionReason ?? null,
        studentCount: Number(r.studentCount),
        createdAt: r.createdAt.toISOString(),
      }))
      .sort((a, b) => order[a.status] - order[b.status] || b.createdAt.localeCompare(a.createdAt));
    return c.json({ teachers });
  })

  // Admin creates teacher accounts directly (`approved` immediately).
  .post("/admin/teachers", requireRole("admin"), async (c) => {
    const input = await readJson(c, createTeacherSchema);
    const deps = c.var.deps;
    const [exists] = await deps.db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, input.email))
      .limit(1);
    if (exists) throw new HttpError(409, "email_taken");
    const user = await createUserWithPassword(deps.auth, {
      name: input.name,
      email: input.email,
      password: input.password,
      role: "teacher",
    });
    await deps.db.insert(teacherProfiles).values({
      userId: user.id,
      status: "approved",
      phone: cleanOpt(input.phone) ?? null,
      bankName: cleanOpt(input.bankName) ?? null,
      bankAccountNumber: cleanOpt(input.bankAccountNumber) ?? null,
      bankAccountHolder: cleanOpt(input.bankAccountHolder) ?? null,
      address: cleanOpt(input.address) ?? null,
      bio: cleanOpt(input.bio) ?? null,
      gradeLevels: input.gradeLevels ?? [],
      reviewedBy: c.var.user.id,
      reviewedAt: new Date(),
    });
    return c.json({ id: user.id, name: input.name, email: input.email }, 201);
  })

  // Admin approves or rejects a pending teacher registration.
  .post("/admin/teachers/:id/review", requireRole("admin"), async (c) => {
    const input = await readJson(c, reviewTeacherSchema);
    const deps = c.var.deps;
    const id = c.req.param("id");
    const [teacher] = await deps.db
      .select({ id: users.id })
      .from(users)
      .where(and(eq(users.id, id), eq(users.role, "teacher")))
      .limit(1);
    if (!teacher) throw new HttpError(404, "not_found");
    const status: TeacherApprovalStatus = input.decision === "approve" ? "approved" : "rejected";
    await upsertTeacherProfile(deps, id, {
      status,
      rejectionReason: status === "rejected" ? (input.reason?.trim() || "Hồ sơ chưa đạt yêu cầu.") : null,
      reviewedBy: c.var.user.id,
      reviewedAt: new Date(),
    });
    return c.json(await loadTeacherProfileView(deps, id));
  })

  // Admin updates a teacher's name, password (PBKDF2), and/or profile fields.
  .patch("/admin/teachers/:id", requireRole("admin"), async (c) => {
    const input = await readJson(c, updateTeacherSchema);
    const deps = c.var.deps;
    const { db } = deps;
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
    const profilePatch = {
      ...(input.phone !== undefined ? { phone: cleanOpt(input.phone) ?? null } : {}),
      ...(input.bankName !== undefined ? { bankName: cleanOpt(input.bankName) ?? null } : {}),
      ...(input.bankAccountNumber !== undefined
        ? { bankAccountNumber: cleanOpt(input.bankAccountNumber) ?? null }
        : {}),
      ...(input.bankAccountHolder !== undefined
        ? { bankAccountHolder: cleanOpt(input.bankAccountHolder) ?? null }
        : {}),
      ...(input.address !== undefined ? { address: cleanOpt(input.address) ?? null } : {}),
      ...(input.bio !== undefined ? { bio: cleanOpt(input.bio) ?? null } : {}),
      ...(input.gradeLevels !== undefined ? { gradeLevels: input.gradeLevels } : {}),
    };
    if (Object.keys(profilePatch).length > 0) {
      await upsertTeacherProfile(deps, id, profilePatch);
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
        parentName: studentProfiles.parentName,
        parentPhone: studentProfiles.parentPhone,
        notes: studentProfiles.notes,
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
        parentName: studentProfiles.parentName,
        parentPhone: studentProfiles.parentPhone,
        notes: studentProfiles.notes,
      })
      .from(studentProfiles)
      .innerJoin(users, eq(users.id, studentProfiles.userId))
      .where(eq(users.id, c.req.param("id")))
      .limit(1);
    if (!row || (me.role !== "admin" && row.teacherId !== me.id)) {
      throw new HttpError(404, "not_found");
    }
    return c.json(row);
  })

  .patch("/teacher/students/:id", requireRole("teacher", "admin"), async (c) => {
    const input = await readJson(c, updateStudentSchema);
    const deps = c.var.deps;
    const { db } = deps;
    const me = c.var.user;
    const id = c.req.param("id");
    const [existing] = await db
      .select({
        profileId: studentProfiles.id,
        teacherId: studentProfiles.teacherId,
      })
      .from(studentProfiles)
      .where(eq(studentProfiles.userId, id))
      .limit(1);
    if (!existing || (me.role !== "admin" && existing.teacherId !== me.id)) {
      throw new HttpError(404, "not_found");
    }
    if (input.gradeLevel !== undefined) {
      await assertGradeExists(deps, input.gradeLevel);
    }
    const now = new Date();
    if (input.name !== undefined) {
      await db.update(users).set({ name: input.name, updatedAt: now }).where(eq(users.id, id));
    }
    const profileUpdate = {
      ...(input.gradeLevel !== undefined ? { gradeId: gradeId(input.gradeLevel) } : {}),
      ...(input.parentName !== undefined ? { parentName: cleanOpt(input.parentName) ?? null } : {}),
      ...(input.parentPhone !== undefined ? { parentPhone: cleanOpt(input.parentPhone) ?? null } : {}),
      ...(input.notes !== undefined ? { notes: cleanOpt(input.notes) ?? null } : {}),
      updatedAt: now,
    };
    await db
      .update(studentProfiles)
      .set(profileUpdate)
      .where(eq(studentProfiles.id, existing.profileId));

    const [updated] = await db
      .select({
        id: users.id,
        name: users.name,
        username: users.username,
        gradeId: studentProfiles.gradeId,
        teacherId: studentProfiles.teacherId,
        parentName: studentProfiles.parentName,
        parentPhone: studentProfiles.parentPhone,
        notes: studentProfiles.notes,
      })
      .from(studentProfiles)
      .innerJoin(users, eq(users.id, studentProfiles.userId))
      .where(eq(users.id, id))
      .limit(1);
    return c.json(updated);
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
