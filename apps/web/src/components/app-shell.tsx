import type { Me } from "@cts/shared";
import Link from "next/link";
import type { ReactNode } from "react";
import { t } from "@/lib/i18n";
import { Logo } from "./logo";
import { NavLinks, type NavGroup } from "./nav-links";
import { SignOutButton } from "./sign-out-button";

/** Header + side navigation shared by the teacher, admin and student areas. */
export function AppShell({ me, nav, children }: { me: Me; nav: NavGroup[]; children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="flex items-center justify-between gap-3 border-b border-line bg-white px-4 py-2.5 sm:px-6">
        <Link href="/" className="shrink-0 rounded-xl">
          <Logo />
        </Link>
        <div className="flex min-w-0 items-center gap-2">
          <span className="hidden truncate text-sm text-muted sm:block">
            {me.name} · {t.roles[me.role]}
          </span>
          <SignOutButton />
        </div>
      </header>
      <div className="flex flex-1 flex-col lg:flex-row">
        <NavLinks groups={nav} />
        <main className="min-w-0 flex-1 p-4 sm:p-8">
          <div className="mx-auto max-w-6xl space-y-8">{children}</div>
        </main>
      </div>
    </div>
  );
}
