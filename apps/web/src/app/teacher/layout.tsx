import {
  Banknote,
  CalendarDays,
  ClipboardList,
  FileText,
  LayoutDashboard,
  Library,
  NotebookPen,
  PenLine,
  Sparkles,
  Users,
} from "lucide-react";
import type { ReactNode } from "react";
import { AppShell } from "@/components/app-shell";
import { t } from "@/lib/i18n";
import { requireRole, serverApi } from "@/lib/session";
import { TeacherPendingPanel } from "./teacher-pending-panel";

export default async function TeacherLayout({ children }: { children: ReactNode }) {
  const me = await requireRole("teacher", "admin");
  if (me.role === "teacher" && me.teacherStatus && me.teacherStatus !== "approved") {
    const profile = await (await serverApi()).getTeacherProfile();
    return <TeacherPendingPanel initialProfile={profile} />;
  }
  return (
    <AppShell
      me={me}
      nav={[
        {
          items: [
            {
              label: t.nav.teacherHome,
              href: "/teacher",
              tab: t.nav.teacherHome,
              icon: <LayoutDashboard size={20} />,
            },
          ],
        },
        {
          title: t.nav.groupTeaching,
          items: [
            {
              label: t.nav.schedule,
              href: "/teacher/schedule",
              tab: t.nav.tabSchedule,
              icon: <CalendarDays size={20} />,
            },
            { label: t.nav.students, href: "/teacher/students", icon: <Users size={20} /> },
            { label: t.nav.tuition, href: "/teacher/tuition", icon: <Banknote size={20} /> },
          ],
        },
        {
          title: t.nav.groupPrepare,
          items: [
            { label: t.nav.documents, href: "/teacher/documents", icon: <FileText size={20} /> },
            { label: t.nav.jobs, href: "/teacher/jobs", icon: <Sparkles size={20} /> },
            { label: t.nav.content, icon: <NotebookPen size={20} /> },
          ],
        },
        {
          title: t.nav.groupAssign,
          items: [
            {
              label: t.nav.questionBank,
              href: "/teacher/questions",
              tab: t.nav.tabQuestions,
              icon: <Library size={20} />,
            },
            {
              label: t.nav.questionSets,
              href: "/teacher/sets",
              icon: <ClipboardList size={20} />,
            },
            {
              label: t.nav.grading,
              href: "/teacher/grading",
              tab: t.nav.tabGrading,
              icon: <PenLine size={20} />,
            },
          ],
        },
      ]}
    >
      {children}
    </AppShell>
  );
}
