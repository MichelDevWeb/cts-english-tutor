import { notFound } from "next/navigation";
import { Logo } from "@/components/logo";
import { Mascot, MASCOT_POSES } from "@/components/mascot";

/** Component and template previews with sample data. Development only. */
export default function UiKitPage() {
  if (process.env.NODE_ENV === "production") notFound();
  return (
    <main className="mx-auto max-w-5xl space-y-6 p-8">
      <section className="flex flex-wrap items-center gap-8 rounded-card border border-line bg-white p-6">
        <Logo size={64} />
        <Logo />
        {[64, 32, 16].map((s) => (
          <Logo key={s} size={s} markOnly />
        ))}
        <div className="rounded-card bg-primary p-5 text-white">
          <Logo size={48} />
        </div>
      </section>
      <section className="grid grid-cols-2 gap-4 sm:grid-cols-5">
        {MASCOT_POSES.map((pose) => (
          <figure key={pose} className="rounded-card border border-line bg-white p-4 text-center">
            <Mascot pose={pose} className="w-full" />
            <figcaption className="mt-2 font-bold">{pose}</figcaption>
          </figure>
        ))}
      </section>
      <section className="flex flex-wrap items-end gap-4 rounded-card bg-primary p-6">
        {MASCOT_POSES.map((pose) => (
          <Mascot key={pose} pose={pose} className="size-20" />
        ))}
      </section>
    </main>
  );
}
