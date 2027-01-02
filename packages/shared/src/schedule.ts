import { z } from "zod";

/**
 * Teaching timetable, school exams and tuition.
 * A weekly slot ("lịch cố định") repeats without being copied into the database: its lessons are
 * computed for the dates on screen. A lesson is only stored once the teacher edits it (or adds a
 * one-off lesson), and the stored row then replaces the computed one.
 * Dates are `YYYY-MM-DD` and times are minutes from midnight, both in Vietnam time.
 */

export const dateSchema = z.iso.date();
export const monthSchema = z.string().regex(/^20\d{2}-(0[1-9]|1[0-2])$/, "month must be YYYY-MM");

const MINUTES_PER_DAY = 24 * 60;
export const MAX_FEE = 100_000_000;

/** Attendance status of a lesson session. */
export const SESSION_ATTENDANCES = ["scheduled", "present", "absent", "late"] as const;
export const sessionAttendanceSchema = z.enum(SESSION_ATTENDANCES);
export type SessionAttendance = z.infer<typeof sessionAttendanceSchema>;

const timeFields = {
  startMinute: z
    .number()
    .int()
    .min(0)
    .max(MINUTES_PER_DAY - 1),
  durationMinutes: z.number().int().min(15).max(480),
  /** VND for one lesson. */
  fee: z.number().int().min(0).max(MAX_FEE),
};
const endsSameDay = (v: { startMinute: number; durationMinutes: number }) =>
  v.startMinute + v.durationMinutes <= MINUTES_PER_DAY;
const SAME_DAY = "a lesson must end on the day it starts";

/** ISO weekday: 1 is Monday, 7 is Sunday. */
const weekdaySchema = z.number().int().min(1).max(7);

/** Body of POST /api/teacher/slots. */
export const createSlotSchema = z
  .object({
    studentId: z.string().min(1).max(100),
    weekday: weekdaySchema,
    ...timeFields,
    startsOn: dateSchema,
  })
  .refine(endsSameDay, SAME_DAY);
export type CreateSlotInput = z.infer<typeof createSlotSchema>;

/** Body of PATCH /api/teacher/slots/:id. Lessons before `from` keep their time and fee. */
export const updateSlotSchema = z
  .object({ weekday: weekdaySchema, ...timeFields, from: dateSchema })
  .refine(endsSameDay, SAME_DAY);
export type UpdateSlotInput = z.infer<typeof updateSlotSchema>;

/** Query of DELETE /api/teacher/slots/:id: the first day without lessons. */
export const stopSlotQuerySchema = z.object({ from: dateSchema });

const sessionFields = {
  date: dateSchema,
  ...timeFields,
  /** What to study in this lesson; the student sees it. */
  plan: z.string().trim().max(2000),
  cancelled: z.boolean(),
  attendance: sessionAttendanceSchema.optional(),
};
/** Body of PUT /api/teacher/sessions/:id and PUT /api/teacher/slots/:id/sessions/:date. */
export const saveSessionSchema = z.object(sessionFields).refine(endsSameDay, SAME_DAY);
export type SaveSessionInput = z.infer<typeof saveSessionSchema>;

/** Body of POST /api/teacher/sessions: a one-off lesson. */
export const createSessionSchema = z
  .object({ studentId: z.string().min(1).max(100), ...sessionFields })
  .refine(endsSameDay, SAME_DAY);
export type CreateSessionInput = z.infer<typeof createSessionSchema>;

const examFields = {
  title: z.string().trim().min(1).max(200),
  date: dateSchema,
  /** The parts to revise for this exam; the student sees it. */
  focus: z.string().trim().max(2000),
};
/** Body of PUT /api/teacher/exams/:id. */
export const saveExamSchema = z.object(examFields);
export type SaveExamInput = z.infer<typeof saveExamSchema>;
/** Body of POST /api/teacher/exams. */
export const createExamSchema = z.object({
  studentId: z.string().min(1).max(100),
  ...examFields,
});
export type CreateExamInput = z.infer<typeof createExamSchema>;

export const MAX_SCHEDULE_DAYS = 62;
/** Query of GET /api/teacher/schedule and GET /api/me/schedule (both ends included). */
export const scheduleQuerySchema = z
  .object({ from: dateSchema, to: dateSchema })
  .refine((q) => q.from <= q.to && addDays(q.from, MAX_SCHEDULE_DAYS) > q.to, {
    message: `the range must be 1 to ${MAX_SCHEDULE_DAYS} days`,
  });
