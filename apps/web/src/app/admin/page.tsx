import { t } from "@/lib/i18n";

export default function AdminHome() {
  return (
    <div>
      <h1 className="text-2xl font-semibold">{t.admin.welcome}</h1>
      <p className="mt-2 text-slate-500">{t.admin.teachersSoon}</p>
    </div>
  );
}
