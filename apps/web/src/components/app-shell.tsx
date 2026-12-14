import type { Me } from "@cts/shared";
import Link from "next/link";
import type { ReactNode } from "react";
import { t } from "@/lib/i18n";
import { SignOutButton } from "./sign-out-button";

export interface NavItem {
  label: string;
  href?: string; // no href: shown as "coming soon"
}

/** Header + side navigation shared by the teacher, admin and student areas. */
export function AppShell({ me, nav, children }: { me: Me; nav: NavItem[]; children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="flex items-center justify-between border-b border-slate-200 px-6 py-3">
        <Link href="/" className="text-lg font-semibold text-teal-700">
          {t.appName}
        </Link>
        <div className="flex items-center gap-3">
          <span className="text-sm text-slate-600">
            {me.name} · {t.roles[me.role]}
          </span>
          <SignOutButton />
        </div>
      </header>
      <div className="flex flex-1">
        <nav className="w-56 shrink-0 border-r border-slate-200 p-3">
          <ul className="space-y-1">
            {nav.map((item) => (
              <li key={item.label}>
                {item.href ? (
                  <Link
                    href={item.href}
                    className="block rounded-md px-3 py-2 text-sm font-medium text-slate-800 hover:bg-teal-50"
                  >
                    {item.label}
                  </Link>
                ) : (
                  <span className="flex items-center justify-between rounded-md px-3 py-2 text-sm text-slate-400">
                    {item.label}
                    <span className="text-xs">{t.comingSoon}</span>
                  </span>
                )}
              </li>
            ))}
          </ul>
        </nav>
        <main className="flex-1 p-8">{children}</main>
      </div>
    </div>
  );
}
