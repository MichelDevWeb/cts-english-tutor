import type { ReactNode } from "react";
import { Mascot, type MascotPose } from "./mascot";

/** Top banner of a page. `children`: main action. `aside`: a card next to the banner. */
export function PageHeader({
  title,
  intro,
  pose,
  children,
  aside,
}: {
  title: string;
  intro: string;
  pose: MascotPose;
  children?: ReactNode;
  aside?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-4 lg:flex-row">
      <div className="flex flex-1 items-center justify-between gap-4 rounded-card bg-linear-to-r from-primary-soft to-accent-soft px-5 py-4 sm:px-7">
        <div className="min-w-0 space-y-2 py-2">
          <h1 className="text-2xl font-extrabold wrap-break-word sm:text-3xl">{title}</h1>
          <p className="max-w-prose text-muted">{intro}</p>
          {children && <div className="pt-2">{children}</div>}
        </div>
        <Mascot pose={pose} className="size-20 shrink-0 sm:size-32" />
      </div>
      {aside}
    </div>
  );
}
