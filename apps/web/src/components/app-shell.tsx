import type { Me } from "@cts/shared";
import { cookies } from "next/headers";
import Link from "next/link";
import type { ReactNode } from "react";
import { t } from "@/lib/i18n";
import { Logo } from "./logo";
import { NAV_COOKIE, type NavGroup } from "./nav-items";
import { SideNav, TabBar } from "./nav-links";
import { SignOutButton } from "./sign-out-button";
import { Avatar } from "./ui";

/**
 * Frame of the teacher, admin and student areas. From `lg` up: side navigation that folds to
 * icons. Below: a header and a tab bar at the bottom of the screen.
 */
export async function AppShell({
  me,
  nav,
  children,
}: {
  me: Me;
  nav: NavGroup[];
  children: ReactNode;
}) {
  const folded = (await cookies()).get(NAV_COOKIE)?.value === "1";
  return (
    <div className="flex min-h-screen">
      <SideNav groups={nav} startFolded={folded} />
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between gap-3 border-b border-line bg-white px-4 py-2 sm:px-8">
          <Link href="/" className="shrink-0 rounded-xl lg:invisible">
            <Logo size={36} />
          </Link>
          <div className="flex min-w-0 items-center gap-2">
            <Avatar name={me.name} image={me.image} />
            <span className="hidden min-w-0 leading-tight sm:block">
              <span className="block truncate font-extrabold">{me.name}</span>
              <span className="block text-xs text-muted">{t.roles[me.role]}</span>
            </span>
            <SignOutButton />
          </div>
        </header>
        <main className="min-w-0 flex-1 p-4 pb-28 sm:p-8 sm:pb-28 lg:pb-8">
          <div className="mx-auto max-w-6xl space-y-8">{children}</div>
        </main>
      </div>
      <TabBar groups={nav} />
    </div>
  );
}
