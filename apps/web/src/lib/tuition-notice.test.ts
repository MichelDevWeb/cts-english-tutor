import type { SessionView, TuitionStudent } from "@cts/shared";
import { expect, it } from "vitest";
import { noticeMessage } from "./tuition-notice";

const student: TuitionStudent = {
  studentId: "an",
  studentName: "An",
  sessions: 2,
  cancelled: 1,
  total: 400_000,
  taughtSessions: 2,
  taughtTotal: 400_000,
  payment: null,
  earlier: [{ month: "2026-11", remaining: 100_000 }],
};
const lesson = (date: string, cancelled = false) => ({ date, cancelled }) as SessionView;
const sessions = [lesson("2026-12-01"), lesson("2026-12-08", true), lesson("2026-12-15")];

it("writes what the parents owe and how to pay", () => {
  expect(noticeMessage(student, sessions, "2026-12", " VCB 0123 ")).toBe(
    [
      "Phiếu báo học phí tháng 12/2026",
      "Học sinh: An",
      "Số buổi học: 2 (01/12, 15/12)",
      "Học phí tháng 12/2026: 400.000 ₫",
      "Còn nợ tháng 11/2026: 100.000 ₫",
      "Cần đóng: 500.000 ₫",
      "",
      "VCB 0123",
    ].join("\n"),
  );
});

it("thanks the parents once everything is paid, without the teacher's note", () => {
  const paid = { ...student, payment: { amount: 500_000, paidOn: "2026-12-20", note: "riêng" } };
  const text = noticeMessage(paid, sessions, "2026-12", "VCB 0123");
  expect(text).toContain("Đã đóng cho tháng 12/2026 (ngày 20/12/2026): -500.000 ₫");
  expect(text).toContain("Đã đóng đủ");
  expect(text).not.toMatch(/riêng|VCB/);
});
