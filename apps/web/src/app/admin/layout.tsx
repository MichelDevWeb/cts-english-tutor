import { BookOpen, LayoutDashboard, ShieldCheck } from "lucide-react";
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
        {
          title: t.nav.groupManage,
          items: [
            {
              label: t.nav.adminHome,
              href: "/admin",
              tab: t.nav.adminHome,
              icon: <ShieldCheck size={20} />,
            },
            {
              label: t.adminPanel.curriculumTab,
              href: "/admin/curriculum",
              tab: t.adminPanel.curriculumTab,
              icon: <BookOpen size={20} />,
            },
          ],
        },
        {
          title: t.nav.groupPrepare,
          items: [
            {
              label: t.nav.teacherHome,
              href: "/teacher",
              tab: t.nav.teacherHome,
              icon: <LayoutDashboard size={20} />,
            },
          ],
        },
      ]}
    >
      {children}
    </AppShell>
  );
}
