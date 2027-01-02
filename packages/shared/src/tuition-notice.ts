import { messages, type Messages } from "./i18n";
import { formatDay, formatVnd } from "./schedule";
import { formatMonth, tuitionBalance, type TuitionStudent } from "./tuition";

export interface NoticeLine {
  label: string;
  value: string;
}

export type TuitionNoticeLabels = Messages["tuition"];

const defaultLabels: TuitionNoticeLabels = messages("vi").tuition;

/** The sums of a notice: this month, what earlier months left, what was paid (negative). */
export function noticeLines(
  student: TuitionStudent,
  month: string,
  labels: TuitionNoticeLabels = defaultLabels,
): NoticeLine[] {
  const lines = [
    {
      label: `${labels.noticeMonthTotal} ${formatMonth(month)}`,
      value: formatVnd(student.total),
    },
  ];
  for (const e of student.earlier) {
    lines.push({
      label: `${e.remaining > 0 ? labels.noticeEarlier : labels.noticeOverpaid} ${formatMonth(e.month)}`,
      value: formatVnd(e.remaining),
    });
  }
  if (student.payment) {
    lines.push({
      label: `${labels.noticePaid} ${formatMonth(month)} (${labels.noticePaidOn} ${formatDay(student.payment.paidOn)})`,
      value: formatVnd(-student.payment.amount),
    });
  }
  return lines;
}

/** Last line of a notice: the sum to pay, or that nothing is left. */
export function noticeResult(
  student: TuitionStudent,
  labels: TuitionNoticeLabels = defaultLabels,
): string {
  const { due } = tuitionBalance(student);
  return due > 0 ? `${labels.noticeDue}: ${formatVnd(due)}` : labels.noticeSettled;
}

/** The notice as a chat message. The teacher's own payment note stays out: it is not for parents. */
export function noticeMessage(
  student: TuitionStudent,
  sessions: { date: string; cancelled: boolean }[],
  month: string,
  paymentInfo: string,
  labels: TuitionNoticeLabels = defaultLabels,
): string {
  const days = sessions.filter((s) => !s.cancelled).map((s) => formatDay(s.date).slice(0, 5));
  return [
    `${labels.noticeTitle} ${labels.month.toLowerCase()} ${formatMonth(month)}`,
    `${labels.noticeStudent}: ${student.studentName}`,
    `${labels.noticeSessions}: ${days.length}${days.length ? ` (${days.join(", ")})` : ""}`,
    ...noticeLines(student, month, labels).map((l) => `${l.label}: ${l.value}`),
    noticeResult(student, labels),
    ...(paymentInfo.trim() && tuitionBalance(student).due > 0 ? ["", paymentInfo.trim()] : []),
  ].join("\n");
}
