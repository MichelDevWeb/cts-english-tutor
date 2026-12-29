import {
  formatDay,
  formatScore,
  isoWeekday,
  minuteToTime,
  nextSession,
  type SessionView,
  type StudentProgressRow,
  type StudentSummary,
} from "@cts/shared";
import Link from "next/link";
import { DataTable } from "@/components/data-table";
import { Avatar, Badge, ProgressBar } from "@/components/ui";
import { t } from "@/lib/i18n";

const WEEKDAYS = t.schedule.weekdays.split("|");

/** Students with their progress, average, next lesson and what needs attention. */
export function StudentTable({
  students,
  progress,
  sessions,
  withUsername = false,
}: {
  students: StudentSummary[];
  progress: StudentProgressRow[];
  /** Lessons of the coming days. */
  sessions: SessionView[];
  withUsername?: boolean;
}) {
  const byId = new Map(progress.map((p) => [p.studentId, p]));
  return (
    <DataTable
      head={[
        t.roles.student,
        ...(withUsername ? [t.teacher.username] : []),
        t.teacher.grade,
        t.teacher.submittedOf,
        t.results.average,
        t.teacher.nextLesson,
        t.teacher.notes,
      ]}
    >
      {students.map((s) => {
        const p = byId.get(s.id);
        const lesson = nextSession(sessions.filter((x) => x.studentId === s.id));
        const toGrade = p?.toGrade.reduce((n, g) => n + g.answers, 0) ?? 0;
        return (
          <tr key={s.id}>
            <td>
              <Link
                href={`/teacher/students/${s.id}`}
                className="flex items-center gap-3 font-extrabold hover:underline"
              >
                <Avatar name={s.name} />
                {s.name}
              </Link>
            </td>
            {withUsername && <td className="font-mono">{s.username}</td>}
            <td>{s.gradeId.replace("grade:", "")}</td>
            <td>
              {p && p.assigned > 0 ? (
                <span className="flex items-center gap-3">
                  <span className="w-20">
                    <ProgressBar value={p.submitted / p.assigned} label={t.teacher.submittedOf} />
                  </span>
                  {p.submitted}/{p.assigned}
                </span>
              ) : (
                <span className="text-muted">{t.results.noScore}</span>
              )}
            </td>
            <td className="font-extrabold">
              {p && p.averageTen !== null ? formatScore(p.averageTen) : t.results.noScore}
            </td>
            <td>
              {lesson ? (
                <>
                  {WEEKDAYS[isoWeekday(lesson.date) - 1]}, {formatDay(lesson.date).slice(0, 5)}
                  <span className="block text-muted">{minuteToTime(lesson.startMinute)}</span>
                </>
              ) : (
                <span className="text-muted">{t.results.noScore}</span>
              )}
            </td>
            <td>
              <span className="flex flex-wrap gap-1">
                {p && p.overdue > 0 && (
                  <Badge tone="danger">
                    {t.teacher.overdueCount.replace("{n}", String(p.overdue))}
                  </Badge>
                )}
                {toGrade > 0 && (
                  <Badge tone="accent">
                    {t.teacher.toGradeCount.replace("{n}", String(toGrade))}
                  </Badge>
                )}
              </span>
            </td>
          </tr>
        );
      })}
    </DataTable>
  );
}
