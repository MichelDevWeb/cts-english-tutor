"use client";

import type { TeacherProfileView } from "@cts/shared";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Mascot } from "@/components/mascot";
import { SignOutButton } from "@/components/sign-out-button";
import { Badge, buttonClass, Card, Field, inputClass } from "@/components/ui";
import { browserApi } from "@/lib/api";
import { t } from "@/lib/i18n";

export function TeacherPendingPanel({ initialProfile }: { initialProfile: TeacherProfileView }) {
  const router = useRouter();
  const [profile, setProfile] = useState(initialProfile);
  const [name, setName] = useState(initialProfile.name);
  const [phone, setPhone] = useState(initialProfile.phone ?? "");
  const [bankName, setBankName] = useState(initialProfile.bankName ?? "");
  const [bankAccountNumber, setBankAccountNumber] = useState(
    initialProfile.bankAccountNumber ?? "",
  );
  const [bankAccountHolder, setBankAccountHolder] = useState(
    initialProfile.bankAccountHolder ?? "",
  );
  const [address, setAddress] = useState(initialProfile.address ?? "");
  const [bio, setBio] = useState(initialProfile.bio ?? "");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ kind: "ok" | "err"; text: string } | null>(null);

  const rejected = profile.status === "rejected";

  async function save(e: FormEvent, resubmit = false) {
    e.preventDefault();
    setBusy(true);
    setMessage(null);
    try {
      const updated = await browserApi.updateTeacherProfile({
        name: name.trim() || undefined,
        phone: phone.trim() || null,
        bankName: bankName.trim() || null,
        bankAccountNumber: bankAccountNumber.trim() || null,
        bankAccountHolder: bankAccountHolder.trim() || null,
        address: address.trim() || null,
        bio: bio.trim() || null,
        resubmit,
      });
      setProfile(updated);
      setMessage({ kind: "ok", text: t.mobileTeacher.saved });
      if (updated.status === "approved") router.refresh();
    } catch {
      setMessage({ kind: "err", text: t.adminPanel.saveFailed });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6 p-6">
      <div className="flex items-center justify-between">
        <Badge tone={rejected ? "danger" : "accent"}>
          {rejected ? t.teacherProfile.statusRejected : t.teacherProfile.statusPending}
        </Badge>
        <SignOutButton />
      </div>

      <Card className="space-y-4 text-center">
        <div className="flex justify-center">
          <Mascot pose={rejected ? "sad" : "think"} className="size-32" />
        </div>
        <h1 className="text-2xl font-extrabold">
          {rejected ? t.teacherProfile.rejectedTitle : t.teacherProfile.pendingTitle}
        </h1>
        <p className="text-muted">
          {rejected ? t.teacherProfile.rejectedSubtitle : t.teacherProfile.pendingSubtitle}
        </p>
        {rejected && profile.rejectionReason && (
          <p className="rounded-xl bg-danger-soft px-4 py-2 text-sm font-bold text-danger">
            {t.teacherProfile.rejectionReason}: {profile.rejectionReason}
          </p>
        )}
      </Card>

      <Card>
        <form onSubmit={(e) => void save(e, rejected)} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label={t.adminPanel.teacherName}>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className={`${inputClass} w-full`}
              />
            </Field>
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
          </div>
          <Field label={t.teacherProfile.bio}>
            <textarea
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className={`${inputClass} w-full`}
            />
          </Field>
          <p className="text-xs text-muted">{t.teacherProfile.bankSavedNote}</p>
          {message && (
            <p
              role="status"
              className={`text-sm font-bold ${
                message.kind === "ok" ? "text-primary-dark" : "text-danger"
              }`}
            >
              {message.text}
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            <button type="submit" disabled={busy} className={buttonClass("primary")}>
              {rejected ? t.teacherProfile.resubmit : t.adminPanel.save}
            </button>
            <button
              type="button"
              onClick={() => router.refresh()}
              className={buttonClass("secondary")}
            >
              {t.teacherProfile.checkStatus}
            </button>
          </div>
        </form>
      </Card>
    </div>
  );
}
