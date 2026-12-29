"use client";

import { Menu, PanelLeft } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { t } from "@/lib/i18n";
import { Dialog } from "./dialog";
import { Logo } from "./logo";
import { activeHref } from "./nav-active";
import { NAV_COOKIE, tabItems, type NavGroup } from "./nav-items";
import { Badge } from "./ui";

function useActive(groups: NavGroup[]) {
  return activeHref(
    usePathname(),
    groups.flatMap((g) => g.items.flatMap((i) => i.href ?? [])),
  );
}

function Groups({
  groups,
  folded = false,
  onNavigate,
}: {
  groups: NavGroup[];
  folded?: boolean;
  onNavigate?: () => void;
}) {
  const active = useActive(groups);
  const row = `flex min-h-12 items-center gap-3 rounded-xl px-3 text-sm ${folded ? "justify-center" : ""}`;
  return (
    <div className="space-y-4">
      {groups.map((group) => (
        <div key={group.title ?? ""}>
          {group.title && !folded && (
            <p className="px-3 pb-1 text-xs font-bold text-muted">{group.title}</p>
          )}
          <ul className="space-y-0.5">
            {group.items.map((item) => (
              <li key={item.label}>
                {item.href ? (
                  <Link
                    href={item.href}
                    title={folded ? item.label : undefined}
                    aria-current={item.href === active ? "page" : undefined}
                    onClick={onNavigate}
                    className={`${row} font-bold hover:bg-canvas aria-[current=page]:bg-primary-soft aria-[current=page]:text-primary-dark`}
                  >
                    {item.icon}
                    <span className={folded ? "sr-only" : ""}>{item.label}</span>
                  </Link>
                ) : (
                  <span
                    title={folded ? `${item.label}: ${t.comingSoon}` : undefined}
                    className={`${row} font-semibold text-muted`}
                  >
                    {item.icon}
                    <span className={folded ? "sr-only" : "flex-1"}>{item.label}</span>
                    {!folded && <Badge>{t.comingSoon}</Badge>}
                  </span>
                )}
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

/** Side navigation from `lg` up. Folds to icons; the choice is kept in a cookie. */
export function SideNav({ groups, startFolded }: { groups: NavGroup[]; startFolded: boolean }) {
  const [folded, setFolded] = useState(startFolded);
  function toggle() {
    document.cookie = `${NAV_COOKIE}=${folded ? "0" : "1"}; path=/; max-age=31536000; samesite=lax`;
    setFolded(!folded);
  }
  return (
    <nav
      aria-label={t.nav.label}
      className={`sticky top-0 hidden h-screen shrink-0 space-y-4 overflow-y-auto border-r border-line bg-white p-3 lg:block ${folded ? "w-20" : "w-60"}`}
    >
      <div className={`flex items-center ${folded ? "flex-col gap-2" : "justify-between pl-2"}`}>
        <Link href="/" className="rounded-xl">
          <Logo size={34} markOnly={folded} />
        </Link>
        <button
          type="button"
          onClick={toggle}
          aria-label={folded ? t.nav.unfold : t.nav.fold}
          aria-expanded={!folded}
          className="grid size-11 place-items-center rounded-xl text-muted hover:bg-canvas"
        >
          <PanelLeft size={20} />
        </button>
      </div>
      <Groups groups={groups} folded={folded} />
    </nav>
  );
}

const TAB =
  "flex min-h-14 min-w-0 flex-1 flex-col items-center gap-0.5 text-xs font-bold text-muted aria-[current=page]:text-primary-dark [&>span:first-child]:grid [&>span:first-child]:h-8 [&>span:first-child]:w-14 [&>span:first-child]:place-items-center [&>span:first-child]:rounded-full aria-[current=page]:[&>span:first-child]:bg-primary-soft [&_svg]:size-6";

/** Tab bar at the bottom of phones and tablets; "More" opens the whole menu. */
export function TabBar({ groups }: { groups: NavGroup[] }) {
  const [open, setOpen] = useState(false);
  const active = useActive(groups);
  const { tabs, more } = tabItems(groups);
  return (
    <>
      <nav
        aria-label={t.nav.label}
        className="fixed inset-x-0 bottom-0 z-10 flex border-t border-line bg-white px-1 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] lg:hidden"
      >
        {tabs.map((item) => (
          <Link
            key={item.label}
            href={item.href!}
            aria-current={item.href === active ? "page" : undefined}
            className={TAB}
          >
            <span>{item.icon}</span>
            {item.tab}
          </Link>
        ))}
        {more && (
          <button
            type="button"
            onClick={() => setOpen(true)}
            aria-haspopup="dialog"
            // The page on screen is one of those behind "More".
            aria-current={active && !tabs.some((i) => i.href === active) ? "page" : undefined}
            className={TAB}
          >
            <span>
              <Menu />
            </span>
            {t.nav.more}
          </button>
        )}
      </nav>
      {open && (
        <Dialog title={t.nav.label} onClose={() => setOpen(false)}>
          <Groups groups={groups} onNavigate={() => setOpen(false)} />
        </Dialog>
      )}
    </>
  );
}
