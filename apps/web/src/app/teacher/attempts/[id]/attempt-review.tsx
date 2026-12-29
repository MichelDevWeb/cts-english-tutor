"use client";

import {
  correctAnswerText,
  formatScore,
  questionSummary,
  responseText,
  type TeacherAttemptItem,
  type TeacherAttemptView,
} from "@cts/shared";
import { CheckCircle2, Clock, XCircle } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { PageHeader } from "@/components/page-header";
import { buttonClass, Card, inputClass } from "@/components/ui";
import { browserApi } from "@/lib/api";
import { formatDateTime } from "@/lib/format";
import { t } from "@/lib/i18n";

/** A student's answers, question by question; the teacher scores open answers here. */
export function AttemptReview({ initial }: { initial: TeacherAttemptView }) {
  const [attempt, setAttempt] = useState(initial);
  return (
    <>
      <PageHeader
        title={`${attempt.studentName} · ${attempt.title}`}
        intro={
          attempt.submittedAt
            ? `${t.results.submittedAt} ${formatDateTime(attempt.submittedAt)}`
            : t.results.notSubmitted
        }
        aside={
          <Card className="flex min-w-40 flex-col items-center justify-center text-center">
            <span className="text-sm font-bold text-muted">{t.results.score}</span>
            <span className="text-4xl font-extrabold text-primary-dark">
              {formatScore(attempt.scoreTen)}
            </span>
            <span className="text-sm text-muted">
              {attempt.score}/{attempt.maxScore}
              {attempt.pending > 0 && ` · ${attempt.pending} ${t.results.pending}`}
            </span>
          </Card>
        }
      />
      <ol className="space-y-3">
        {attempt.items.map((item, i) => (
          <li key={item.questionId}>
            <ItemCard
              n={i + 1}
              item={item}
              canGrade={attempt.submittedAt !== null}
              onGrade={async (points) => {
                const res = await browserApi.gradeAnswer(attempt.id, item.questionId, { points });
                setAttempt(res.attempt);
              }}
            />
          </li>
        ))}
      </ol>
      <Link href={`/teacher/sets/${attempt.setId}`} className={buttonClass("secondary")}>
        {attempt.title}
      </Link>
    </>
  );
}

function ItemCard({
  n,
  item,
  canGrade,
  onGrade,
}: {
  n: number;
  item: TeacherAttemptItem;
  canGrade: boolean;
  onGrade: (points: number | null) => Promise<void>;
}) {
  const open = item.question.type === "writing" || item.question.type === "speaking";
  const [value, setValue] = useState(item.teacherOverride?.toString() ?? "");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const answer = responseText(item.question, item.response);
  const icon =
    item.isCorrect === null ? (
      <Clock className="text-accent-dark" />
    ) : item.isCorrect ? (
      <CheckCircle2 className="text-primary" />
    ) : (item.points ?? 0) > 0 ? (
      <XCircle className="text-accent-dark" />
    ) : (
      <XCircle className="text-danger" />
    );

  const save = async (points: number | null) => {
    setBusy(true);
    setNote(null);
    try {
      await onGrade(points);
      setNote(t.results.saved);
      if (points === null) setValue("");
    } catch {
      setNote(t.results.saveFailed);
    } finally {
      setBusy(false);
    }
  };
  const parsed = value.trim() === "" ? null : Number(value.replace(",", "."));
  const valid =
    parsed !== null && Number.isFinite(parsed) && parsed >= 0 && parsed <= item.maxPoints;

  return (
    <Card className="space-y-3">
      <p className="flex items-start gap-2 text-lg font-extrabold">
        {icon}
        <span className="flex-1">
          {n}. {questionSummary(item.question)}
        </span>
        <span className="text-sm text-muted">
          {item.points ?? "–"}/{item.maxPoints}
        </span>
      </p>
      <p className={open ? "whitespace-pre-line rounded-xl bg-canvas p-3" : ""}>
        <span className="font-bold">{t.results.answer}:</span>{" "}
        {answer || <span className="text-muted">{t.results.noAnswer}</span>}
      </p>
      {!open && (
        <p className="text-muted">
          <span className="font-bold">{t.results.correctAnswer}:</span>{" "}
          {correctAnswerText(item.question)}
        </p>
      )}
      {canGrade && (open || item.teacherOverride !== null) && (
        <form
          className="flex flex-wrap items-end gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (valid) void save(parsed);
          }}
        >
          <label className="space-y-1">
            <span className="block text-sm font-bold">
              {t.results.teacherScore} ({t.results.gradeHint} {item.maxPoints})
            </span>
            <input
              inputMode="decimal"
              className={`${inputClass} w-28`}
              value={value}
              onChange={(e) => setValue(e.target.value)}
            />
          </label>
          <button type="submit" className={buttonClass()} disabled={busy || !valid}>
            {t.results.save}
          </button>
          {item.teacherOverride !== null && (
            <button
              type="button"
              className={buttonClass("secondary")}
              disabled={busy}
              onClick={() => void save(null)}
            >
              {t.results.clear}
            </button>
          )}
          {note && <span className="text-sm font-bold text-primary-dark">{note}</span>}
        </form>
      )}
      {item.autoPoints !== null && item.teacherOverride !== null && (
        <p className="text-sm text-muted">
          {t.results.auto}: {item.autoPoints}
        </p>
      )}
    </Card>
  );
}
