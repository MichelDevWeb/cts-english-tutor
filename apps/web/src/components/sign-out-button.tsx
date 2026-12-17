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
      className="min-h-12 rounded-xl px-3 text-sm font-bold whitespace-nowrap text-muted hover:bg-canvas hover:text-ink"
    >
      {t.signOut}
    </button>
  );
}
