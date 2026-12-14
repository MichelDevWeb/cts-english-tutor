import { t } from "@/lib/i18n";
import { getMe } from "@/lib/session";

export default async function StudentHome() {
  const me = await getMe();
  return (
    <div>
      <h1 className="text-3xl font-semibold">
        {t.student.hello} {me?.name}!
      </h1>
      <p className="mt-4 text-lg text-slate-600">{t.student.today}</p>
    </div>
  );
}
