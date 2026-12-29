import type { ReactNode } from "react";

/** Top of a page: title, one line of intro, the main action on the right. */
export function PageHeader({
  title,
  intro,
  children,
  aside,
}: {
  title: string;
  intro?: string;
  children?: ReactNode;
  /** A card next to the title, e.g. a score. */
  aside?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4">
      <div className="min-w-0 flex-1 basis-72 space-y-1">
        <h1 className="text-2xl leading-tight font-extrabold wrap-break-word sm:text-3xl">
          {title}
        </h1>
        {intro && <p className="max-w-prose text-muted">{intro}</p>}
      </div>
      {children && <div className="flex flex-wrap gap-3">{children}</div>}
      {aside}
    </div>
  );
}
