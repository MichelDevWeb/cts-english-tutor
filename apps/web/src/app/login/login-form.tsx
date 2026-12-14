"use client";

import { homePathForRole, type Role, signInPath } from "@cts/shared";
import { useState, type FormEvent } from "react";
import { t } from "@/lib/i18n";

export function LoginForm() {
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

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
      <label className="block">
        <span className="text-sm font-medium text-slate-700">{t.signIn.identifier}</span>
        <input
          name="identifier"
          required
          autoComplete="username"
          autoCapitalize="none"
          className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 focus:border-teal-600 focus:outline-none"
        />
      </label>
      <label className="block">
        <span className="text-sm font-medium text-slate-700">{t.signIn.password}</span>
        <input
          name="password"
          type="password"
          required
          autoComplete="current-password"
          className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 focus:border-teal-600 focus:outline-none"
        />
      </label>
      {error && (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="w-full rounded-md bg-teal-700 px-4 py-2.5 font-medium text-white hover:bg-teal-800 disabled:opacity-60"
      >
        {pending ? t.signIn.submitting : t.signIn.submit}
      </button>
    </form>
  );
}
