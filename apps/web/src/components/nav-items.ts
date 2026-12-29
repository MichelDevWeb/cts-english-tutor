import type { ReactNode } from "react";

export interface NavItem {
  label: string;
  icon: ReactNode;
  href?: string; // no href: shown as "coming soon"
  /** Shown in the phone tab bar under this short label. */
  tab?: string;
}

export interface NavGroup {
  title?: string;
  items: NavItem[];
}

/** Cookie that remembers a folded side navigation, so the server renders it that way. */
export const NAV_COOKIE = "cts-nav-folded";

/**
 * The phone tab bar: the items with a `tab` label, and whether the rest needs a "More" tab.
 */
export function tabItems(groups: NavGroup[]): { tabs: NavItem[]; more: boolean } {
  const items = groups.flatMap((g) => g.items);
  const tabs = items.filter((i) => i.tab && i.href);
  return { tabs, more: tabs.length < items.length };
}
