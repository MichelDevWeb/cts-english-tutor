import { describe, expect, it } from "vitest";
import {
  addMonths,
  expandSessions,
  formatVnd,
  isoWeekday,
  minuteToTime,
  mondayOf,
  monthRange,
  scheduleQuerySchema,
  sessionsOverlap,
  createSlotSchema,
  timeToMinute,
  tuitionRows,
  vietnamToday,
  type SessionView,
  type SlotView,
  nextSession,
} from "./schedule";

const slot = (over: Partial<SlotView> = {}): SlotView => ({
  id: "s1",
  studentId: "an",
  studentName: "An",
  weekday: 2,
  startMinute: 18 * 60,
  durationMinutes: 90,
  fee: 200_000,
  startsOn: "2027-01-01",
  endsOn: null,
  ...over,
});
const session = (over: Partial<SessionView> = {}): SessionView => ({
  id: "x",
  slotId: "s1",
  slotDate: "2027-01-05",
  studentId: "an",
  studentName: "An",
  date: "2027-01-05",
  startMinute: 18 * 60,
  durationMinutes: 90,
  fee: 200_000,
  plan: "",
  cancelled: false,
  attendance: "scheduled",
  ...over,
});
const dates = (list: SessionView[]) => list.map((s) => s.date);

describe("dates", () => {
  it("handles weeks, months and Vietnam midnight", () => {
    expect(isoWeekday("2027-01-03")).toBe(7);
    expect(mondayOf("2027-01-03")).toBe("2026-12-28");
    expect(mondayOf("2027-01-04")).toBe("2027-01-04");
    expect(monthRange("2028-02")).toEqual({ from: "2028-02-01", to: "2028-02-29" });
    expect(addMonths("2026-12", 1)).toBe("2027-01");
    expect(addMonths("2027-01", -1)).toBe("2026-12");
    expect(vietnamToday(new Date("2026-12-31T16:59:00Z"))).toBe("2026-12-31");
    expect(vietnamToday(new Date("2026-12-31T17:00:00Z"))).toBe("2027-01-01");
    expect(minuteToTime(timeToMinute("08:05"))).toBe("08:05");
    expect(formatVnd(1_250_000)).toBe("1.250.000 ₫");
    expect(formatVnd(0)).toBe("0 ₫");
  });

  it("limits ranges and lessons that cross midnight", () => {
    expect(scheduleQuerySchema.safeParse({ from: "2027-01-01", to: "2027-03-03" }).success).toBe(
      true,
    );
    expect(scheduleQuerySchema.safeParse({ from: "2027-01-01", to: "2027-03-04" }).success).toBe(
      false,
    );
    expect(scheduleQuerySchema.safeParse({ from: "2027-01-02", to: "2027-01-01" }).success).toBe(
      false,
    );
    expect(createSlotSchema.safeParse(slot({ startMinute: 23 * 60 })).success).toBe(false);
  });
});

describe("expandSessions", () => {
  it("repeats a slot weekly between its first and last day", () => {
    const s = slot({ startsOn: "2027-01-06", endsOn: "2027-01-26" });
    expect(dates(expandSessions([s], [], "2027-01-01", "2027-01-31"))).toEqual([
      "2027-01-12",
      "2027-01-19",
      "2027-01-26",
    ]);
  });

  it("replaces an occurrence with its stored lesson, also when it moved out of the range", () => {
    const moved = session({ date: "2027-01-13", plan: "Unit 7" });
    const week1 = expandSessions([slot()], [moved], "2027-01-04", "2027-01-10");
    expect(week1).toEqual([]);
    const week2 = expandSessions([slot()], [moved], "2027-01-11", "2027-01-17");
    expect(week2.map((s) => [s.date, s.plan])).toEqual([
      ["2027-01-12", ""],
      ["2027-01-13", "Unit 7"],
    ]);
  });
});

it("detects lessons at the same time, but not back to back or cancelled ones", () => {
  const a = session();
  const at = (startMinute: number, over = {}) => session({ id: "y", startMinute, ...over });
  expect(sessionsOverlap(a, at(19 * 60))).toBe(true);
  expect(sessionsOverlap(a, at(19 * 60 + 30))).toBe(false);
  expect(sessionsOverlap(a, at(19 * 60, { cancelled: true }))).toBe(false);
  expect(sessionsOverlap(a, at(19 * 60, { date: "2027-01-06" }))).toBe(false);
});

it("sums fees per student without cancelled lessons", () => {
  const rows = tuitionRows(
    [
      session({ date: "2027-01-05" }),
      session({ date: "2027-01-12", cancelled: true }),
      session({ date: "2027-01-19", fee: 250_000 }),
      session({ date: "2027-01-06", studentId: "binh", studentName: "Bình", fee: 150_000 }),
    ],
    "2027-01-12",
  );
  expect(rows).toEqual([
    {
      studentId: "an",
      studentName: "An",
      sessions: 2,
      cancelled: 1,
      total: 450_000,
      taughtSessions: 1,
      taughtTotal: 200_000,
    },
    {
      studentId: "binh",
      studentName: "Bình",
      sessions: 1,
      cancelled: 0,
      total: 150_000,
      taughtSessions: 1,
      taughtTotal: 150_000,
    },
  ]);
});

describe("nextSession", () => {
  it("skips lessons that ended or were cancelled, using Vietnam time", () => {
    const lesson = (date: string, startMinute: number, cancelled = false) => ({
      date,
      startMinute,
      durationMinutes: 90,
      cancelled,
    });
    // 19:00 in Vietnam on 5 January.
    const now = new Date("2027-01-05T12:00:00Z");
    const running = lesson("2027-01-05", 1080);
    const later = lesson("2027-01-08", 1080);
    expect(nextSession([later, running], now)).toBe(running);
    expect(nextSession([later, lesson("2027-01-05", 1000)], now)).toBe(later);
    expect(nextSession([lesson("2027-01-05", 1200, true)], now)).toBeUndefined();
  });
});
