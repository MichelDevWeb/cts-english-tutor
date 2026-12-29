import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { buttonClass } from "./ui";

/** Previous and next links around the name of the week or month on screen. */
export function PeriodNav({
  label,
  previous,
  next,
}: {
  label: string;
  previous: { href: string; label: string };
  next: { href: string; label: string };
}) {
  const link = `${buttonClass("secondary")} w-12 shrink-0 px-0!`;
  return (
    <div className="flex items-center gap-2">
      <Link href={previous.href} aria-label={previous.label} className={link}>
        <ChevronLeft size={20} />
      </Link>
      <p className="min-w-40 text-center font-extrabold">{label}</p>
      <Link href={next.href} aria-label={next.label} className={link}>
        <ChevronRight size={20} />
      </Link>
    </div>
  );
}
