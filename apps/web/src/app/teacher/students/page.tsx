import { addDays, vietnamToday } from "@cts/shared";
import { PageHeader } from "@/components/page-header";
import { Card, EmptyState } from "@/components/ui";
import { t } from "@/lib/i18n";
import { serverApi } from "@/lib/session";
import { StudentTable } from "../student-table";

export default async function StudentsPage() {
  const api = await serverApi();
  const today = vietnamToday();
  const [{ students }, results, schedule] = await Promise.all([
    api.listStudents(),
    api.classResults(),
    api.teacherSchedule({ from: today, to: addDays(today, 13) }),
  ]);
  return (
    <>
      <PageHeader title={t.nav.students} intro={t.teacher.studentsIntro} />
      {students.length === 0 ? (
        <Card>
          <EmptyState text={t.teacher.noStudents} />
        </Card>
      ) : (
        <StudentTable
          students={students}
          progress={results.students}
          sessions={schedule.sessions}
          withUsername
        />
      )}
    </>
  );
}
