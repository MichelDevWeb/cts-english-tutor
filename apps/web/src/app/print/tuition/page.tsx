import { vietnamToday } from "@cts/shared";
import { notFound } from "next/navigation";
import { requireRole, serverApi } from "@/lib/session";
import { monthFromParam } from "@/lib/week";
import { Notice } from "./notice";

/** Phiếu báo học phí of one student for one month: print it, save it as PDF, or copy a message. */
export default async function TuitionNoticePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const me = await requireRole("teacher", "admin");
  const params = await searchParams;
  const month = monthFromParam(params.month);
  const { students, sessions } = await (await serverApi()).tuition(month);
  const student = students.find((s) => s.studentId === params.student);
  if (!student) notFound();
  return (
    <Notice
      student={student}
      sessions={sessions.filter((s) => s.studentId === student.studentId)}
      month={month}
      today={vietnamToday()}
      userId={me.id}
      // An admin may print it for a teacher whose name is not known here.
      teacherName={me.role === "teacher" ? me.name : null}
    />
  );
}
