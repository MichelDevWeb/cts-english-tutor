import { addDays, daysBetween, formatDay, isoWeekday, timeRange, vietnamToday } from "@cts/shared";
import { PageHeader } from "@/components/page-header";
import { PeriodNav } from "@/components/period-nav";
import { Badge, Card, CountTile, EmptyState } from "@/components/ui";
import { WeekStrip } from "@/components/week-strip";
import { t } from "@/lib/i18n";
import { serverApi } from "@/lib/session";
import { weekFromParam } from "@/lib/week";

const WEEKDAYS = t.schedule.weekdays.split("|");

/** Lịch học: the student's lessons of one week and their coming exams. */
export default async function StudentSchedule({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const monday = weekFromParam((await searchParams).week);
  const sunday = addDays(monday, 6);
  const today = vietnamToday();
  const { sessions, exams } = await (await serverApi()).mySchedule({ from: monday, to: sunday });
  const upcoming = exams.filter((e) => e.date >= today);
  const href = (week: string) => `/student/schedule?week=${week}`;

  return (
    <>
      <PageHeader title={t.nav.mySchedule} intro={t.schedule.myIntro} />
      {upcoming.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-2xl font-extrabold">{t.schedule.examsTitle}</h2>
          <ul className="space-y-3 text-lg">
            {upcoming.map((e) => {
              const days = daysBetween(today, e.date);
              return (
                <li
                  key={e.id}
                  className="flex gap-4 rounded-card border border-b-4 border-accent-edge bg-accent-soft p-4 [&>span]:bg-white"
                >
                  <CountTile value={days} unit={t.teacher.days} />
                  <div className="min-w-0">
                    <p className="font-extrabold wrap-break-word">{e.title}</p>
                    <p className="text-accent-dark">
                      {formatDay(e.date)}
                      {days === 0 && ` · ${t.schedule.examToday}`}
                    </p>
                    {e.focus && (
                      <p className="whitespace-pre-line wrap-break-word">
                        {t.schedule.examFocus}: {e.focus}
                      </p>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      )}
      <section className="space-y-4">
        <PeriodNav
          label={`${formatDay(monday).slice(0, 5)} – ${formatDay(sunday)}`}
          previous={{ href: href(addDays(monday, -7)), label: t.schedule.previousWeek }}
          next={{ href: href(addDays(monday, 7)), label: t.schedule.nextWeek }}
        />
        <Card play>
          <WeekStrip
            monday={monday}
            today={today}
            marked={new Set(sessions.filter((s) => !s.cancelled).map((s) => s.date))}
          />
          {sessions.length === 0 ? (
            <EmptyState text={t.schedule.myEmpty} />
          ) : (
            <ul className="mt-3 divide-y divide-line border-t border-line text-lg">
              {sessions.map((s, i) => (
                <li key={`${s.date}:${i}`} className="space-y-1 py-4">
                  <p className="flex flex-wrap items-center gap-x-3 gap-y-1 font-extrabold">
                    {WEEKDAYS[isoWeekday(s.date) - 1]}, {formatDay(s.date).slice(0, 5)}
                    <span className={s.cancelled ? "line-through" : "text-primary-dark"}>
                      {timeRange(s)}
                    </span>
                    {s.date === today && <Badge tone="primary">{t.schedule.today}</Badge>}
                    {s.cancelled && <Badge>{t.schedule.off}</Badge>}
                  </p>
                  {s.plan && <p className="whitespace-pre-line wrap-break-word">{s.plan}</p>}
                </li>
              ))}
            </ul>
          )}
        </Card>
      </section>
    </>
  );
}
