"use client";

import {
  daysBetween,
  formatDay,
  isoWeekday,
  type SessionView,
  type StudentSummary,
  type TeacherScheduleView,
} from "@cts/shared";
import { useRef, useState, type FormEvent } from "react";
import { Dialog } from "@/components/dialog";
import { buttonClass, Field } from "@/components/ui";
import { browserApi } from "@/lib/api";
import { t } from "@/lib/i18n";
import {
  ConfirmButton,
  readTimeFields,
  SaveButton,
  SaveError,
  StudentField,
  TimeFields,
  wideInput,
} from "./form-parts";
import { nextExam } from "./next-exam";
import { useSave } from "./use-save";

/** Adds a lesson (one-off or weekly), or edits one lesson without touching the weekly slot. */
export function SessionForm({
  session,
  date: initialDate,
  students,
  studentId: filteredStudent,
  view,
  onClose,
  onSaved,
}: {
  session: SessionView | null;
  date: string;
  students: StudentSummary[];
  studentId: string | null;
  view: TeacherScheduleView;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { state, save } = useSave(onSaved);
  const form = useRef<HTMLFormElement>(null);
  const [date, setDate] = useState(initialDate);
  const [studentId, setStudentId] = useState(
    session?.studentId ?? filteredStudent ?? (students.length === 1 ? (students[0]?.id ?? "") : ""),
  );
  const exam = date ? nextExam(view.exams, studentId, date) : undefined;
  // A new lesson starts from the student's usual length and fee.
  const usual = session ?? view.slots.filter((s) => s.studentId === studentId).at(-1);

  function submit(cancelled: boolean) {
    if (!form.current?.reportValidity()) return;
    const data = new FormData(form.current);
    const time = readTimeFields(data);
    const plan = String(data.get("plan"));
    const lesson = { date, ...time, plan, cancelled };
    void save(async () => {
      if (session) {
        await browserApi.saveSession(session, lesson);
      } else if (data.get("weekly")) {
        const { id } = await browserApi.createSlot({
          studentId,
          weekday: isoWeekday(date),
          ...time,
          startsOn: date,
        });
        // The plan is for the first lesson only, not for every week.
        if (plan.trim()) {
          await browserApi.saveSession({ id: null, slotId: id, slotDate: date }, lesson);
        }
      } else {
        await browserApi.createSession({ studentId, ...lesson });
      }
    });
  }

  const busy = state === "busy";
  return (
    <Dialog
      title={session ? `${t.schedule.editSession}: ${session.studentName}` : t.schedule.addSession}
      onClose={onClose}
    >
      <form
        ref={form}
        onSubmit={(e: FormEvent) => {
          e.preventDefault();
          submit(session?.cancelled ?? false);
        }}
        className="space-y-4"
      >
        {!session && <StudentField students={students} value={studentId} onChange={setStudentId} />}
        <Field label={t.schedule.date}>
          <input
            type="date"
            required
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className={wideInput}
          />
        </Field>
        <TimeFields
          key={session ? "edit" : studentId}
          startMinute={usual?.startMinute}
          durationMinutes={usual?.durationMinutes}
          fee={usual?.fee}
        />
        {exam && (
          <div className="rounded-xl bg-accent-soft p-3 text-sm text-accent-dark">
            <p className="font-bold">
              {t.schedule.exam}: {exam.title}, {formatDay(exam.date)} (
              {date === exam.date
                ? t.schedule.examToday
                : t.schedule.examSoon.replace("{n}", String(daysBetween(date, exam.date)))}
              )
            </p>
            {exam.focus && (
              <p className="whitespace-pre-line wrap-break-word">
                {t.schedule.examFocus}: {exam.focus}
              </p>
            )}
          </div>
        )}
        <Field label={t.schedule.plan}>
          <textarea
            name="plan"
            rows={3}
            maxLength={2000}
            defaultValue={session?.plan}
            placeholder={t.schedule.planHint}
            className={wideInput}
          />
        </Field>
        {!session && (
          <label className="flex min-h-12 cursor-pointer items-center gap-3">
            <input type="checkbox" name="weekly" className="size-5 shrink-0 accent-primary" />
            <span>
              <span className="block font-bold">{t.schedule.weekly}</span>
              <span className="block text-sm text-muted">{t.schedule.weeklyHint}</span>
            </span>
          </label>
        )}
        {state === "error" && <SaveError />}
        <div className="flex flex-wrap gap-3">
          <SaveButton busy={busy} />
          {session && (
            <button
              type="button"
              disabled={busy}
              onClick={() => submit(!session.cancelled)}
              className={buttonClass("secondary")}
            >
              {session.cancelled ? t.schedule.restoreSession : t.schedule.cancelSession}
            </button>
          )}
          {session?.id && !session.slotId && (
            <ConfirmButton
              label={t.schedule.delete}
              confirmLabel={t.schedule.deleteConfirm}
              disabled={busy}
              onConfirm={() => void save(() => browserApi.deleteSession(session.id!))}
            />
          )}
        </div>
      </form>
    </Dialog>
  );
}
