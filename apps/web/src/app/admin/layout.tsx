import type { ReactNode } from "react";
import { AppShell } from "@/components/app-shell";
import { t } from "@/lib/i18n";
import { requireRole } from "@/lib/session";

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const me = await requireRole("admin");
  return (
    <AppShell
      me={me}
      nav={[
        { label: t.nav.adminHome, href: "/admin" },
        { label: t.nav.teacherHome, href: "/teacher" },
        { label: t.nav.teachers },
      ]}
    >
      {children}
    </AppShell>
  );
}
