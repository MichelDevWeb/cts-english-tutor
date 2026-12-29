import type { ExamView } from "@cts/shared";

/** The student's first exam on or after `date` (`exams` is sorted by date). */
export function nextExam(exams: ExamView[], studentId: string, date: string) {
  return exams.find((e) => e.studentId === studentId && e.date >= date);
}
