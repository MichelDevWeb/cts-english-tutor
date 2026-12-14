"use client";

import { t } from "@/lib/i18n";

export function SignOutButton() {
  async function signOut() {
    await fetch("/api/auth/sign-out", { method: "POST", credentials: "include" });
    window.location.assign("/login");
  }
  return (
    <button
      type="button"
      onClick={signOut}
      className="rounded-md px-3 py-2 text-sm text-slate-600 hover:bg-slate-100 hover:text-slate-900"
    >
      {t.signOut}
    </button>
  );
}
