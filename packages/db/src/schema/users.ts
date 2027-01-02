import { sql } from "drizzle-orm";
import { check, index, integer, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";
import { baseColumns, inList, timestamp } from "./common";
import { ROLES, TEACHER_APPROVAL_STATUSES } from "./enums";

/**
 * App users, also Better Auth's `user` model (apps/api/src/auth).
 * Students sign in with a username issued by their teacher; Better Auth still needs an
 * email, so they get a placeholder `<username>@students.invalid` (reserved TLD, never mailed).
 */
export const users = sqliteTable(
  "users",
  {
    ...baseColumns,
    role: text({ enum: ROLES }).notNull(),
    name: text().notNull(),
    username: text(),
    email: text(),
    emailVerified: integer({ mode: "boolean" }).notNull().default(false),
    image: text(),
  },
  (t) => [
    uniqueIndex("users_username_uq").on(t.username),
    uniqueIndex("users_email_uq").on(t.email),
    index("users_role_idx").on(t.role),
    check("users_role_ck", inList(t.role, ROLES)),
  ],
);

export const ownerId = () =>
  text()
    .notNull()
    .references(() => users.id, { onDelete: "cascade" });

/** Better Auth `session` model. */
export const sessions = sqliteTable(
  "sessions",
  {
    ...baseColumns,
    userId: ownerId(),
    token: text().notNull(),
    expiresAt: timestamp().notNull(),
    ipAddress: text(),
    userAgent: text(),
  },
  (t) => [uniqueIndex("sessions_token_uq").on(t.token), index("sessions_user_idx").on(t.userId)],
);

/** Better Auth `account` model: one row per sign-in method; `password` holds the PBKDF2 hash. */
export const accounts = sqliteTable(
  "accounts",
  {
    ...baseColumns,
    userId: ownerId(),
    accountId: text().notNull(),
    providerId: text().notNull(),
    accessToken: text(),
    refreshToken: text(),
    idToken: text(),
    accessTokenExpiresAt: timestamp(),
    refreshTokenExpiresAt: timestamp(),
    scope: text(),
    password: text(),
  },
  (t) => [
    index("accounts_user_idx").on(t.userId),
    uniqueIndex("accounts_provider_account_uq").on(t.providerId, t.accountId),
  ],
);

/** Better Auth `verification` model (email verification, password reset tokens). */
export const verifications = sqliteTable(
  "verifications",
  {
    ...baseColumns,
    identifier: text().notNull(),
    value: text().notNull(),
    expiresAt: timestamp().notNull(),
  },
  (t) => [index("verifications_identifier_idx").on(t.identifier)],
);

/**
 * Single-use invite codes: a teacher hands one to a student, who signs up with it and is
 * linked to that teacher and grade.
 */
export const inviteCodes = sqliteTable(
  "invite_codes",
  {
    ...baseColumns,
    code: text().notNull(),
    teacherId: ownerId(),
    gradeLevel: integer().notNull(),
    expiresAt: timestamp().notNull(),
    usedBy: text().references(() => users.id, { onDelete: "set null" }),
    usedAt: timestamp(),
  },
  (t) => [
    uniqueIndex("invite_codes_code_uq").on(t.code),
    index("invite_codes_teacher_idx").on(t.teacherId),
    check("invite_codes_grade_range", sql`${t.gradeLevel} between 1 and 12`),
  ],
);

/** Extended profile and admin approval state for teacher accounts. Legacy teachers without a row count as approved. */
export const teacherProfiles = sqliteTable(
  "teacher_profiles",
  {
    ...baseColumns,
    userId: ownerId(),
    status: text({ enum: TEACHER_APPROVAL_STATUSES }).notNull().default("pending"),
    phone: text(),
    bankName: text(),
    bankAccountNumber: text(),
    bankAccountHolder: text(),
    address: text(),
    bio: text(),
    gradeLevels: text({ mode: "json" }).$type<number[]>().notNull().default([]),
    rejectionReason: text(),
    reviewedBy: text().references(() => users.id, { onDelete: "set null" }),
    reviewedAt: timestamp(),
  },
  (t) => [
    uniqueIndex("teacher_profiles_user_uq").on(t.userId),
    index("teacher_profiles_status_idx").on(t.status),
    check("teacher_profiles_status_ck", inList(t.status, TEACHER_APPROVAL_STATUSES)),
  ],
);
