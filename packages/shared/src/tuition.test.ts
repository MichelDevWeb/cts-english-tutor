import { describe, expect, it } from "vitest";
import { formatVndInput, parseVndInput } from "./schedule";
import type { SessionView } from "./schedule";
import { debtMonths, tuitionBalance, tuitionStudents } from "./tuition";

const lesson = (date: string, fee = 200_000, over: Partial<SessionView> = {}): SessionView => ({
  id: date,
  slotId: null,
  slotDate: null,
  studentId: "an",
  studentName: "An",
  date,
  startMinute: 1080,
  durationMinutes: 90,
  fee,
  plan: "",
  cancelled: false,
  attendance: "scheduled",
  ...over,
});
const paid = (month: string, amount: number, over = {}) => ({
  studentId: "an",
  studentName: "An",
  month,
  amount,
  paidOn: "2026-12-20",
  note: "",
  ...over,
});
const today = "2026-12-29";
const december = (earlier: SessionView[], payments: ReturnType<typeof paid>[]) =>
  tuitionStudents("2026-12", today, [lesson("2026-12-01", 300_000)], earlier, payments);

it("checks 12 earlier months, and never months that have not started", () => {
  expect(debtMonths("2026-12", today)).toEqual({ first: "2025-12", last: "2026-11" });
  expect(debtMonths("2027-01", today)).toEqual({ first: "2026-01", last: "2026-12" });
  expect(debtMonths("2027-06", today)).toEqual({ first: "2026-01", last: "2026-12" });
});

describe("tuition balance", () => {
  it("goes from unpaid to partly paid to paid", () => {
    const status = (...p: ReturnType<typeof paid>[]) => tuitionBalance(december([], p)[0]!);
    expect(status()).toEqual({ paid: 0, carried: 0, due: 300_000, status: "unpaid" });
    expect(status(paid("2026-12", 100_000))).toMatchObject({ due: 200_000, status: "partial" });
    expect(status(paid("2026-12", 300_000))).toMatchObject({ due: 0, status: "paid" });
  });

  it("adds what earlier months still owe, cancelled lessons left out", () => {
    const [an] = december(
      [
        lesson("2026-10-05"),
        lesson("2026-11-05"),
        lesson("2026-11-12", 200_000, { cancelled: true }),
      ],
      [paid("2026-10", 200_000), paid("2026-11", 50_000), paid("2026-12", 300_000)],
    );
    expect(an!.earlier).toEqual([{ month: "2026-11", remaining: 150_000 }]);
    expect(tuitionBalance(an!)).toMatchObject({ carried: 150_000, due: 150_000, status: "paid" });
  });

  it("counts an overpaid month towards the next one", () => {
    const [an] = december(
      [lesson("2026-11-05")],
      [paid("2026-11", 260_000), paid("2026-12", 240_000)],
    );
    expect(tuitionBalance(an!)).toEqual({
      paid: 240_000,
      carried: -60_000,
      due: 0,
      status: "paid",
    });
  });

  it("keeps a student who stopped but still owes, and drops one who settled", () => {
    const binh = { studentId: "binh", studentName: "Bình" };
    const chi = { studentId: "chi", studentName: "Chi" };
    const rows = december(
      [lesson("2026-11-05", 200_000, binh), lesson("2026-11-05", 200_000, chi)],
      [paid("2026-11", 200_000, chi)],
    );
    expect(rows.map((r) => [r.studentName, r.total, tuitionBalance(r).due])).toEqual([
      ["An", 300_000, 300_000],
      ["Bình", 0, 200_000],
    ]);
    expect(tuitionBalance(rows[1]!).status).toBe("none");
  });
});

it("formats and parses VND input strings", () => {
  expect(formatVndInput("")).toBe("");
  expect(formatVndInput("000")).toBe("0");
  expect(formatVndInput("1000000")).toBe("1.000.000");
  expect(formatVndInput("250.000đ")).toBe("250.000");
  expect(parseVndInput("1.000.000")).toBe(1_000_000);
  expect(parseVndInput("")).toBe(0);
});
