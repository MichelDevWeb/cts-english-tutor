import { homePathForRole } from "@cts/shared";
import { redirect } from "next/navigation";
import { t } from "@/lib/i18n";
import { getMe } from "@/lib/session";
import { LoginForm } from "./login-form";

export default async function LoginPage() {
  const me = await getMe();
  if (me) redirect(homePathForRole(me.role));
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
      <div className="w-full max-w-sm rounded-xl border border-slate-200 bg-white p-8 shadow-sm">
        <p className="text-sm font-semibold text-teal-700">{t.appName}</p>
        <h1 className="mt-1 text-2xl font-semibold">{t.signIn.title}</h1>
        <LoginForm />
      </div>
    </main>
  );
}
