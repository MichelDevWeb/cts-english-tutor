"use client";

import type { QuestionView } from "@cts/shared";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { DataTable } from "@/components/data-table";
import { Badge, buttonClass, Field, inputClass } from "@/components/ui";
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
      <form onSubmit={createSet} className="flex flex-wrap items-end gap-3">
        <Field label={t.bank.setTitle}>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
            maxLength={200}
            className={`${inputClass} w-72`}
          />
        </Field>
        <button
          type="submit"
          disabled={busy || picked.length === 0 || !title.trim()}
          className={buttonClass()}
        >
          {busy ? t.bank.creating : t.bank.createSet}
        </button>
        <span className="pb-3 text-sm text-muted">
          {picked.length} {t.bank.selected}
        </span>
        {error && (
          <span role="alert" className="pb-3 text-sm font-bold text-danger">
            {error}
          </span>
        )}
      </form>
      <DataTable
        head={[t.bank.select, t.bank.question, t.bank.type, t.bank.difficulty, t.bank.status]}
      >
        {questions.map((q) => (
          <tr key={q.id}>
            <td>
              {q.status === "approved" ? (
                <input
                  type="checkbox"
                  aria-label={`${t.bank.select}: ${q.summary}`}
                  checked={picked.includes(q.id)}
                  onChange={() => toggle(q.id)}
                  className="size-5 accent-primary"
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
              {q.unitNumber !== null && (
                <span className="block text-xs text-muted">
                  {t.documents.grade} {q.gradeLevel} · Unit {q.unitNumber}
                </span>
              )}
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
    </div>
  );
}
