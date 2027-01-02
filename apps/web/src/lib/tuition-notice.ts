import {
  noticeLines as sharedNoticeLines,
  noticeMessage as sharedNoticeMessage,
  noticeResult as sharedNoticeResult,
  type NoticeLine,
  type SessionView,
  type TuitionStudent,
} from "@cts/shared";
import { t } from "./i18n";

export type { NoticeLine };

/** The sums of a notice: this month, what earlier months left, what was paid (negative). */
export function noticeLines(student: TuitionStudent, month: string): NoticeLine[] {
  return sharedNoticeLines(student, month, t.tuition);
}

/** Last line of a notice: the sum to pay, or that nothing is left. */
export function noticeResult(student: TuitionStudent): string {
  return sharedNoticeResult(student, t.tuition);
}

/** The notice as a chat message. The teacher's own payment note stays out: it is not for parents. */
export function noticeMessage(
  student: TuitionStudent,
  sessions: SessionView[],
  month: string,
  paymentInfo: string,
): string {
  return sharedNoticeMessage(student, sessions, month, paymentInfo, t.tuition);
}
