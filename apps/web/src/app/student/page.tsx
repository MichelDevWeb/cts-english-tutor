import {
  addDays,
  averageTen,
  daysBetween,
  formatDay,
  formatScore,
  isoWeekday,
  mondayOf,
  nextSession,
  timeRange,
  vietnamToday,
} from "@cts/shared";
import { ClipboardCheck, Clock, GraduationCap, Play, Target } from "lucide-react";
import Link from "next/link";
import { Mascot } from "@/components/mascot";
import { PageHeader } from "@/components/page-header";
import { buttonClass, Card, EmptyState, MoreLink, SectionTitle, StatTile } from "@/components/ui";
import { WeekStrip } from "@/components/week-strip";
import { t } from "@/lib/i18n";
import { getMe, serverApi } from "@/lib/session";
import { AssignmentRows } from "./assignment-rows";

const WEEKDAYS = t.schedule.weekdays.split("|");
const MAX_TODO = 4;

/** Hôm nay: one exercise to do now, then the rest, the results and this week's lessons. */
export default async function StudentHome() {
  const today = vietnamToday();
  const monday = mondayOf(today);
  const [me, { assignments }, schedule] = await Promise.all([
    getMe(),
    serverApi().then((api) => api.myAssignments()),
    // Two weeks, so the next lesson shows on a Sunday too.
    serverApi().then((api) => api.mySchedule({ from: monday, to: addDays(monday, 13) })),
  ]);
  const todo = assignments.filter((a) => a.status === "assigned" || a.status === "in_progress");
  // The draft first, else the one due soonest.
  const first =
    todo.find((a) => a.status === "in_progress") ??
    [...todo].sort((a, b) => (a.dueAt ?? "9999").localeCompare(b.dueAt ?? "9999"))[0];
  const rest = todo.filter((a) => a !== first);
  // Work that waits for the teacher has no final score yet.
  const average = averageTen(
    assignments.flatMap((a) => (a.status === "graded" ? (a.scoreTen ?? []) : [])),
  );
  const lesson = nextSession(schedule.sessions);
  const exam = schedule.exams.find((e) => e.date >= today);
  const marked = new Set(schedule.sessions.filter((s) => !s.cancelled).map((s) => s.date));

  return (
    <>
      <PageHeader title={`${t.student.hello} ${me?.name}!`} />
      {first ? (
        <section className="flex items-center justify-between gap-6 rounded-[1.75rem] bg-primary-dark p-6 text-white sm:p-9">
          <div className="min-w-0 flex-1 space-y-4">
            <div>
              <p className="font-bold text-primary-soft">
                {first.status === "in_progress" ? t.student.resumeTitle : t.student.nextTitle}
              </p>
              <h2 className="text-2xl font-extrabold wrap-break-word sm:text-3xl">{first.title}</h2>
            </div>
            <div className="flex max-w-sm items-center gap-3 font-bold">
              {first.status === "in_progress" && (
                <span aria-hidden className="h-3 flex-1 overflow-hidden rounded-full bg-black/25">
                  <span
                    className="block h-full rounded-full bg-accent"
                    style={{ width: `${(100 * first.answered) / first.questionCount}%` }}
                  />
                </span>
              )}
              <span>
                {first.status === "in_progress" && `${first.answered}/`}
                {first.questionCount} {t.learn.questionsCount}
              </span>
            </div>
            <Link href={`/student/assignments/${first.id}`} className={buttonClass("accent", "lg")}>
              <Play size={22} />
              {first.status === "in_progress" ? t.play.resume : t.play.start}
            </Link>
          </div>
          <span className="hidden shrink-0 rounded-full bg-white/10 p-3 sm:block">
            <Mascot pose="cheer" className="size-44" />
          </span>
        </section>
      ) : (
        <Card play>
          <EmptyState text={t.student.free} pose="love" />
        </Card>
      )}

      <div className="grid gap-x-6 gap-y-8 lg:grid-cols-[3fr_2fr]">
        <div className="min-w-0 space-y-8">
          {rest.length > 0 && (
            <section className="space-y-2">
              <SectionTitle title={t.student.todoTitle}>
                <MoreLink href="/student/assignments">{t.student.allAssignments}</MoreLink>
              </SectionTitle>
              <AssignmentRows assignments={rest.slice(0, MAX_TODO)} />
            </section>
          )}
          <section className="space-y-2">
            <SectionTitle title={t.student.resultsTitle}>
              <MoreLink href="/student/assignments?done=1">{t.play.viewResult}</MoreLink>
            </SectionTitle>
            <div className="grid grid-cols-2 gap-3">
              <StatTile
                icon={<ClipboardCheck size={26} />}
                value={`${assignments.length - todo.length}/${assignments.length}`}
                label={t.student.submittedStat}
              />
              <StatTile
                icon={<Target size={26} />}
                value={average === null ? t.results.noScore : formatScore(average)}
                label={t.student.averageStat}
              />
            </div>
          </section>
        </div>

        <section className="min-w-0 space-y-2">
          <SectionTitle title={t.schedule.thisWeek}>
            <MoreLink href="/student/schedule">{t.nav.mySchedule}</MoreLink>
          </SectionTitle>
          <Card play className="space-y-3 p-3.5!">
            <WeekStrip monday={monday} today={today} marked={marked} />
            <div className="flex gap-3 border-t border-line pt-3">
              <Clock className="mt-0.5 shrink-0 text-primary" aria-hidden />
              {lesson ? (
                <div className="min-w-0">
                  <p className="font-extrabold">
                    {lesson.date === today
                      ? t.schedule.today
                      : `${WEEKDAYS[isoWeekday(lesson.date) - 1]}, ${formatDay(lesson.date).slice(0, 5)}`}
                    , {timeRange(lesson)}
                  </p>
                  {lesson.plan && (
                    <p className="line-clamp-3 text-muted wrap-break-word">{lesson.plan}</p>
                  )}
                </div>
              ) : (
                <p className="text-muted">{t.schedule.myEmpty}</p>
              )}
            </div>
          </Card>
          {exam && (
            <Link
              href="/student/schedule"
              className="flex gap-3 rounded-card border border-b-4 border-accent-edge bg-accent-soft p-4"
            >
              <GraduationCap className="mt-0.5 shrink-0 text-accent-dark" aria-hidden />
              <span className="min-w-0 text-ink">
                <span className="block font-extrabold wrap-break-word">
                  {exam.title}:{" "}
                  {exam.date === today
                    ? t.schedule.examToday
                    : t.schedule.daysLeft.replace("{n}", String(daysBetween(today, exam.date)))}
                </span>
                {exam.focus && <span className="line-clamp-2 wrap-break-word">{exam.focus}</span>}
              </span>
            </Link>
          )}
        </section>
      </div>
    </>
  );
}
