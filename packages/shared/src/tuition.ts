import { z } from "zod";
import { addMonths, dateSchema, tuitionRows, type SessionView, type TuitionRow } from "./schedule";

/**
 * Tuition that parents have paid. One payment is kept per student and month: `amount` is all the
 * money received for that month, so paying in parts means raising it. What is still owed is never
 * stored: it is the month's lesson fees minus `amount`, and follows later changes to the lessons.
 */

export const MAX_PAYMENT = 1_000_000_000;

/** Body of PUT /api/teacher/tuition/:studentId/:month. */
export const savePaymentSchema = z.object({
  /** VND received for the month so far. */
  amount: z.number().int().min(1).max(MAX_PAYMENT),
  paidOn: dateSchema,
  note: z.string().trim().max(500),
});
export type TuitionPayment = z.infer<typeof savePaymentSchema>;

export interface TuitionStudent extends TuitionRow {
  payment: TuitionPayment | null;
  /** Earlier months that are not settled, oldest first; negative when too much was paid. */
  earlier: { month: string; remaining: number }[];
}

export interface TuitionView {
  month: string;
  students: TuitionStudent[];
  /** Every lesson of the month, cancelled ones included, by date. */
  sessions: SessionView[];
}

/** How many earlier months are checked for unpaid tuition. */
export const DEBT_MONTHS = 12;

/**
 * Earlier months whose debt is shown next to `month` (both ends included). Months after the
 * current one are left out: nobody owes for lessons that are only planned.
 */
export function debtMonths(month: string, today: string): { first: string; last: string } {
  const current = today.slice(0, 7);
  const last = month > current ? current : addMonths(month, -1);
  return { first: addMonths(last, 1 - DEBT_MONTHS), last };
}

/** The rows of the tuition page: the month's totals, its payments and what earlier months owe. */
export function tuitionStudents(
  month: string,
  today: string,
  sessions: SessionView[],
  earlierSessions: SessionView[],
  payments: (TuitionPayment & { studentId: string; studentName: string; month: string })[],
): TuitionStudent[] {
  const students = new Map<string, TuitionStudent>(
    tuitionRows(sessions, today).map((r) => [r.studentId, { ...r, payment: null, earlier: [] }]),
  );
  // Someone without lessons this month still shows up when they paid for it or owe from before.
  const rowOf = (s: { studentId: string; studentName: string }) => {
    const row = students.get(s.studentId) ?? {
      studentId: s.studentId,
      studentName: s.studentName,
      sessions: 0,
      cancelled: 0,
      total: 0,
      taughtSessions: 0,
      taughtTotal: 0,
      payment: null,
      earlier: [],
    };
    students.set(s.studentId, row);
    return row;
  };

  const balances = new Map<
    string,
    { studentId: string; studentName: string; months: Map<string, number> }
  >();
  const addBalance = (
    { studentId, studentName }: { studentId: string; studentName: string },
    m: string,
    amount: number,
  ) => {
    const b = balances.get(studentId) ?? { studentId, studentName, months: new Map() };
    balances.set(studentId, b);
    b.months.set(m, (b.months.get(m) ?? 0) + amount);
  };
  for (const s of earlierSessions) if (!s.cancelled) addBalance(s, s.date.slice(0, 7), s.fee);
  for (const p of payments) {
    if (p.month === month) {
      rowOf(p).payment = { amount: p.amount, paidOn: p.paidOn, note: p.note };
    } else {
      addBalance(p, p.month, -p.amount);
    }
  }
  for (const b of balances.values()) {
    const earlier = [...b.months]
      .filter(([, remaining]) => remaining !== 0)
      .map(([m, remaining]) => ({ month: m, remaining }))
      .sort((x, y) => x.month.localeCompare(y.month));
    // An overpaid month that covers an underpaid one leaves nothing to show.
    if (earlier.reduce((n, e) => n + e.remaining, 0) !== 0) rowOf(b).earlier = earlier;
  }
  return [...students.values()].sort((a, b) => a.studentName.localeCompare(b.studentName, "vi"));
}

export type PaymentStatus = "none" | "unpaid" | "partial" | "paid";

export interface TuitionBalance {
  paid: number;
  /** Owed from earlier months; negative when the parents paid too much. */
  carried: number;
  /** Everything still to collect up to and including this month; negative when overpaid. */
  due: number;
  /** Of this month alone. */
  status: PaymentStatus;
}

export function tuitionBalance(
  s: Pick<TuitionStudent, "total" | "payment" | "earlier">,
): TuitionBalance {
  const paid = s.payment?.amount ?? 0;
  const carried = s.earlier.reduce((n, e) => n + e.remaining, 0);
  const due = s.total - paid + carried;
  let status: PaymentStatus = "unpaid";
  if (s.total === 0 && paid === 0) status = "none";
  else if (paid >= s.total || due <= 0) status = "paid";
  else if (paid > 0) status = "partial";
  return { paid, carried, due, status };
}

/** "2026-12" → "12/2026" */
export function formatMonth(month: string): string {
  return month.split("-").reverse().join("/");
}
