import { addDays, vietnamToday } from "@cts/shared";
import { PageHeader } from "@/components/page-header";
import { Card, EmptyState } from "@/components/ui";
import { t } from "@/lib/i18n";
import { serverApi } from "@/lib/session";
import { weekFromParam } from "@/lib/week";
import { ScheduleBoard } from "./schedule-board";

/** Thời khoá biểu: one week of lessons for every student, weekly slots and coming exams. */
export default async function SchedulePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const monday = weekFromParam(params.week);
  const api = await serverApi();
  const [{ students }, view] = await Promise.all([
    api.listStudents(),
    api.teacherSchedule({ from: monday, to: addDays(monday, 6) }),
  ]);
  return (
    <>
      <PageHeader title={t.schedule.title} intro={t.schedule.intro} pose="read" />
      {students.length === 0 ? (
        <Card>
          <EmptyState text={t.schedule.noStudents} />
        </Card>
      ) : (
        <ScheduleBoard
          monday={monday}
          today={vietnamToday()}
          students={students}
          studentId={students.find((s) => s.id === params.student)?.id ?? null}
          view={view}
        />
      )}
    </>
  );
}
