import { schema } from "@cts/db";
import {
  addDays,
  createExamSchema,
  createSessionSchema,
  createSlotSchema,
  dateSchema,
  debtMonths,
  expandSessions,
  monthRange,
  monthSchema,
  saveExamSchema,
  savePaymentSchema,
  saveSessionSchema,
  scheduleQuerySchema,
  slotOccursOn,
  stopSlotQuerySchema,
  tuitionQuerySchema,
  tuitionStudents,
  updateSlotSchema,
  vietnamToday,
  type ExamView,
  type MyScheduleView,
  type SaveSessionInput,
  type SessionView,
  type SlotView,
  type TeacherScheduleView,
  type TuitionView,
} from "@cts/shared";
import { and, asc, between, eq, gte, isNull, or, sql, type SQL } from "drizzle-orm";
import type { SQLiteColumn } from "drizzle-orm/sqlite-core";
import { Hono, type Context } from "hono";
import type { z } from "zod";
import type { AppEnv, Deps, SessionUser } from "../env";
import { HttpError, readJson } from "../http";
import { requireRole } from "../middleware";

const { classSessions, scheduleSlots, studentExams, studentProfiles, tuitionPayments, users } =
  schema;

/** Admins see everything; teachers only their own rows. */
function own(table: { teacherId: SQLiteColumn }, user: SessionUser): SQL | undefined {
  return user.role === "admin" ? undefined : eq(table.teacherId, user.id);
}

function readQuery<S extends z.ZodType>(c: Context, querySchema: S): z.infer<S> {
  const parsed = querySchema.safeParse(c.req.query());
  if (!parsed.success) throw new HttpError(400, "invalid_input");
  return parsed.data;
}

function monthParam(c: Context): string {
  const parsed = monthSchema.safeParse(c.req.param("month"));
  if (!parsed.success) throw new HttpError(400, "invalid_input");
  return parsed.data;
}

/** The teacher of a student the user may manage; anyone else's student is a 404. */
async function teacherOf(deps: Deps, user: SessionUser, studentId: string): Promise<string> {
  const [row] = await deps.db
    .select({ teacherId: studentProfiles.teacherId })
    .from(studentProfiles)
    .where(and(eq(studentProfiles.userId, studentId), own(studentProfiles, user)))
    .limit(1);
  if (!row) throw new HttpError(404, "student_not_found");
  return row.teacherId;
}

async function findSlot(deps: Deps, user: SessionUser, id: string) {
  const [slot] = await deps.db
    .select()
    .from(scheduleSlots)
    .where(and(eq(scheduleSlots.id, id), own(scheduleSlots, user)))
    .limit(1);
  if (!slot) throw new HttpError(404, "not_found");
  return slot;
}

/** Lessons between two dates and the slots active in them, for one owner filter. */
async function loadSessions(
  deps: Deps,
  filter: (table: typeof scheduleSlots | typeof classSessions) => SQL | undefined,
  from: string,
  to: string,
): Promise<{ sessions: SessionView[]; slots: SlotView[] }> {
  const [slotRows, sessionRows] = await Promise.all([
    deps.db
      .select({ s: scheduleSlots, studentName: users.name })
      .from(scheduleSlots)
      .innerJoin(users, eq(scheduleSlots.studentId, users.id))
      .where(
        and(
          filter(scheduleSlots),
          or(isNull(scheduleSlots.endsOn), gte(scheduleSlots.endsOn, from)),
        ),
      )
      .orderBy(asc(scheduleSlots.weekday), asc(scheduleSlots.startMinute)),
    deps.db
      .select({ s: classSessions, studentName: users.name })
      .from(classSessions)
      .innerJoin(users, eq(classSessions.studentId, users.id))
      .where(
        and(
          filter(classSessions),
          or(between(classSessions.date, from, to), between(classSessions.slotDate, from, to)),
        ),
      ),
  ]);
  const slots = slotRows.map(({ s, studentName }): SlotView => ({
    id: s.id,
    studentId: s.studentId,
    studentName,
    weekday: s.weekday,
    startMinute: s.startMinute,
    durationMinutes: s.durationMinutes,
    fee: s.fee,
    startsOn: s.startsOn,
    endsOn: s.endsOn,
  }));
  const stored = sessionRows.map(({ s, studentName }): SessionView => ({
    id: s.id,
    slotId: s.slotId,
    slotDate: s.slotDate,
    studentId: s.studentId,
    studentName,
    date: s.date,
    startMinute: s.startMinute,
    durationMinutes: s.durationMinutes,
    fee: s.fee,
    plan: s.plan,
    cancelled: s.cancelled,
    attendance: s.attendance,
  }));
  return { sessions: expandSessions(slots, stored, from, to), slots };
}

