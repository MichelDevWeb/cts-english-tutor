import {
  addDays,
  addMonths,
  daysBetween,
  formatDay,
  formatMonth,
  isoWeekday,
  minuteToTime,
  sessionsOverlap,
  tuitionBalance,
  vietnamToday,
} from "@cts/shared";
import {
  Banknote,
  ChevronRight,
  FileText,
  PenLine,
  Plus,
  TriangleAlert,
  Upload,
} from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { PageHeader } from "@/components/page-header";
import {
  Avatar,
  Badge,
  buttonClass,
  Card,
  cardClass,
  CountTile,
  EmptyState,
  MoreLink,
  SectionTitle,
} from "@/components/ui";
import { t } from "@/lib/i18n";
import { getMe, serverApi } from "@/lib/session";
import { StudentTable } from "./student-table";

const WEEKDAYS = t.schedule.weekdays.split("|");
const MAX_EXAMS = 3;
const MAX_STUDENTS = 6;

const TODO_TONE = {
  accent: "bg-accent-soft text-accent-dark",
  primary: "bg-primary-soft text-primary-dark",
  danger: "bg-danger-soft text-danger",
} as const;

interface Todo {
  count: number;
  icon: ReactNode;
  tone: keyof typeof TODO_TONE;
  title: string;
  hint: string;
  action: string;
  href: string;
}