export type ScheduleQuery = z.infer<typeof scheduleQuerySchema>;

export const tuitionQuerySchema = z.object({ month: monthSchema });

export interface SlotView {
  id: string;
  studentId: string;
  studentName: string;
  weekday: number;
  startMinute: number;
  durationMinutes: number;
  fee: number;
  startsOn: string;
  /** Last day of the slot; null while it goes on. */
  endsOn: string | null;
}

export interface SessionView {
  /** Null for a computed lesson of a weekly slot that was never edited. */
  id: string | null;
  slotId: string | null;
  /** The slot's own date for this lesson; differs from `date` once the lesson is moved. */
  slotDate: string | null;
  studentId: string;
  studentName: string;
  date: string;
  startMinute: number;
  durationMinutes: number;
  fee: number;
  plan: string;
  cancelled: boolean;
  attendance: SessionAttendance;
}

export interface ExamView {
  id: string;
  studentId: string;
  studentName: string;
  title: string;
  date: string;
  focus: string;
}

export interface TeacherScheduleView {
  sessions: SessionView[];
  /** Weekly slots that have not ended before `from`. */
  slots: SlotView[];
  /** Exams on or after `from` or today, whichever is earlier; soonest first. */
  exams: ExamView[];
}

/** What a student sees: their own lessons and exams, without the fee. */
export type MySessionView = Pick<
  SessionView,
  "date" | "startMinute" | "durationMinutes" | "plan" | "cancelled"
>;
export type MyExamView = Pick<ExamView, "id" | "title" | "date" | "focus">;
export interface MyScheduleView {
  sessions: MySessionView[];
  exams: MyExamView[];
}

export interface TuitionRow {
  studentId: string;
  studentName: string;
  /** Lessons of the month that are not cancelled. */
  sessions: number;
  cancelled: number;
  /** Sum of the fees of `sessions`. */
  total: number;
  /** Of which up to and including today. */
  taughtSessions: number;
  taughtTotal: number;
}

// Dates. UTC is only a calendar here: no time zone is involved in day arithmetic.

const DAY_MS = 86_400_000;
const toMs = (date: string) => Date.parse(`${date}T00:00:00Z`);

export function addDays(date: string, days: number): string {
  return new Date(toMs(date) + days * DAY_MS).toISOString().slice(0, 10);
}

export function daysBetween(from: string, to: string): number {
  return Math.round((toMs(to) - toMs(from)) / DAY_MS);
}

export function isoWeekday(date: string): number {
  return new Date(toMs(date)).getUTCDay() || 7;
}

export function mondayOf(date: string): string {
  return addDays(date, 1 - isoWeekday(date));
}

/** First and last day of a `YYYY-MM` month. */
export function monthRange(month: string): { from: string; to: string } {
  return { from: `${month}-01`, to: addDays(`${addMonths(month, 1)}-01`, -1) };
}

export function addMonths(month: string, n: number): string {
  const [y, m] = month.split("-").map(Number) as [number, number];
  return new Date(Date.UTC(y, m - 1 + n, 1)).toISOString().slice(0, 7);
}

/** Today's date in Vietnam (UTC+7, no daylight saving). */
export function vietnamToday(now = new Date()): string {
  return new Date(now.getTime() + 7 * 3_600_000).toISOString().slice(0, 10);
}

/** Minutes since midnight in Vietnam. */
export function vietnamMinute(now = new Date()): number {
  const vn = new Date(now.getTime() + 7 * 3_600_000);
  return vn.getUTCHours() * 60 + vn.getUTCMinutes();
}

/** The first lesson that has not ended yet; cancelled ones do not count. */
export function nextSession<
  T extends Pick<SessionView, "date" | "startMinute" | "durationMinutes" | "cancelled">,
>(sessions: readonly T[], now = new Date()): T | undefined {
  const today = vietnamToday(now);
  const minute = vietnamMinute(now);
  return sessions
    .filter(
      (s) =>
        !s.cancelled &&
        (s.date > today || (s.date === today && s.startMinute + s.durationMinutes > minute)),
    )
    .sort((a, b) => a.date.localeCompare(b.date) || a.startMinute - b.startMinute)[0];
}

/** "2027-01-05" → "05/01/2027" */
export function formatDay(date: string): string {
  return date.split("-").reverse().join("/");
}

