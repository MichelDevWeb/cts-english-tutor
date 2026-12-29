"use client";

import type { ExamView, StudentSummary } from "@cts/shared";
import { useState } from "react";
import { Dialog } from "@/components/dialog";
import { Field } from "@/components/ui";
import { browserApi } from "@/lib/api";
import { t } from "@/lib/i18n";
import { ConfirmButton, SaveButton, SaveError, StudentField, wideInput } from "./form-parts";
import { useSave } from "./use-save";

/** A student's exam date and the parts to revise. */
export function ExamForm({
  exam,
  today,
  students,
  studentId: filteredStudent,
  onClose,
  onSaved,
}: {
  exam: ExamView | null;
  today: string;
  students: StudentSummary[];
  studentId: string | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { state, save } = useSave(onSaved);
  const [studentId, setStudentId] = useState(
    filteredStudent ?? (students.length === 1 ? (students[0]?.id ?? "") : ""),
  );
  const busy = state === "busy";
  return (
    <Dialog
      title={exam ? `${t.schedule.editExam}: ${exam.studentName}` : t.schedule.addExam}
      onClose={onClose}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const data = new FormData(e.currentTarget);
          const input = {
            title: String(data.get("title")),
            date: String(data.get("date")),
            focus: String(data.get("focus")),
          };
          void save(() =>
            exam
              ? browserApi.saveExam(exam.id, input)
              : browserApi.createExam({ studentId, ...input }),
          );
        }}
        className="space-y-4"
      >
        {!exam && <StudentField students={students} value={studentId} onChange={setStudentId} />}
        <Field label={t.schedule.examName}>
          <input
            name="title"
            required
            maxLength={200}
            list="exam-names"
            defaultValue={exam?.title}
            className={wideInput}
          />
          <datalist id="exam-names">
            {t.schedule.examNames.split("|").map((name) => (
              <option key={name} value={name} />
            ))}
          </datalist>
        </Field>
        <Field label={t.schedule.date}>
          <input
            type="date"
            name="date"
            required
            defaultValue={exam?.date ?? today}
            className={wideInput}
          />
        </Field>
        <Field label={t.schedule.examFocus}>
          <textarea
            name="focus"
            rows={3}
            maxLength={2000}
            defaultValue={exam?.focus}
            placeholder={t.schedule.examFocusHint}
            className={wideInput}
          />
        </Field>
        {state === "error" && <SaveError />}
        <div className="flex flex-wrap gap-3">
          <SaveButton busy={busy} />
          {exam && (
            <ConfirmButton
              label={t.schedule.delete}
              confirmLabel={t.schedule.deleteConfirm}
              disabled={busy}
              onConfirm={() => void save(() => browserApi.deleteExam(exam.id))}
            />
          )}
        </div>
      </form>
    </Dialog>
  );
}
