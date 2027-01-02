"use client";

import { ApiError } from "@cts/shared";
import { Eye, EyeOff } from "lucide-react";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { buttonClass, Card, Field, inputClass } from "@/components/ui";
import { browserApi } from "@/lib/api";
import { t } from "@/lib/i18n";

export function RegisterTeacherForm() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [bankName, setBankName] = useState("");
  const [bankAccountNumber, setBankAccountNumber] = useState("");
  const [bankAccountHolder, setBankAccountHolder] = useState("");
  const [address, setAddress] = useState("");
  const [bio, setBio] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await browserApi.registerTeacher({
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim(),
        password,
        bankName: bankName.trim() || undefined,
        bankAccountNumber: bankAccountNumber.trim() || undefined,
        bankAccountHolder: bankAccountHolder.trim() || undefined,
        address: address.trim() || undefined,
        bio: bio.trim() || undefined,
      });
      setDone(true);
    } catch (err) {
      const code = err instanceof ApiError ? err.code : "";
      setError(code === "email_taken" ? t.adminPanel.emailTaken : t.adminPanel.saveFailed);
    } finally {
      setBusy(false);
    }
  }

  if (done) {
    return (
      <Card className="mt-6 space-y-4 text-center">
        <h2 className="text-xl font-extrabold text-primary-dark">
          {t.teacherProfile.pendingTitle}
        </h2>
        <p className="text-sm text-muted">{t.teacherProfile.pendingSubtitle}</p>
        <Link href="/login" className={`${buttonClass("primary", "lg")} w-full`}>
          {t.signIn.submit}
        </Link>
      </Card>
    );
  }

  return (
    <form onSubmit={onSubmit} className="mt-6 space-y-4">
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
          autoCapitalize="none"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className={`${inputClass} w-full`}
        />
      </Field>
      <Field label={t.teacherProfile.phone}>
        <input
          required
          type="tel"
          minLength={8}
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          className={`${inputClass} w-full`}
        />
      </Field>
      <Field label={t.adminPanel.teacherPassword}>
        <div className="relative">
          <input
            required
            type={showPassword ? "text" : "password"}
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder={t.adminPanel.resetHint}
            className={`${inputClass} w-full pr-12`}
          />
          <button
            type="button"
            onClick={() => setShowPassword((v) => !v)}
            aria-label={showPassword ? t.studentV2.hidePassword : t.studentV2.showPassword}
            className="absolute inset-y-0 right-0 flex w-12 items-center justify-center text-muted hover:text-ink"
          >
            {showPassword ? <EyeOff size={18} aria-hidden /> : <Eye size={18} aria-hidden />}
          </button>
        </div>
      </Field>

      <div className="space-y-3 rounded-2xl border border-line bg-white p-4">
        <p className="text-sm font-extrabold text-muted">{t.teacherProfile.optionalSection}</p>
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
          <textarea
            rows={2}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            className={`${inputClass} w-full`}
          />
        </Field>
      </div>

      {error && (
        <p role="alert" className="text-sm font-bold text-danger">
          {error}
        </p>
      )}
      <button type="submit" disabled={busy} className={`${buttonClass("primary", "lg")} w-full`}>
        {busy ? t.loading : t.teacherProfile.registerSubmit}
      </button>
      <p className="text-center text-sm">
        <Link href="/login" className="font-bold text-primary-dark hover:underline">
          {t.signIn.title}
        </Link>
      </p>
    </form>
  );
}
