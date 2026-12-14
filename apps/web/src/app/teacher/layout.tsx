import type { ReactNode } from "react";
import { AppShell } from "@/components/app-shell";
import { t } from "@/lib/i18n";
import { requireRole } from "@/lib/session";

export default async function TeacherLayout({ children }: { children: ReactNode }) {
  const me = await requireRole("teacher", "admin");
  return (
    <AppShell
      me={me}
      nav={[
        { label: t.nav.teacherHome, href: "/teacher" },
        { label: t.nav.documents },
        { label: t.nav.content },
      ]}
    >
      {children}
    </AppShell>
  );
}
