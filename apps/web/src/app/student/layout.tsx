import type { ReactNode } from "react";
import { AppShell } from "@/components/app-shell";
import { t } from "@/lib/i18n";
import { requireRole } from "@/lib/session";

export default async function StudentLayout({ children }: { children: ReactNode }) {
  const me = await requireRole("student");
  return (
    <AppShell
      me={me}
      nav={[
        { label: t.nav.studentHome, href: "/student" },
        { label: t.nav.assignments },
        { label: t.nav.review },
      ]}
    >
      {children}
    </AppShell>
  );
}