/** Tổng quan: what waits for the teacher, today's lessons, coming exams, then the students. */
export default async function TeacherHome() {
  const api = await serverApi();
  const today = vietnamToday();
  const inAWeek = addDays(today, 6);
  const lastMonth = addMonths(today.slice(0, 7), -1);
  const [me, { students }, results, schedule, { documents }, tuition] = await Promise.all([
    getMe(),
    api.listStudents(),
    api.classResults(),
    api.teacherSchedule({ from: today, to: addDays(today, 13) }),
    api.listDocuments({ status: "review" }),
    api.tuition(lastMonth),
  ]);
  const { sessions } = schedule;
  const lessons = sessions
    .filter((s) => s.date === today && !s.cancelled)
    .sort((a, b) => a.startMinute - b.startMinute);
  const exams = schedule.exams.filter((e) => e.date >= today);
  const overlaps = sessions.filter(
    (s, i) => s.date <= inAWeek && sessions.slice(0, i).some((other) => sessionsOverlap(s, other)),
  );
  const toGrade = results.students.filter((s) => s.toGrade.length > 0);
  const work = toGrade.flatMap((s) => s.toGrade);
  const owing = tuition.students.filter((s) => tuitionBalance(s).due > 0).length;

  const todos: Todo[] = [
    {
      count: work.reduce((n, g) => n + g.answers, 0),
      icon: <PenLine size={22} />,
      tone: "accent" as const,
      title: t.teacher.toGrade,
      hint: t.teacher.fromStudents.replace("{n}", String(toGrade.length)),
      action: t.teacher.gradeNow,
      href: work.length === 1 ? `/teacher/attempts/${work[0]!.attemptId}` : "/teacher/grading",
    },
    {
      count: documents.length,
      icon: <FileText size={22} />,
      tone: "primary" as const,
      title: t.teacher.toReview,
      hint: t.teacher.toReviewHint,
      action: t.teacher.reviewNow,
      href:
        documents.length === 1
          ? `/teacher/documents/${documents[0]!.id}`
          : "/teacher/documents?status=review",
    },
    {
      count: overlaps.length,
      icon: <TriangleAlert size={22} />,
      tone: "danger" as const,
      title: t.teacher.overlaps,
      hint: t.teacher.overlapsHint,
      action: t.teacher.overlapsNow,
      href: `/teacher/schedule?week=${overlaps[0]?.date ?? today}`,
    },
    {
      count: owing,
      icon: <Banknote size={22} />,
      tone: "accent" as const,
      title: t.teacher.unpaid,
      hint: t.teacher.unpaidHint.replace("{month}", formatMonth(lastMonth)),
      action: t.teacher.unpaidNow,
      href: `/teacher/tuition?month=${lastMonth}&owing=1`,
    },
  ].filter((x) => x.count > 0);

  return (
    <>
      <PageHeader
        title={`${t.teacher.welcome}, ${me?.name}`}
        intro={`${WEEKDAYS[isoWeekday(today) - 1]}, ${formatDay(today)}. ${
          lessons.length > 0
            ? t.teacher.lessonsToday.replace("{n}", String(lessons.length))
            : t.teacher.noLessonsToday
        }`}
      >
        <Link href="/teacher/documents" className={buttonClass("secondary")}>
          <Upload size={18} />
          {t.teacher.upload}
        </Link>
        <Link href="/teacher/sets" className={buttonClass()}>
          <Plus size={18} />
          {t.sets.assign}
        </Link>
      </PageHeader>

      <section className="space-y-3">
        <SectionTitle title={t.teacher.todoTitle} />
        {todos.length === 0 ? (
          <Card>
            <p className="text-muted">{t.teacher.nothingToDo}</p>
          </Card>
        ) : (
          <ul className="grid grid-cols-2 gap-3 xl:grid-cols-4">
            {todos.map((x) => (
              <li key={x.title}>
                <Link
                  href={x.href}
                  className={`${cardClass()} flex h-full flex-col gap-2.5 p-4 hover:border-primary`}
                >
                  <span className="flex items-center gap-3">
                    <span
                      className={`grid size-11 place-items-center rounded-2xl ${TODO_TONE[x.tone]}`}
                    >
                      {x.icon}
                    </span>
                    <span className="text-3xl leading-none font-extrabold">{x.count}</span>
                  </span>
                  <span>
                    <span className="block font-extrabold">{x.title}</span>
                    <span className="text-sm text-muted">{x.hint}</span>
                  </span>
                  <span className="mt-auto flex items-center gap-1 text-sm font-bold text-primary-dark">
                    {x.action}
                    <ChevronRight size={16} />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="grid gap-x-6 gap-y-8 lg:grid-cols-[3fr_2fr]">
        <section className="flex min-w-0 flex-col gap-1">
          <SectionTitle title={t.teacher.todayLessons}>
            <MoreLink href="/teacher/schedule">{t.teacher.wholeWeek}</MoreLink>
          </SectionTitle>
          <Card className="flex-1 py-1!">
            {lessons.length === 0 ? (
              <p className="py-4 text-muted">{t.teacher.noLessonsToday}</p>
            ) : (
              <ul className="divide-y divide-line">
                {lessons.map((s) => (
                  <li key={s.id ?? `${s.slotId}:${s.slotDate}`} className="flex gap-4 py-3.5">
                    <p className="w-12 shrink-0 text-sm text-muted">
                      <span className="block text-base font-extrabold text-primary-dark">
                        {minuteToTime(s.startMinute)}
                      </span>
                      {minuteToTime(s.startMinute + s.durationMinutes)}
                    </p>
                    <span className="hidden sm:block">
                      <Avatar name={s.studentName} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="font-extrabold wrap-break-word">{s.studentName}</p>
                      <p className="line-clamp-2 text-sm text-muted wrap-break-word">
                        {s.plan || t.schedule.noPlan}
                      </p>
                    </div>
                    {sessions.some((o) => sessionsOverlap(s, o)) && (
                      <span className="self-center">
                        <Badge tone="danger">{t.schedule.overlap}</Badge>
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </section>

        <section className="flex min-w-0 flex-col gap-1">
          <SectionTitle title={t.schedule.examsTitle}>
            <MoreLink href="/teacher/schedule">{t.teacher.allExams}</MoreLink>
          </SectionTitle>
          <Card className="flex-1 py-1!">
            {exams.length === 0 ? (
              <p className="py-4 text-muted">{t.schedule.noExams}</p>
            ) : (
              <ul className="divide-y divide-line">
                {exams.slice(0, MAX_EXAMS).map((e) => (
                  <li key={e.id} className="flex items-center gap-3.5 py-3.5">
                    <CountTile value={daysBetween(today, e.date)} unit={t.teacher.days} />
                    <div className="min-w-0">
                      <p className="font-extrabold wrap-break-word">{e.title}</p>
                      <p className="text-sm text-muted wrap-break-word">
                        {e.studentName}, {formatDay(e.date).slice(0, 5)}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </section>
      </div>

      <section className="space-y-1">
        <SectionTitle title={t.nav.students}>
          <MoreLink href="/teacher/students">{t.teacher.allStudents}</MoreLink>
        </SectionTitle>
        {students.length === 0 ? (
          <Card>
            <EmptyState text={t.teacher.noStudents} />
          </Card>
        ) : (
          <StudentTable
            students={students.slice(0, MAX_STUDENTS)}
            progress={results.students}
            sessions={sessions}
          />
        )}
      </section>
    </>
  );
}