/** 1110 → "18:30" */
export function minuteToTime(minute: number): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(Math.floor(minute / 60))}:${pad(minute % 60)}`;
}

/** "18:30" → 1110 */
export function timeToMinute(time: string): number {
  const [h, m] = time.split(":").map(Number) as [number, number];
  return h * 60 + m;
}

export const timeRange = (s: { startMinute: number; durationMinutes: number }) =>
  `${minuteToTime(s.startMinute)}–${minuteToTime(s.startMinute + s.durationMinutes)}`;

/** First date on or after `from` that falls on `weekday`. */
export function nextWeekday(from: string, weekday: number): string {
  return addDays(from, (weekday - isoWeekday(from) + 7) % 7);
}

/** Whether a weekly slot has a lesson of its own on `date`. */
export function slotOccursOn(
  slot: Pick<SlotView, "weekday" | "startsOn" | "endsOn">,
  date: string,
): boolean {
  return (
    isoWeekday(date) === slot.weekday &&
    date >= slot.startsOn &&
    (slot.endsOn === null || date <= slot.endsOn)
  );
}

/**
 * Lessons between two dates: stored rows plus the computed lessons of the weekly slots.
 * `stored` must include every row whose `date` or `slotDate` is in the range, so that a lesson
 * moved to another week does not also show on its old day.
 */
export function expandSessions(
  slots: SlotView[],
  stored: SessionView[],
  from: string,
  to: string,
): SessionView[] {
  const edited = new Set(stored.map((s) => `${s.slotId}:${s.slotDate}`));
  const out = stored.filter((s) => s.date >= from && s.date <= to);
  for (const slot of slots) {
    const first = slot.startsOn > from ? slot.startsOn : from;
    const last = slot.endsOn !== null && slot.endsOn < to ? slot.endsOn : to;
    for (let d = nextWeekday(first, slot.weekday); d <= last; d = addDays(d, 7)) {
      if (edited.has(`${slot.id}:${d}`)) continue;
      out.push({
        id: null,
        slotId: slot.id,
        slotDate: d,
        studentId: slot.studentId,
        studentName: slot.studentName,
        date: d,
        startMinute: slot.startMinute,
        durationMinutes: slot.durationMinutes,
        fee: slot.fee,
        plan: "",
        cancelled: false,
        attendance: "scheduled",
      });
    }
  }
  return out.sort(
    (a, b) =>
      a.date.localeCompare(b.date) ||
      a.startMinute - b.startMinute ||
      a.studentName.localeCompare(b.studentName, "vi"),
  );
}

/** Whether two lessons take place at the same time (cancelled ones never do). */
export function sessionsOverlap(a: SessionView, b: SessionView): boolean {
  return (
    a !== b &&
    !a.cancelled &&
    !b.cancelled &&
    a.date === b.date &&
    a.startMinute < b.startMinute + b.durationMinutes &&
    b.startMinute < a.startMinute + a.durationMinutes
  );
}

/** Monthly tuition: the sum of each student's lesson fees, cancelled lessons excluded. */
export function tuitionRows(sessions: SessionView[], today: string): TuitionRow[] {
  const rows = new Map<string, TuitionRow>();
  for (const s of sessions) {
    const row = rows.get(s.studentId) ?? {
      studentId: s.studentId,
      studentName: s.studentName,
      sessions: 0,
      cancelled: 0,
      total: 0,
      taughtSessions: 0,
      taughtTotal: 0,
    };
    rows.set(s.studentId, row);
    if (s.cancelled) {
      row.cancelled++;
      continue;
    }
    row.sessions++;
    row.total += s.fee;
    if (s.date <= today) {
      row.taughtSessions++;
      row.taughtTotal += s.fee;
    }
  }
  return [...rows.values()].sort((a, b) => a.studentName.localeCompare(b.studentName, "vi"));
}

/** 200000 → "200.000 ₫" */
export function formatVnd(amount: number): string {
  return `${String(amount).replace(/\B(?=(\d{3})+$)/g, ".")} ₫`;
}

/** "1000000" or "1.000.000" → "1.000.000" (empty when no digits). */
export function formatVndInput(raw: string): string {
  const digits = raw.replace(/\D/g, "").replace(/^0+(?=\d)/, "");
  if (!digits) return "";
  return digits.replace(/\B(?=(\d{3})+$)/g, ".");
}

/** "1.000.000" → 1000000 (0 when empty). */
export function parseVndInput(text: string): number {
  const digits = text.replace(/\D/g, "");
  return digits ? Number(digits) : 0;
}
