"use client";

import { homePathForRole, type Role, signInPath } from "@cts/shared";
import { Eye, EyeOff } from "lucide-react";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { buttonClass, Field, inputClass } from "@/components/ui";
import { t } from "@/lib/i18n";

export function LoginForm() {
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const { path, body } = signInPath(String(form.get("identifier") ?? ""));
    setPending(true);
    setError(null);
    try {
      const res = await fetch(`/api/auth${path}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        credentials: "include",
        body: JSON.stringify(body(String(form.get("password") ?? ""))),
      });
      if (!res.ok) {
        setError(t.signIn.failed);
        return;
      }
      const data = (await res.json()) as { user?: { role?: Role } };
      window.location.assign(homePathForRole(data.user?.role ?? "student"));
    } catch {
      setError(t.signIn.networkError);
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="mt-6 space-y-4">
      <Field label={t.signIn.identifier}>
        <input
          name="identifier"
          required
          autoComplete="username"
          autoCapitalize="none"
          className={`${inputClass} w-full`}
        />
      </Field>
      <Field label={t.signIn.password}>
        <div className="relative">
          <input
            name="password"
            type={showPassword ? "text" : "password"}
            required
            autoComplete="current-password"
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
      {error && (
        <p role="alert" className="text-sm font-bold text-danger">
          {error}
        </p>
      )}
      <button type="submit" disabled={pending} className={`${buttonClass("primary", "lg")} w-full`}>
        {pending ? t.signIn.submitting : t.signIn.submit}
      </button>
      <p className="pt-2 text-center text-sm">
        <Link href="/register-teacher" className="font-bold text-primary-dark hover:underline">
          {t.teacherProfile.registerCta}
        </Link>
      </p>
    </form>
  );
}
