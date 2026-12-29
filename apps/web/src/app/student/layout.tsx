import { CalendarDays, ClipboardList, Layers, Sun } from "lucide-react";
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
        {
          items: [
            {
              label: t.nav.studentHome,
              href: "/student",
              tab: t.nav.studentHome,
              icon: <Sun size={20} />,
            },
            {
              label: t.nav.mySchedule,
              href: "/student/schedule",
              tab: t.nav.mySchedule,
              icon: <CalendarDays size={20} />,
            },
            {
              label: t.nav.assignments,
              href: "/student/assignments",
              tab: t.nav.assignments,
              icon: <ClipboardList size={20} />,
            },
            { label: t.nav.review, icon: <Layers size={20} /> },
          ],
        },
      ]}
    >
      {children}
    </AppShell>
  );
}
