import { homePathForRole } from "@cts/shared";
import { redirect } from "next/navigation";
import { Logo } from "@/components/logo";
import { Mascot } from "@/components/mascot";
import { t } from "@/lib/i18n";
import { getMe } from "@/lib/session";
import { LoginForm } from "./login-form";

export default async function LoginPage() {
  const me = await getMe();
  if (me) redirect(homePathForRole(me.role));
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <main className="flex items-center justify-center p-6">
        <div className="w-full max-w-sm">
          <Logo size={52} />
          <h1 className="mt-8 text-3xl font-extrabold">{t.signIn.title}</h1>
          <p className="mt-1 text-muted">{t.signIn.intro}</p>
          <LoginForm />
        </div>
      </main>
      <div className="hidden flex-col items-center justify-center bg-primary p-10 text-center text-white lg:flex">
        <div className="rounded-full bg-accent-soft p-10">
          <Mascot pose="wave" className="size-64" />
        </div>
        <p className="mt-8 text-3xl font-extrabold text-balance">{t.signIn.tagline}</p>
        <p className="mt-3 max-w-sm text-lg">{t.signIn.taglineHint}</p>
      </div>
    </div>
  );
}
