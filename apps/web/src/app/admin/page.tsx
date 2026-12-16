import { PageHeader } from "@/components/page-header";
import { t } from "@/lib/i18n";

export default function AdminHome() {
  return <PageHeader title={t.admin.welcome} intro={t.admin.teachersSoon} pose="wave" />;
}
