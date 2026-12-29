import {
  formatDay,
  formatMonth,
  formatVnd,
  tuitionBalance,
  type SessionView,
  type TuitionStudent,
} from "@cts/shared";
import { t } from "./i18n";

export interface NoticeLine {
  label: string;
  value: string;
}

/** The sums of a notice: this month, what earlier months left, what was paid (negative). */
export function noticeLines(student: TuitionStudent, month: string): NoticeLine[] {
  const lines = [
    {
      label: `${t.tuition.noticeMonthTotal} ${formatMonth(month)}`,
      value: formatVnd(student.total),
    },
  ];
  for (const e of student.earlier) {
    lines.push({
      label: `${e.remaining > 0 ? t.tuition.noticeEarlier : t.tuition.noticeOverpaid} ${formatMonth(e.month)}`,
      value: formatVnd(e.remaining),
    });
  }
  if (student.payment) {
    lines.push({
      label: `${t.tuition.noticePaid} ${formatMonth(month)} (${t.tuition.noticePaidOn} ${formatDay(student.payment.paidOn)})`,
      value: formatVnd(-student.payment.amount),
    });
  }
  return lines;
}

/** Last line of a notice: the sum to pay, or that nothing is left. */
export function noticeResult(student: TuitionStudent): string {
  const { due } = tuitionBalance(student);
  return due > 0 ? `${t.tuition.noticeDue}: ${formatVnd(due)}` : t.tuition.noticeSettled;
}

/** The notice as a chat message. The teacher's own payment note stays out: it is not for parents. */
export function noticeMessage(
  student: TuitionStudent,
  sessions: SessionView[],
  month: string,
  paymentInfo: string,
): string {
  const days = sessions.filter((s) => !s.cancelled).map((s) => formatDay(s.date).slice(0, 5));
  return [
    `${t.tuition.noticeTitle} ${t.tuition.month.toLowerCase()} ${formatMonth(month)}`,
    `${t.tuition.noticeStudent}: ${student.studentName}`,
    `${t.tuition.noticeSessions}: ${days.length}${days.length ? ` (${days.join(", ")})` : ""}`,
    ...noticeLines(student, month).map((l) => `${l.label}: ${l.value}`),
    noticeResult(student),
    ...(paymentInfo.trim() && tuitionBalance(student).due > 0 ? ["", paymentInfo.trim()] : []),
  ].join("\n");
}