/** Exams from `from` or today, whichever is earlier, so a later week still lists the next exams. */
async function loadExams(deps: Deps, filter: SQL | undefined, from: string): Promise<ExamView[]> {
  const today = vietnamToday();
  return deps.db
    .select({
      id: studentExams.id,
      studentId: studentExams.studentId,
      studentName: users.name,
      title: studentExams.title,
      date: studentExams.date,
      focus: studentExams.focus,
    })
    .from(studentExams)
    .innerJoin(users, eq(studentExams.studentId, users.id))
    .where(and(filter, gte(studentExams.date, from < today ? from : today)))
    .orderBy(asc(studentExams.date), asc(users.name));
}

const sessionValues = (input: SaveSessionInput) => ({
  date: input.date,
  startMinute: input.startMinute,
  durationMinutes: input.durationMinutes,
  fee: input.fee,
  plan: input.plan,
  cancelled: input.cancelled,
  attendance: input.attendance ?? (input.cancelled ? "absent" : "scheduled"),
});

const staff = requireRole("teacher", "admin");

/** Computes monthly tuition view for a teacher (own students) or admin (all students). */
export async function computeMonthlyTuition(
  deps: Deps,
  user: SessionUser,
  month: string,
): Promise<TuitionView> {
  const { from, to } = monthRange(month);
  const today = vietnamToday();
  const debt = debtMonths(month, today);
  const p = tuitionPayments;
  const [{ sessions }, earlier, payments] = await Promise.all([
    loadSessions(deps, (t) => own(t, user), from, to),
    loadSessions(
      deps,
      (t) => own(t, user),
      monthRange(debt.first).from,
      monthRange(debt.last).to,
    ),
    deps.db
      .select({
        studentId: p.studentId,
        studentName: users.name,
        month: p.month,
        amount: p.amount,
        paidOn: p.paidOn,
        note: p.note,
      })
      .from(p)
      .innerJoin(users, eq(p.studentId, users.id))
      .where(and(own(p, user), or(eq(p.month, month), between(p.month, debt.first, debt.last)))),
  ]);
  const students = tuitionStudents(month, today, sessions, earlier.sessions, payments);
  return { month, students, sessions };
}

