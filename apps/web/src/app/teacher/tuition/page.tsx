import { addMonths, formatDay, formatVnd, isoWeekday, timeRange } from "@cts/shared";
import Link from "next/link";
import { DataTable } from "@/components/data-table";
import { PageHeader } from "@/components/page-header";
import { PeriodNav } from "@/components/period-nav";
import { Badge, Card, EmptyState } from "@/components/ui";
import { t } from "@/lib/i18n";
import { serverApi } from "@/lib/session";
import { monthFromParam } from "@/lib/week";

const WEEKDAYS = t.schedule.weekdays.split("|");

/** Học phí: each student's total for a month, and the lessons behind one student's total. */
export default async function TuitionPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const month = monthFromParam(params.month);
  const { students, sessions } = await (await serverApi()).tuition(month);
  const selected = students.find((s) => s.studentId === params.student);
  const sum = (key: "sessions" | "cancelled" | "taughtTotal" | "total") =>
    students.reduce((n, s) => n + s[key], 0);
  const href = (m: string, studentId = selected?.studentId) =>
    `/teacher/tuition?month=${m}${studentId ? `&student=${studentId}` : ""}`;
  const [year, monthNumber] = month.split("-");

  return (
    <>
      <PageHeader title={t.tuition.title} intro={t.tuition.intro} pose="wink" />
      <section className="space-y-4">
        <PeriodNav
          label={`${t.tuition.month} ${monthNumber}/${year}`}
          previous={{ href: href(addMonths(month, -1)), label: t.tuition.previousMonth }}
          next={{ href: href(addMonths(month, 1)), label: t.tuition.nextMonth }}
        />
        {students.length === 0 ? (
          <Card>
            <EmptyState text={t.tuition.empty} />
          </Card>
        ) : (
          <DataTable
            head={[
              t.roles.student,
              t.tuition.sessions,
              t.tuition.cancelled,
              t.tuition.taught,
              t.tuition.total,
              "",
            ]}
          >
            {students.map((s) => (
              <tr key={s.studentId}>
                <td className="font-bold">{s.studentName}</td>
                <td>{s.sessions}</td>
                <td>{s.cancelled}</td>
                <td>{formatVnd(s.taughtTotal)}</td>
                <td className="font-extrabold">{formatVnd(s.total)}</td>
                <td>
                  <Link
                    href={href(month, s.studentId)}
                    className="font-bold text-primary-dark hover:underline"
                  >
                    {t.tuition.viewSessions}
                  </Link>
                </td>
              </tr>
            ))}
            <tr className="bg-canvas font-extrabold">
              <td>{t.tuition.sum}</td>
              <td>{sum("sessions")}</td>
              <td>{sum("cancelled")}</td>
              <td>{formatVnd(sum("taughtTotal"))}</td>
              <td>{formatVnd(sum("total"))}</td>
              <td />
            </tr>
          </DataTable>
        )}
      </section>
      {selected && (
        <section className="space-y-3">
          <h2 className="text-xl font-extrabold">
            {t.tuition.detail} {selected.studentName}
          </h2>
          <DataTable head={[t.schedule.date, t.schedule.time, t.schedule.plan, t.tuition.fee]}>
            {sessions
              .filter((s) => s.studentId === selected.studentId)
              .map((s) => (
                <tr key={s.id ?? `${s.slotId}:${s.slotDate}`}>
                  <td className="font-bold">
                    <Link
                      href={`/teacher/schedule?week=${s.date}&student=${s.studentId}`}
                      className="hover:underline"
                    >
                      {WEEKDAYS[isoWeekday(s.date) - 1]}, {formatDay(s.date)}
                    </Link>
                  </td>
                  <td>{timeRange(s)}</td>
                  <td className="max-w-sm whitespace-pre-line wrap-break-word">{s.plan}</td>
                  <td>{s.cancelled ? <Badge>{t.schedule.cancelled}</Badge> : formatVnd(s.fee)}</td>
                </tr>
              ))}
          </DataTable>
        </section>
      )}
    </>
  );
}
