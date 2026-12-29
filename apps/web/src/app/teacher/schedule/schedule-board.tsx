"use client";

import {
  addDays,
  daysBetween,
  formatDay,
  formatVnd,
  sessionsOverlap,
  timeRange,
  type ExamView,
  type SessionView,
  type SlotView,
  type StudentSummary,
  type TeacherScheduleView,
} from "@cts/shared";
import { GraduationCap, Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { PeriodNav } from "@/components/period-nav";
import { Badge, buttonClass, Card, Field, inputClass } from "@/components/ui";
import { t } from "@/lib/i18n";
import { ExamForm } from "./exam-form";
import { SessionForm } from "./session-form";
import { SlotForm } from "./slot-form";
import { nextExam } from "./next-exam";

const WEEKDAYS = t.schedule.weekdays.split("|");
/** A lesson shows the student's next exam when it is at most this many days away. */
const EXAM_SOON_DAYS = 14;

type Open =
  | { kind: "session"; session: SessionView }
  | { kind: "new-session"; date: string }
  | { kind: "slot"; slot: SlotView }
  | { kind: "exam"; exam: ExamView | null };

export function ScheduleBoard({
  monday,
  today,
  students,
  studentId,
  view,
}: {
  monday: string;
  today: string;
  students: StudentSummary[];
  /** Only this student's lessons; null for all. */
  studentId: string | null;
  view: TeacherScheduleView;
}) {
  const router = useRouter();
  const [open, setOpen] = useState<Open | null>(null);
  const shown = <T extends { studentId: string }>(list: T[]) =>
    studentId ? list.filter((x) => x.studentId === studentId) : list;
  const sessions = shown(view.sessions);
  const slots = shown(view.slots);
  const exams = shown(view.exams);
  const upcoming = exams.filter((e) => e.date >= today);

  const href = (week: string, student = studentId) =>
    `/teacher/schedule?week=${week}${student ? `&student=${student}` : ""}`;
  const close = () => setOpen(null);
  const saved = () => {
    close();
    router.refresh();
  };
  const formProps = { students, studentId, view, onClose: close, onSaved: saved };
  const newDate = today >= monday && today <= addDays(monday, 6) ? today : monday;

  return (
    <>
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <PeriodNav
            label={`${formatDay(monday).slice(0, 5)} – ${formatDay(addDays(monday, 6))}`}
            previous={{ href: href(addDays(monday, -7)), label: t.schedule.previousWeek }}
            next={{ href: href(addDays(monday, 7)), label: t.schedule.nextWeek }}
          />
          <div className="flex flex-wrap items-end gap-3">
            <Field label={t.schedule.student}>
              <select
                value={studentId ?? ""}
                onChange={(e) => router.push(href(monday, e.target.value || null))}
                className={inputClass}
              >
                <option value="">{t.schedule.allStudents}</option>
                {students.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </Field>
            <button
              type="button"
              onClick={() => setOpen({ kind: "new-session", date: newDate })}
              className={buttonClass()}
            >
              <Plus size={18} />
              {t.schedule.addSession}
            </button>
          </div>
        </div>

        <ol className="grid gap-2 xl:grid-cols-7">
          {WEEKDAYS.map((name, i) => {
            const date = addDays(monday, i);
            const lessons = sessions.filter((s) => s.date === date);
            const dayExams = exams.filter((e) => e.date === date);
            return (
              <li
                key={date}
                className={`min-w-0 space-y-2 rounded-card border p-2 xl:min-h-64 ${date === today ? "border-primary bg-primary-soft" : "border-line bg-white"}`}
              >
                <div className="flex items-center justify-between gap-1 pl-1">
                  <h2 className="text-sm">
                    <span className="font-extrabold">{name}</span>{" "}
                    <span className="text-muted">{formatDay(date).slice(0, 5)}</span>
                    {date === today && <span className="sr-only"> ({t.schedule.today})</span>}
                  </h2>
                  <button
                    type="button"
                    onClick={() => setOpen({ kind: "new-session", date })}
                    aria-label={`${t.schedule.addSession}: ${name} ${formatDay(date)}`}
                    className="grid size-12 shrink-0 place-items-center rounded-full text-primary-dark hover:bg-canvas xl:-mr-2"
                  >
                    <Plus size={18} />
                  </button>
                </div>
                {dayExams.map((exam) => (
                  <button
                    key={exam.id}
                    type="button"
                    onClick={() => setOpen({ kind: "exam", exam })}
                    className="block min-h-12 w-full rounded-xl bg-accent-soft p-2.5 text-left text-sm text-accent-dark hover:brightness-95"
                  >
                    <span className="flex items-center gap-1 font-bold">
                      <GraduationCap size={16} className="shrink-0" />
                      {t.schedule.exam}: {exam.title}
                    </span>
                    <span className="block wrap-break-word">{exam.studentName}</span>
                  </button>
                ))}
                {lessons.map((s) => (
                  <SessionCard
                    key={s.id ?? `${s.slotId}:${s.slotDate}`}
                    session={s}
                    exam={nextExam(view.exams, s.studentId, s.date)}
                    // Checked against every student, also when only one is shown.
                    overlaps={view.sessions.some((o) => sessionsOverlap(s, o))}
                    onOpen={() => setOpen({ kind: "session", session: s })}
                  />
                ))}
              </li>
            );
          })}
        </ol>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="space-y-3">
          <div className="flex min-h-12 flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-extrabold">{t.schedule.examsTitle}</h2>
            <button
              type="button"
              onClick={() => setOpen({ kind: "exam", exam: null })}
              className={buttonClass("secondary")}
            >
              <Plus size={18} />
              {t.schedule.addExam}
            </button>
          </div>
          <Card>
            {upcoming.length === 0 ? (
              <p className="text-muted">{t.schedule.noExams}</p>
            ) : (
              <ul className="divide-y divide-line">
                {upcoming.map((e) => {
                  const days = daysBetween(today, e.date);
                  return (
                    <li key={e.id} className="flex items-start justify-between gap-3 py-3">
                      <div className="min-w-0 space-y-1">
                        <p className="font-bold wrap-break-word">
                          {e.studentName}: {e.title}
                        </p>
                        <p className="flex flex-wrap items-center gap-2 text-sm text-muted">
                          {formatDay(e.date)}
                          <Badge tone={days <= EXAM_SOON_DAYS ? "accent" : "neutral"}>
                            {days === 0
                              ? t.schedule.examToday
                              : t.schedule.daysLeft.replace("{n}", String(days))}
                          </Badge>
                        </p>
                        {e.focus && (
                          <p className="text-sm whitespace-pre-line wrap-break-word">{e.focus}</p>
                        )}
                      </div>
                      <EditButton
                        label={`${t.schedule.edit}: ${e.studentName}, ${e.title}`}
                        onClick={() => setOpen({ kind: "exam", exam: e })}
                      />
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>
        </section>

        <section className="space-y-3">
          <h2 className="flex min-h-12 items-center text-xl font-extrabold">
            {t.schedule.slotsTitle}
          </h2>
          <Card>
            {slots.length === 0 ? (
              <p className="text-muted">{t.schedule.noSlots}</p>
            ) : (
              <ul className="divide-y divide-line">
                {slots.map((s) => (
                  <li key={s.id} className="flex items-start justify-between gap-3 py-3">
                    <div className="min-w-0 space-y-1">
                      <p className="font-bold wrap-break-word">{s.studentName}</p>
                      <p className="text-sm">
                        {WEEKDAYS[s.weekday - 1]}, {timeRange(s)} · {formatVnd(s.fee)}/
                        {t.schedule.perLesson}
                      </p>
                      <p className="text-sm text-muted">
                        {t.schedule.from} {formatDay(s.startsOn)}
                        {s.endsOn && ` ${t.schedule.until} ${formatDay(s.endsOn)}`}
                      </p>
                    </div>
                    {/* A slot that already ended is history: its lessons can still be edited. */}
                    {(s.endsOn === null || s.endsOn >= today) && (
                      <EditButton
                        label={`${t.schedule.edit}: ${s.studentName}, ${WEEKDAYS[s.weekday - 1]}`}
                        onClick={() => setOpen({ kind: "slot", slot: s })}
                      />
                    )}
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </section>
      </div>

      {open?.kind === "new-session" && (
        <SessionForm {...formProps} session={null} date={open.date} />
      )}
      {open?.kind === "session" && (
        <SessionForm {...formProps} session={open.session} date={open.session.date} />
      )}
      {open?.kind === "slot" && (
        <SlotForm slot={open.slot} today={today} onClose={close} onSaved={saved} />
      )}
      {open?.kind === "exam" && <ExamForm {...formProps} exam={open.exam} today={today} />}
    </>
  );
}

function EditButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className="min-h-12 shrink-0 rounded-xl px-3 text-sm font-bold text-primary-dark hover:bg-primary-soft"
    >
      {t.schedule.edit}
    </button>
  );
}

function SessionCard({
  session: s,
  exam,
  overlaps,
  onOpen,
}: {
  session: SessionView;
  exam: ExamView | undefined;
  overlaps: boolean;
  onOpen: () => void;
}) {
  const days = exam ? daysBetween(s.date, exam.date) : null;
  return (
    <button
      type="button"
      onClick={onOpen}
      className={`block w-full space-y-1 rounded-xl border border-line p-2.5 text-left text-sm hover:border-primary ${s.cancelled ? "bg-slate-100 text-muted" : "bg-white"}`}
    >
      <span className={`block font-bold ${s.cancelled ? "line-through" : "text-primary-dark"}`}>
        {timeRange(s)}
      </span>
      <span className="block font-extrabold wrap-break-word">{s.studentName}</span>
      <span className={`line-clamp-3 wrap-break-word ${s.plan ? "" : "text-muted"}`}>
        {s.plan || t.schedule.noPlan}
      </span>
      <span className="flex flex-wrap gap-1">
        {s.cancelled && <Badge>{t.schedule.cancelled}</Badge>}
        {overlaps && <Badge tone="danger">{t.schedule.overlap}</Badge>}
        {!s.cancelled && days !== null && days <= EXAM_SOON_DAYS && (
          <Badge tone="accent">
            {days === 0 ? t.schedule.examToday : t.schedule.examSoon.replace("{n}", String(days))}
          </Badge>
        )}
      </span>
    </button>
  );
}
