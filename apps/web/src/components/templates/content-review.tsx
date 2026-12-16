import type { ReactNode } from "react";
import { t } from "@/lib/i18n";
import { Badge, Card, type Tone } from "../ui";

export interface ContentReviewProps {
  title: string;
  status: { label: string; tone: Tone };
  sections: { heading: string; body: string; sources: { document: string; page: number }[] }[];
  /** Approve / edit buttons; the page owns what they do. */
  actions: ReactNode;
}

/** Generated content next to the source pages the teacher checks it against. */
export function ContentReview({ title, status, sections, actions }: ContentReviewProps) {
  return (
    <Card>
      <div className="flex flex-wrap items-center gap-3 border-b border-line pb-4">
        <h2 className="text-xl font-extrabold">{title}</h2>
        <Badge tone={status.tone}>{status.label}</Badge>
        <div className="flex flex-wrap gap-2 sm:ml-auto">{actions}</div>
      </div>
      <div className="divide-y divide-line">
        {sections.map((s) => (
          <section key={s.heading} className="grid gap-4 py-5 lg:grid-cols-[1fr_16rem]">
            <div>
              <h3 className="font-extrabold">{s.heading}</h3>
              <p className="mt-1 max-w-prose whitespace-pre-line">{s.body}</p>
            </div>
            <aside className="rounded-xl bg-canvas p-3 text-sm">
              <p className="font-bold text-muted">{t.learn.sources}</p>
              <ul className="mt-1 space-y-1">
                {s.sources.map((x) => (
                  <li key={`${x.document}-${x.page}`}>
                    {x.document}, {t.learn.page} {x.page}
                  </li>
                ))}
              </ul>
            </aside>
          </section>
        ))}
      </div>
    </Card>
  );
}
