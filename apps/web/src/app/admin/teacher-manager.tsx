"use client";

import { ApiError, type TeacherApprovalStatus, type TeacherSummary } from "@cts/shared";
import { Check, Eye, EyeOff, Pencil, Plus, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Avatar, Badge, buttonClass, Card, EmptyState, Field, inputClass } from "@/components/ui";
import { browserApi } from "@/lib/api";
import { t } from "@/lib/i18n";

const STATUS_TONE = {
  pending: "accent",
  approved: "primary",
  rejected: "danger",
} as const;

const STATUS_LABEL = {
  pending: t.teacherProfile.statusPending,
  approved: t.teacherProfile.statusApproved,
  rejected: t.teacherProfile.statusRejected,
} as const;

export function TeacherManager({ initialTeachers }: { initialTeachers: TeacherSummary[] }) {
  const router = useRouter();
  const [teachers, setTeachers] = useState(initialTeachers);
  const [filter, setFilter] = useState<TeacherApprovalStatus>(() =>
    initialTeachers.some((x) => x.status === "pending") ? "pending" : "approved",
  );
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showCreatePw, setShowCreatePw] = useState(false);
  const [phone, setPhone] = useState("");
  const [bankName, setBankName] = useState("");
  const [bankAccountNumber, setBankAccountNumber] = useState("");
  const [bankAccountHolder, setBankAccountHolder] = useState("");
  const [address, setAddress] = useState("");
  const [bio, setBio] = useState("");
  const [showOptionalCreate, setShowOptionalCreate] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ kind: "ok" | "err"; text: string } | null>(null);

  const [editing, setEditing] = useState<TeacherSummary | null>(null);
  const [editName, setEditName] = useState("");
  const [editPassword, setEditPassword] = useState("");
  const [showEditPw, setShowEditPw] = useState(false);
  const [editPhone, setEditPhone] = useState("");
  const [editBankName, setEditBankName] = useState("");
  const [editBankNumber, setEditBankNumber] = useState("");
  const [editBankHolder, setEditBankHolder] = useState("");
  const [editAddress, setEditAddress] = useState("");
  const [editBio, setEditBio] = useState("");

  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState("");

  const counts = {
    pending: teachers.filter((x) => x.status === "pending").length,
    approved: teachers.filter((x) => x.status === "approved").length,
    rejected: teachers.filter((x) => x.status === "rejected").length,
  };
  const visible = teachers.filter((x) => x.status === filter);

  async function refresh() {
    const res = await browserApi.listTeachers();
    setTeachers(res.teachers);
    router.refresh();
  }

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMessage(null);
    try {
      await browserApi.createTeacher({
        name: name.trim(),
        email: email.trim(),
        password,
        phone: phone.trim() || undefined,
        bankName: bankName.trim() || undefined,
        bankAccountNumber: bankAccountNumber.trim() || undefined,
        bankAccountHolder: bankAccountHolder.trim() || undefined,
        address: address.trim() || undefined,
        bio: bio.trim() || undefined,
      });
      setName("");
      setEmail("");
      setPassword("");
      setPhone("");
      setBankName("");
      setBankAccountNumber("");
      setBankAccountHolder("");
      setAddress("");
      setBio("");
      setShowOptionalCreate(false);
      await refresh();
      setFilter("approved");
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
        phone: editPhone.trim() || null,
        bankName: editBankName.trim() || null,
        bankAccountNumber: editBankNumber.trim() || null,
        bankAccountHolder: editBankHolder.trim() || null,
        address: editAddress.trim() || null,
        bio: editBio.trim() || null,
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

  async function handleReview(id: string, decision: "approve" | "reject", reason?: string) {
    setBusy(true);
    setMessage(null);
    try {
      await browserApi.reviewTeacher(id, {
        decision,
        reason: decision === "reject" ? reason?.trim() || undefined : undefined,
      });
      setRejectingId(null);
      setRejectReason("");
      await refresh();
      setMessage({
        kind: "ok",
        text:
          decision === "approve" ? t.teacherProfile.approvedToast : t.teacherProfile.rejectedToast,
      });
    } catch {
      setMessage({ kind: "err", text: t.adminPanel.saveFailed });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      <Card>
        <form onSubmit={handleCreate} className="space-y-3">
          <div className="grid gap-3 md:grid-cols-4 md:items-end">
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
              <div className="relative">
                <input
                  required
                  type={showCreatePw ? "text" : "password"}
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={t.adminPanel.resetHint}
                  className={`${inputClass} w-full pr-12`}
                />
                <button
                  type="button"
                  onClick={() => setShowCreatePw((v) => !v)}
                  aria-label={showCreatePw ? t.studentV2.hidePassword : t.studentV2.showPassword}
                  className="absolute inset-y-0 right-0 flex w-12 items-center justify-center text-muted hover:text-ink"
                >
                  {showCreatePw ? <EyeOff size={18} aria-hidden /> : <Eye size={18} aria-hidden />}
                </button>
              </div>
            </Field>
            <button type="submit" disabled={busy} className={buttonClass("primary")}>
              <Plus size={18} aria-hidden />
              {t.adminPanel.addTeacher}
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowOptionalCreate((v) => !v)}
            className="text-sm font-bold text-primary-dark hover:underline"
          >
            {showOptionalCreate ? "− " : "+ "}
            {t.teacherProfile.optionalSection}
          </button>

          {showOptionalCreate && (
            <div className="grid gap-3 border-t border-line pt-3 md:grid-cols-3">
              <Field label={t.teacherProfile.phone}>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className={`${inputClass} w-full`}
                />
              </Field>
              <Field label={t.teacherProfile.bankName}>
                <input
                  value={bankName}
                  onChange={(e) => setBankName(e.target.value)}
                  className={`${inputClass} w-full`}
                />
              </Field>
              <Field label={t.teacherProfile.bankAccountNumber}>
                <input
                  inputMode="numeric"
                  value={bankAccountNumber}
                  onChange={(e) => setBankAccountNumber(e.target.value)}
                  className={`${inputClass} w-full`}
                />
              </Field>
              <Field label={t.teacherProfile.bankAccountHolder}>
                <input
                  value={bankAccountHolder}
                  onChange={(e) => setBankAccountHolder(e.target.value)}
                  className={`${inputClass} w-full`}
                />
              </Field>
              <Field label={t.teacherProfile.address}>
                <input
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className={`${inputClass} w-full`}
                />
              </Field>
              <Field label={t.teacherProfile.bio}>
                <input
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  className={`${inputClass} w-full`}
                />
              </Field>
            </div>
          )}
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
                <div className="relative">
                  <input
                    type={showEditPw ? "text" : "password"}
                    minLength={8}
                    value={editPassword}
                    onChange={(e) => setEditPassword(e.target.value)}
                    placeholder={t.adminPanel.resetHint}
                    className={`${inputClass} w-full pr-12`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowEditPw((v) => !v)}
                    aria-label={showEditPw ? t.studentV2.hidePassword : t.studentV2.showPassword}
                    className="absolute inset-y-0 right-0 flex w-12 items-center justify-center text-muted hover:text-ink"
                  >
                    {showEditPw ? <EyeOff size={18} aria-hidden /> : <Eye size={18} aria-hidden />}
                  </button>
                </div>
              </Field>
              <Field label={t.teacherProfile.phone}>
                <input
                  type="tel"
                  value={editPhone}
                  onChange={(e) => setEditPhone(e.target.value)}
                  className={`${inputClass} w-full`}
                />
              </Field>
              <Field label={t.teacherProfile.bankName}>
                <input
                  value={editBankName}
                  onChange={(e) => setEditBankName(e.target.value)}
                  className={`${inputClass} w-full`}
                />
              </Field>
              <Field label={t.teacherProfile.bankAccountNumber}>
                <input
                  inputMode="numeric"
                  value={editBankNumber}
                  onChange={(e) => setEditBankNumber(e.target.value)}
                  className={`${inputClass} w-full`}
                />
              </Field>
              <Field label={t.teacherProfile.bankAccountHolder}>
                <input
                  value={editBankHolder}
                  onChange={(e) => setEditBankHolder(e.target.value)}
                  className={`${inputClass} w-full`}
                />
              </Field>
              <Field label={t.teacherProfile.address}>
                <input
                  value={editAddress}
                  onChange={(e) => setEditAddress(e.target.value)}
                  className={`${inputClass} w-full`}
                />
              </Field>
              <Field label={t.teacherProfile.bio}>
                <input
                  value={editBio}
                  onChange={(e) => setEditBio(e.target.value)}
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

      <div className="flex flex-wrap gap-2" role="tablist">
        {(["pending", "approved", "rejected"] as const).map((status) => {
          const active = filter === status;
          return (
            <button
              key={status}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setFilter(status)}
              className={buttonClass(active ? "primary" : "secondary")}
            >
              {STATUS_LABEL[status]} ({counts[status]})
            </button>
          );
        })}
      </div>

      <Card className="py-1!">
        {visible.length === 0 ? (
          <EmptyState text={t.adminPanel.noTeachers} />
        ) : (
          <ul className="divide-y divide-line">
            {visible.map((teacher) => (
              <li key={teacher.id} className="space-y-3 py-4">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                  <Avatar name={teacher.name} image={teacher.image} />
                  <div className="min-w-44 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-extrabold wrap-break-word">{teacher.name}</p>
                      <Badge tone={STATUS_TONE[teacher.status]}>{STATUS_LABEL[teacher.status]}</Badge>
                    </div>
                    <p className="text-sm text-muted wrap-break-word">
                      {teacher.email}
                      {teacher.phone ? ` · ${teacher.phone}` : ""}
                    </p>
                  </div>
                  <Badge tone="primary">
                    {teacher.studentCount} {t.adminPanel.studentCountSuffix}
                  </Badge>
                  <div className="flex flex-wrap gap-2">
                    {teacher.status !== "approved" && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleReview(teacher.id, "approve")}
                        className={buttonClass("primary")}
                      >
                        <Check size={16} aria-hidden />
                        {t.teacherProfile.approve}
                      </button>
                    )}
                    {teacher.status === "pending" && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => {
                          setRejectingId(rejectingId === teacher.id ? null : teacher.id);
                          setRejectReason("");
                        }}
                        className={buttonClass("secondary")}
                      >
                        <X size={16} aria-hidden />
                        {t.teacherProfile.reject}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setEditing(teacher);
                        setEditName(teacher.name);
                        setEditPassword("");
                        setEditPhone(teacher.phone ?? "");
                        setEditBankName(teacher.bankName ?? "");
                        setEditBankNumber(teacher.bankAccountNumber ?? "");
                        setEditBankHolder(teacher.bankAccountHolder ?? "");
                        setEditAddress(teacher.address ?? "");
                        setEditBio(teacher.bio ?? "");
                      }}
                      className={buttonClass("secondary")}
                    >
                      <Pencil size={16} aria-hidden />
                      {t.adminPanel.editTeacher}
                    </button>
                  </div>
                </div>

                {(teacher.bankName ||
                  teacher.bankAccountNumber ||
                  teacher.address ||
                  teacher.bio ||
                  teacher.gradeLevels.length > 0 ||
                  teacher.rejectionReason) && (
                  <div className="space-y-1 rounded-xl bg-canvas px-3.5 py-2.5 text-sm text-muted">
                    {teacher.gradeLevels.length > 0 && (
                      <p>
                        <strong className="text-ink">{t.teacherProfile.gradeLevels}:</strong>{" "}
                        {teacher.gradeLevels.join(", ")}
                      </p>
                    )}
                    {(teacher.bankName || teacher.bankAccountNumber) && (
                      <p>
                        <strong className="text-ink">{t.teacherProfile.bankName}:</strong>{" "}
                        {[teacher.bankName, teacher.bankAccountNumber, teacher.bankAccountHolder]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                    )}
                    {teacher.address && (
                      <p>
                        <strong className="text-ink">{t.teacherProfile.address}:</strong>{" "}
                        {teacher.address}
                      </p>
                    )}
                    {teacher.bio && (
                      <p>
                        <strong className="text-ink">{t.teacherProfile.bio}:</strong> {teacher.bio}
                      </p>
                    )}
                    {teacher.rejectionReason && (
                      <p className="font-bold text-danger">
                        {t.teacherProfile.rejectionReason}: {teacher.rejectionReason}
                      </p>
                    )}
                  </div>
                )}

                {rejectingId === teacher.id && (
                  <div className="flex flex-wrap items-end gap-2 rounded-xl border border-danger-soft bg-danger-soft/40 p-3">
                    <div className="min-w-56 flex-1">
                      <Field label={t.teacherProfile.rejectionReason}>
                        <input
                          value={rejectReason}
                          onChange={(e) => setRejectReason(e.target.value)}
                          placeholder={t.teacherProfile.rejectReasonHint}
                          className={`${inputClass} w-full`}
                        />
                      </Field>
                    </div>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleReview(teacher.id, "reject", rejectReason)}
                      className={buttonClass("secondary")}
                    >
                      {t.teacherProfile.reject}
                    </button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
