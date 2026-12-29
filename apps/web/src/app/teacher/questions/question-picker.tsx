"use client";

import { correctAnswerText, type QuestionView } from "@cts/shared";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { DataTable } from "@/components/data-table";
import { SkillBadge } from "@/components/skill";
import { Badge, buttonClass, inputClass } from "@/components/ui";
import { browserApi } from "@/lib/api";
import { t } from "@/lib/i18n";

/** Bank table: approve drafts, tick approved questions, build a set from the ticked ones. */
export function QuestionPicker({ questions }: { questions: QuestionView[] }) {
  const router = useRouter();
  const [picked, setPicked] = useState<string[]>([]);
  const [title, setTitle] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function toggle(id: string) {
    setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
  }

  async function approve(id: string) {
    setError(null);
    try {
      await browserApi.setQuestionStatus(id, "approved");
      router.refresh();
    } catch {
      setError(t.bank.failed);
    }
  }

  async function createSet(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const { set } = await browserApi.createQuestionSet({ title, questionIds: picked });
      router.push(`/teacher/sets/${set.id}`);
    } catch {
      setError(t.bank.failed);
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      <DataTable
        head={[
          t.bank.select,
          t.bank.question,
          t.bank.skill,
          t.bank.type,
          t.bank.difficulty,
          t.bank.status,
        ]}
      >
        {questions.map((q) => (
          <tr key={q.id} className={picked.includes(q.id) ? "bg-primary-soft/50" : ""}>
            <td>
              {q.status === "approved" ? (
                <input
                  type="checkbox"
                  aria-label={`${t.bank.select}: ${q.summary}`}
                  checked={picked.includes(q.id)}
                  onChange={() => toggle(q.id)}
                  className="block size-6 accent-primary"
                />
              ) : q.status === "draft" ? (
                <button
                  type="button"
                  onClick={() => approve(q.id)}
                  className={buttonClass("secondary")}
                >
                  {t.bank.approve}
                </button>
              ) : null}
            </td>
            <td className="max-w-md whitespace-normal">
              {q.summary}
              {correctAnswerText(q.question) && (
                <span className="line-clamp-2 text-xs text-muted">
                  {t.play.answerIs}: {correctAnswerText(q.question)}
                </span>
              )}
              {q.unitNumber !== null && (
                <span className="block text-xs text-muted">
                  {t.documents.grade} {q.gradeLevel} · Unit {q.unitNumber}
                </span>
              )}
            </td>
            <td>
              <SkillBadge skill={q.skill} />
            </td>
            <td>{t.bank.types[q.type]}</td>
            <td>{t.bank.difficulties[q.difficulty]}</td>
            <td>
              <Badge tone={q.status === "approved" ? "primary" : "neutral"}>
                {t.bank.statuses[q.status]}
              </Badge>
            </td>
          </tr>
        ))}
      </DataTable>
      {error && (
        <p role="alert" className="font-bold text-danger">
          {error}
        </p>
      )}
      {picked.length > 0 && (
        // Above the tab bar on a phone, at the bottom of the window from `lg` up.
        <form
          onSubmit={createSet}
          className="sticky bottom-24 z-[5] flex flex-wrap items-center gap-3 rounded-card bg-primary-dark p-4 text-white lg:bottom-4"
        >
          <p className="mr-auto text-lg font-extrabold" aria-live="polite">
            {picked.length} {t.bank.selected}
          </p>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
            maxLength={200}
            aria-label={t.bank.setTitle}
            placeholder={t.bank.setTitle}
            className={`${inputClass} w-full sm:w-72`}
          />
          <button
            type="button"
            onClick={() => setPicked([])}
            className="min-h-12 rounded-full border border-white/50 px-5 text-sm font-bold hover:bg-white/10"
          >
            {t.bank.clear}
          </button>
          <button type="submit" disabled={busy || !title.trim()} className={buttonClass("accent")}>
            {busy ? t.bank.creating : t.bank.createSet}
          </button>
        </form>
      )}
    </div>
  );
}
