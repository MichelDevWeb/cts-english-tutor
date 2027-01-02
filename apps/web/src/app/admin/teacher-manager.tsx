"use client";

import { ApiError, type TeacherSummary } from "@cts/shared";
import { Pencil, Plus } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Avatar, Badge, buttonClass, Card, EmptyState, Field, inputClass } from "@/components/ui";
import { browserApi } from "@/lib/api";
import { t } from "@/lib/i18n";

export function TeacherManager({ initialTeachers }: { initialTeachers: TeacherSummary[] }) {
  const [teachers, setTeachers] = useState(initialTeachers);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ kind: "ok" | "err"; text: string } | null>(null);

  const [editing, setEditing] = useState<TeacherSummary | null>(null);
  const [editName, setEditName] = useState("");
  const [editPassword, setEditPassword] = useState("");

  async function refresh() {
    const res = await browserApi.listTeachers();
    setTeachers(res.teachers);
  }

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMessage(null);
    try {
      await browserApi.createTeacher({ name: name.trim(), email: email.trim(), password });
      setName("");
      setEmail("");
      setPassword("");
      await refresh();
      setMessage({ kind: "ok", text: t.adminPanel.created });
    } catch (err) {
      const code = err instanceof ApiError ? err.code : "";
      setMessage({
        kind: "err",
        text: code === "email_taken" ? t.adminPanel.emailTaken : t.adminPanel.saveFailed,
      });
    } finally {
      setBusy(false);
    }
  }

  async function handleSaveEdit(e: FormEvent) {
    e.preventDefault();
    if (!editing) return;
    setBusy(true);
    setMessage(null);
    try {
      await browserApi.updateTeacher(editing.id, {
        name: editName.trim() || undefined,
        password: editPassword || undefined,
      });
      setEditing(null);
      setEditPassword("");
      await refresh();
      setMessage({ kind: "ok", text: t.adminPanel.updated });
    } catch {
      setMessage({ kind: "err", text: t.adminPanel.saveFailed });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      <Card>
        <form onSubmit={handleCreate} className="grid gap-3 md:grid-cols-4 md:items-end">
          <Field label={t.adminPanel.teacherName}>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className={`${inputClass} w-full`}
            />
          </Field>
          <Field label={t.adminPanel.teacherEmail}>
            <input
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={`${inputClass} w-full`}
            />
          </Field>
          <Field label={t.adminPanel.teacherPassword}>
            <input
              required
              type="password"
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={t.adminPanel.resetHint}
              className={`${inputClass} w-full`}
            />
          </Field>
          <button type="submit" disabled={busy} className={buttonClass("primary")}>
            <Plus size={18} aria-hidden />
            {t.adminPanel.addTeacher}
          </button>
        </form>
        {message && (
          <p
            role="status"
            className={`mt-3 text-sm font-bold ${
              message.kind === "ok" ? "text-primary-dark" : "text-danger"
            }`}
          >
            {message.text}
          </p>
        )}
      </Card>

      {editing && (
        <Card className="border-primary">
          <form onSubmit={handleSaveEdit} className="space-y-3">
            <p className="font-extrabold">
              {t.adminPanel.editTeacher}: {editing.email}
            </p>
            <div className="grid gap-3 md:grid-cols-2">
              <Field label={t.adminPanel.teacherName}>
                <input
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className={`${inputClass} w-full`}
                />
              </Field>
              <Field label={t.adminPanel.newPasswordOptional}>
                <input
                  type="password"
                  minLength={8}
                  value={editPassword}
                  onChange={(e) => setEditPassword(e.target.value)}
                  placeholder={t.adminPanel.resetHint}
                  className={`${inputClass} w-full`}
                />
              </Field>
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="submit" disabled={busy} className={buttonClass("primary")}>
                {t.adminPanel.save}
              </button>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className={buttonClass("secondary")}
              >
                {t.mobileTeacher.cancel}
              </button>
            </div>
          </form>
        </Card>
      )}

      <Card className="py-1!">
        {teachers.length === 0 ? (
          <EmptyState text={t.adminPanel.noTeachers} />
        ) : (
          <ul className="divide-y divide-line">
            {teachers.map((teacher) => (
              <li
                key={teacher.id}
                className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3.5"
              >
                <Avatar name={teacher.name} />
                <div className="min-w-40 flex-1">
                  <p className="font-extrabold wrap-break-word">{teacher.name}</p>
                  <p className="text-sm text-muted wrap-break-word">{teacher.email}</p>
                </div>
                <Badge tone="primary">
                  {teacher.studentCount} {t.adminPanel.studentCountSuffix}
                </Badge>
                <button
                  type="button"
                  onClick={() => {
                    setEditing(teacher);
                    setEditName(teacher.name);
                    setEditPassword("");
                  }}
                  className={buttonClass("secondary")}
                >
                  <Pencil size={16} aria-hidden />
                  {t.adminPanel.editTeacher}
                </button>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
