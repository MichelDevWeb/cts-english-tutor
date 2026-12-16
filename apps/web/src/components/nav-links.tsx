"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { t } from "@/lib/i18n";
import { activeHref } from "./nav-active";
import { Badge } from "./ui";

export interface NavItem {
  label: string;
  icon: ReactNode;
  href?: string; // no href: shown as "coming soon"
}

export interface NavGroup {
  title?: string;
  items: NavItem[];
}

/** Side navigation; below `lg` a strip that scrolls sideways under the header. */
export function NavLinks({ groups }: { groups: NavGroup[] }) {
  const items = groups.flatMap((g) => g.items);
  const active = activeHref(
    usePathname(),
    items.flatMap((i) => i.href ?? []),
  );
  return (
    <nav
      aria-label={t.nav.label}
      className="flex shrink-0 gap-1 overflow-x-auto border-b border-line bg-white p-2 lg:block lg:w-60 lg:space-y-5 lg:border-r lg:border-b-0 lg:p-4"
    >
      {groups.map((group) => (
        <div key={group.title ?? ""}>
          {group.title && (
            <p className="hidden px-3 pb-1 text-xs font-bold text-muted lg:block">{group.title}</p>
          )}
          <ul className="flex gap-1 lg:flex-col">
            {group.items.map((item) => (
              <li key={item.label}>
                {item.href ? (
                  <Link
                    href={item.href}
                    aria-current={item.href === active ? "page" : undefined}
                    className="flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-bold whitespace-nowrap hover:bg-canvas aria-[current=page]:bg-primary-soft aria-[current=page]:text-primary-dark"
                  >
                    {item.icon}
                    {item.label}
                  </Link>
                ) : (
                  <span className="flex min-h-11 items-center gap-3 px-3 text-sm font-semibold whitespace-nowrap text-muted">
                    {item.icon}
                    {item.label}
                    <span className="ml-auto">
                      <Badge>{t.comingSoon}</Badge>
                    </span>
                  </span>
                )}
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  );
}