export const scheduleRoutes = new Hono<AppEnv>()
  .get("/teacher/schedule", staff, async (c) => {
    const { from, to } = readQuery(c, scheduleQuerySchema);
    const { deps, user } = c.var;
    const [{ sessions, slots }, exams] = await Promise.all([
      loadSessions(deps, (t) => own(t, user), from, to),
      loadExams(deps, own(studentExams, user), from),
    ]);
    return c.json({ sessions, slots, exams } satisfies TeacherScheduleView);
  })

  .get("/teacher/tuition", staff, async (c) => {
    const { month } = readQuery(c, tuitionQuerySchema);
    return c.json(await computeMonthlyTuition(c.var.deps, c.var.user, month));
  })

  // Marks a month as paid, or corrects the amount: one row per student and month.
  .put("/teacher/tuition/:studentId/:month", staff, async (c) => {
    const input = await readJson(c, savePaymentSchema);
    const month = monthParam(c);
    const { deps, user } = c.var;
    const studentId = c.req.param("studentId");
    const teacherId = await teacherOf(deps, user, studentId);
    const [row] = await deps.db
      .insert(tuitionPayments)
      .values({ ...input, teacherId, studentId, month })
      .onConflictDoUpdate({
        target: [tuitionPayments.studentId, tuitionPayments.month],
        set: { ...input, updatedAt: new Date() },
      })
      .returning({ id: tuitionPayments.id });
    return c.json({ id: row!.id });
  })

  .delete("/teacher/tuition/:studentId/:month", staff, async (c) => {
    const month = monthParam(c);
    const { deps, user } = c.var;
    const p = tuitionPayments;
    const [row] = await deps.db
      .delete(p)
      .where(and(eq(p.studentId, c.req.param("studentId")), eq(p.month, month), own(p, user)))
      .returning({ id: p.id });
    if (!row) throw new HttpError(404, "not_found");
    return c.json({ ok: true });
  })

  .post("/teacher/slots", staff, async (c) => {
    const input = await readJson(c, createSlotSchema);
    const { deps, user } = c.var;
    const teacherId = await teacherOf(deps, user, input.studentId);
    const [slot] = await deps.db
      .insert(scheduleSlots)
      .values({ ...input, teacherId })
      .returning({ id: scheduleSlots.id });
    return c.json({ id: slot!.id }, 201);
  })

  // Changes the weekly lesson from a day on. Earlier lessons keep their old time and fee, so
  // the tuition of past months does not change: the old slot is closed and a new one starts.
  .patch("/teacher/slots/:id", staff, async (c) => {
    const input = await readJson(c, updateSlotSchema);
    const { deps, user } = c.var;
    const { db } = deps;
    const slot = await findSlot(deps, user, c.req.param("id"));
    if (slot.endsOn !== null && input.from > slot.endsOn) throw new HttpError(409, "slot_ended");
    const from = input.from > slot.startsOn ? input.from : slot.startsOn;
    const { weekday, startMinute, durationMinutes, fee } = input;
    const next = { weekday, startMinute, durationMinutes, fee };
    const split = from > slot.startsOn;
    const newId = split ? crypto.randomUUID() : slot.id;

    // Lessons already edited (a plan, a cancellation) move along. Whatever the teacher set by
    // hand on such a lesson stays; only values still equal to the old slot's follow the change.
    const s = classSessions;
    const shift = `${weekday - slot.weekday} days`;
    const shifted = sql`date(${s.slotDate}, ${shift})`;
    const follow = (column: SQLiteColumn, before: number, after: number) =>
      sql`case when ${column} = ${before} and ${s.date} >= ${from} then ${after} else ${column} end`;
    const moveEdited = db
      .update(s)
      .set({
        slotId: newId,
        slotDate: shifted,
        date: sql`case when ${s.date} = ${s.slotDate} and ${shifted} >= ${from} then ${shifted} else ${s.date} end`,
        startMinute: follow(s.startMinute, slot.startMinute, startMinute),
        durationMinutes: follow(s.durationMinutes, slot.durationMinutes, durationMinutes),
        fee: follow(s.fee, slot.fee, fee),
      })
      .where(and(eq(s.slotId, slot.id), gte(s.slotDate, from)));

    if (split) {
      await db.batch([
        db.insert(scheduleSlots).values({
          ...next,
          id: newId,
          teacherId: slot.teacherId,
          studentId: slot.studentId,
          startsOn: from,
          endsOn: slot.endsOn,
        }),
        moveEdited,
        db
          .update(scheduleSlots)
          .set({ endsOn: addDays(from, -1) })
          .where(eq(scheduleSlots.id, slot.id)),
      ]);
    } else {
      await db.batch([
        db.update(scheduleSlots).set(next).where(eq(scheduleSlots.id, slot.id)),
        moveEdited,
      ]);
    }
    return c.json({ id: newId });
  })

  // Stops the weekly lesson: no lessons from `from` on, earlier ones stay.
  .delete("/teacher/slots/:id", staff, async (c) => {
    const { from } = readQuery(c, stopSlotQuerySchema);
    const { deps, user } = c.var;
    const { db } = deps;
    const slot = await findSlot(deps, user, c.req.param("id"));
    const lastDay = addDays(from, -1);
    const isSlot = eq(scheduleSlots.id, slot.id);
    await db.batch([
      db
        .delete(classSessions)
        .where(
          and(
            eq(classSessions.slotId, slot.id),
            gte(classSessions.slotDate, from),
            gte(classSessions.date, from),
          ),
        ),
      from <= slot.startsOn
        ? db.delete(scheduleSlots).where(isSlot)
        : db
            .update(scheduleSlots)
            .set({ endsOn: slot.endsOn !== null && slot.endsOn < lastDay ? slot.endsOn : lastDay })
            .where(isSlot),
    ]);
    return c.json({ ok: true });
  })

  // Edits, moves or cancels one lesson of a weekly slot; `date` in the path is the slot's day.
  .put("/teacher/slots/:id/sessions/:date", staff, async (c) => {
    const input = await readJson(c, saveSessionSchema);
    const { deps, user } = c.var;
    const slotDate = dateSchema.safeParse(c.req.param("date"));
    if (!slotDate.success) throw new HttpError(400, "invalid_input");
    const slot = await findSlot(deps, user, c.req.param("id"));
    if (!slotOccursOn(slot, slotDate.data)) throw new HttpError(404, "not_found");
    const values = sessionValues(input);
    const [row] = await deps.db
      .insert(classSessions)
      .values({
        ...values,
        teacherId: slot.teacherId,
        studentId: slot.studentId,
        slotId: slot.id,
        slotDate: slotDate.data,
      })
      .onConflictDoUpdate({
        target: [classSessions.slotId, classSessions.slotDate],
        set: { ...values, updatedAt: new Date() },
      })
      .returning({ id: classSessions.id });
    return c.json({ id: row!.id });
  })

  .post("/teacher/sessions", staff, async (c) => {
    const input = await readJson(c, createSessionSchema);
    const { deps, user } = c.var;
    const teacherId = await teacherOf(deps, user, input.studentId);
    const [row] = await deps.db
      .insert(classSessions)
      .values({ ...sessionValues(input), studentId: input.studentId, teacherId })
      .returning({ id: classSessions.id });
    return c.json({ id: row!.id }, 201);
  })

  .put("/teacher/sessions/:id", staff, async (c) => {
    const input = await readJson(c, saveSessionSchema);
    const { deps, user } = c.var;
    const [row] = await deps.db
      .update(classSessions)
      .set(sessionValues(input))
      .where(and(eq(classSessions.id, c.req.param("id")), own(classSessions, user)))
      .returning({ id: classSessions.id });
    if (!row) throw new HttpError(404, "not_found");
    return c.json(row);
  })

  // One-off lessons only: deleting a weekly slot's lesson would bring its planned one back.
  .delete("/teacher/sessions/:id", staff, async (c) => {
    const { deps, user } = c.var;
    const where = and(eq(classSessions.id, c.req.param("id")), own(classSessions, user));
    const [row] = await deps.db
      .select({ slotId: classSessions.slotId })
      .from(classSessions)
      .where(where)
      .limit(1);
    if (!row) throw new HttpError(404, "not_found");
    if (row.slotId !== null) throw new HttpError(409, "weekly_session");
    await deps.db.delete(classSessions).where(where);
    return c.json({ ok: true });
  })

  .post("/teacher/exams", staff, async (c) => {
    const input = await readJson(c, createExamSchema);
    const { deps, user } = c.var;
    const teacherId = await teacherOf(deps, user, input.studentId);
    const [row] = await deps.db
      .insert(studentExams)
      .values({ ...input, teacherId })
      .returning({ id: studentExams.id });
    return c.json({ id: row!.id }, 201);
  })

  .put("/teacher/exams/:id", staff, async (c) => {
    const input = await readJson(c, saveExamSchema);
    const { deps, user } = c.var;
    const [row] = await deps.db
      .update(studentExams)
      .set(input)
      .where(and(eq(studentExams.id, c.req.param("id")), own(studentExams, user)))
      .returning({ id: studentExams.id });
    if (!row) throw new HttpError(404, "not_found");
    return c.json(row);
  })

  .delete("/teacher/exams/:id", staff, async (c) => {
    const { deps, user } = c.var;
    const [row] = await deps.db
      .delete(studentExams)
      .where(and(eq(studentExams.id, c.req.param("id")), own(studentExams, user)))
      .returning({ id: studentExams.id });
    if (!row) throw new HttpError(404, "not_found");
    return c.json({ ok: true });
  })

  // The student's own timetable. Fees are between the teacher and the parents: never sent here.
  .get("/me/schedule", requireRole("student"), async (c) => {
    const { from, to } = readQuery(c, scheduleQuerySchema);
    const { deps, user } = c.var;
    const [{ sessions }, exams] = await Promise.all([
      loadSessions(deps, (t) => eq(t.studentId, user.id), from, to),
      loadExams(deps, eq(studentExams.studentId, user.id), from),
    ]);
    return c.json({
      sessions: sessions.map((s) => ({
        date: s.date,
        startMinute: s.startMinute,
        durationMinutes: s.durationMinutes,
        plan: s.plan,
        cancelled: s.cancelled,
      })),
      exams: exams.map((e) => ({ id: e.id, title: e.title, date: e.date, focus: e.focus })),
    } satisfies MyScheduleView);
  });
