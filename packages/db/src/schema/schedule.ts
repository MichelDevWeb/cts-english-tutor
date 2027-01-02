import { sql } from "drizzle-orm";
import { check, index, integer, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";
import { baseColumns, inList } from "./common";
import { SESSION_ATTENDANCES } from "./enums";
import { users } from "./users";

// Dates are 'YYYY-MM-DD' and times are minutes from midnight, both in Vietnam time.
// Rules for combining slots and sessions: packages/shared/src/schedule.ts.

const teacherId = () =>
  text()
    .notNull()
    .references(() => users.id, { onDelete: "restrict" });
const studentId = () =>
  text()
    .notNull()
    .references(() => users.id, { onDelete: "cascade" });

/** A weekly lesson that repeats. A new time or fee from some day on closes the row and adds one. */
export const scheduleSlots = sqliteTable(
  "schedule_slots",
  {
    ...baseColumns,
    teacherId: teacherId(),
    studentId: studentId(),
    /** ISO weekday: 1 Monday to 7 Sunday. */
    weekday: integer().notNull(),
    startMinute: integer().notNull(),
    durationMinutes: integer().notNull(),
    /** VND per lesson. */
    fee: integer().notNull(),
    startsOn: text().notNull(),
    /** Last day, included; null while it goes on. */
    endsOn: text(),
  },
  (t) => [
    index("schedule_slots_teacher_idx").on(t.teacherId),
    index("schedule_slots_student_idx").on(t.studentId),
    check("schedule_slots_weekday_ck", sql`${t.weekday} between 1 and 7`),
    check("schedule_slots_fee_ck", sql`${t.fee} >= 0`),
  ],
);

/** One-off lessons, and lessons of a weekly slot that were edited, moved or cancelled. */
export const classSessions = sqliteTable(
  "class_sessions",
  {
    ...baseColumns,
    teacherId: teacherId(),
    studentId: studentId(),
    slotId: text().references(() => scheduleSlots.id, { onDelete: "set null" }),
    /** The day the slot planned this lesson on; `date` is when it really takes place. */
    slotDate: text(),
    date: text().notNull(),
    startMinute: integer().notNull(),
    durationMinutes: integer().notNull(),
    fee: integer().notNull(),
    plan: text().notNull().default(""),
    cancelled: integer({ mode: "boolean" }).notNull().default(false),
    attendance: text({ enum: SESSION_ATTENDANCES }).notNull().default("scheduled"),
  },
  (t) => [
    uniqueIndex("class_sessions_slot_date_uq").on(t.slotId, t.slotDate),
    index("class_sessions_teacher_date_idx").on(t.teacherId, t.date),
    index("class_sessions_student_date_idx").on(t.studentId, t.date),
    check("class_sessions_fee_ck", sql`${t.fee} >= 0`),
    check("class_sessions_attendance_ck", inList(t.attendance, SESSION_ATTENDANCES)),
  ],
);

/** A student's exam at school and the parts to revise for it. */
export const studentExams = sqliteTable(
  "student_exams",
  {
    ...baseColumns,
    teacherId: teacherId(),
    studentId: studentId(),
    title: text().notNull(),
    date: text().notNull(),
    focus: text().notNull().default(""),
  },
  (t) => [
    index("student_exams_teacher_date_idx").on(t.teacherId, t.date),
    index("student_exams_student_date_idx").on(t.studentId, t.date),
  ],
);

/** Tuition received from a student's parents: one row per month, `amount` is the total so far. */
export const tuitionPayments = sqliteTable(
  "tuition_payments",
  {
    ...baseColumns,
    teacherId: teacherId(),
    studentId: studentId(),
    /** 'YYYY-MM', the month of the lessons, not of the payment. */
    month: text().notNull(),
    /** VND. */
    amount: integer().notNull(),
    paidOn: text().notNull(),
    note: text().notNull().default(""),
  },
  (t) => [
    uniqueIndex("tuition_payments_student_month_uq").on(t.studentId, t.month),
    index("tuition_payments_teacher_month_idx").on(t.teacherId, t.month),
    check("tuition_payments_amount_ck", sql`${t.amount} > 0`),
  ],
);
