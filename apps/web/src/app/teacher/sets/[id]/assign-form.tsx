"use client";

import type { StudentSummary } from "@cts/shared";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { buttonClass, Card, Field, inputClass } from "@/components/ui";
import { browserApi } from "@/lib/api";
import { vietnamLocalToIso } from "@/lib/format";
import { t } from "@/lib/i18n";

/** Tick students, pick a due date (Vietnam time), assign. Already-assigned students are kept. */
export function AssignForm({
  setId,
  students,
  assignedIds,
}: {
  setId: string;
  students: StudentSummary[];
  assignedIds: string[];
}) {
  const router = useRouter();
  const [picked, setPicked] = useState<string[]>([]);
  const [due, setDue] = useState("");
  const [state, setState] = useState<"idle" | "busy" | "done" | "error">("idle");
  const open = students.filter((s) => !assignedIds.includes(s.id));

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setState("busy");
    try {
      await browserApi.assignQuestionSet(setId, {
        studentIds: picked,
        dueAt: due ? vietnamLocalToIso(due) : null,
      });
      setPicked([]);
      setState("done");
      router.refresh();
    } catch {
      setState("error");
    }
  }

  if (students.length === 0) return <p className="text-muted">{t.sets.noStudents}</p>;
  if (open.length === 0) return <p className="text-muted">{t.sets.allAssigned}</p>;
  return (
    <Card>
      <form onSubmit={onSubmit} className="space-y-4">
        <fieldset>
          <legend className="text-sm font-bold">{t.sets.assignTo}</legend>
          <ul className="mt-2 flex flex-wrap gap-2">
            {open.map((s) => (
              <li key={s.id}>
                <label className="flex min-h-12 cursor-pointer items-center gap-2 rounded-xl border border-line px-3">
                  <input
                    type="checkbox"
                    checked={picked.includes(s.id)}
                    onChange={() =>
                      setPicked((p) =>
                        p.includes(s.id) ? p.filter((x) => x !== s.id) : [...p, s.id],
                      )
                    }
                    className="size-5 accent-primary"
                  />
                  {s.name}
                </label>
              </li>
            ))}
          </ul>
        </fieldset>
        <div className="flex flex-wrap items-end gap-3">
          <Field label={t.sets.dueAt}>
            <input
              type="datetime-local"
              value={due}
              onChange={(e) => setDue(e.target.value)}
              className={inputClass}
            />
          </Field>
          <button
            type="submit"
            disabled={picked.length === 0 || state === "busy"}
            className={buttonClass()}
          >
            {state === "busy" ? t.sets.assigning : t.sets.assign}
          </button>
          {state === "done" && (
            <span className="pb-3 text-sm font-bold text-primary-dark">{t.sets.assignedOk}</span>
          )}
          {state === "error" && (
            <span role="alert" className="pb-3 text-sm font-bold text-danger">
              {t.bank.failed}
            </span>
          )}
        </div>
      </form>
    </Card>
  );
}
