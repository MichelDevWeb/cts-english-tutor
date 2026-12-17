import { PageHeader } from "@/components/page-header";
import { Card, EmptyState } from "@/components/ui";
import { t } from "@/lib/i18n";
import { getMe } from "@/lib/session";

export default async function StudentHome() {
  const me = await getMe();
  return (
    <>
      <PageHeader title={`${t.student.hello} ${me?.name}!`} intro={t.student.intro} pose="wave" />
      <Card>
        <EmptyState text={t.student.today} />
      </Card>
    </>
  );
}
