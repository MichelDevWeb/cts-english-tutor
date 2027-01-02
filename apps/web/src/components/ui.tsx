import { Check, ChevronRight, X } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { Mascot, type MascotPose } from "./mascot";

const BUTTON = {
  primary: "border-primary-dark bg-primary text-white hover:bg-primary-dark",
  secondary: "border-line bg-white text-ink hover:bg-primary-soft",
  // The main action on a teal surface (primary would disappear there).
  accent: "border-accent-edge bg-accent text-ink hover:brightness-95",
  ghost: "border-transparent text-primary-dark hover:bg-primary-soft",
} as const;

/** Pill button with a solid bottom edge. A class, so <button> and <Link> look the same. */
export function buttonClass(variant: keyof typeof BUTTON = "primary", size: "md" | "lg" = "md") {
  const sizing = size === "lg" ? "min-h-15 px-7 text-lg" : "min-h-12 px-5 text-sm";
  return `inline-flex items-center justify-center gap-2 rounded-full border border-b-4 font-bold transition active:translate-y-0.5 disabled:pointer-events-none disabled:opacity-50 ${sizing} ${BUTTON[variant]}`;
}

/** Inputs and selects. Add a width next to it. */
export const inputClass =
  "min-h-12 rounded-xl border border-slate-400 bg-white px-3.5 py-2 text-ink placeholder:text-muted";

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block space-y-1.5">
      <span className="block text-sm font-bold">{label}</span>
      {children}
    </label>
  );
}

/** Flat for teachers; `play` adds the solid bottom edge of the buttons, for the student area. */
export function cardClass(play = false) {
  return `rounded-card border border-line bg-white ${play ? "border-b-4" : ""}`;
}

export function Card({
  className = "",
  play,
  children,
}: {
  className?: string;
  play?: boolean;
  children: ReactNode;
}) {
  return <div className={`${cardClass(play)} p-5 ${className}`}>{children}</div>;
}

/** Heading of a block, with an optional link or button on the right. */
export function SectionTitle({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="flex min-h-11 flex-wrap items-center justify-between gap-x-3">
      <h2 className="text-xl font-extrabold">{title}</h2>
      {children}
    </div>
  );
}

/** "See all" link next to a SectionTitle. */
export function MoreLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link
      href={href}
      className="inline-flex min-h-11 items-center gap-1 text-sm font-bold text-primary-dark hover:underline"
    >
      {children}
      <ChevronRight size={16} aria-hidden />
    </Link>
  );
}

const CHOICE = {
  idle: ["border-line bg-white hover:bg-primary-soft", "bg-canvas text-ink"],
  picked: ["border-primary bg-primary-soft", "bg-primary text-white"],
  correct: ["border-primary bg-primary-soft", "bg-primary text-white"],
  wrong: ["border-danger bg-red-50", "bg-danger text-white"],
} as const;
export type ChoiceState = keyof typeof CHOICE;

/** Look of one answer: at least 64px high. Right and wrong also get a mark, not only a colour. */
export function choiceClass(state: ChoiceState) {
  return `flex min-h-16 w-full items-center gap-3.5 rounded-2xl border-2 border-b-4 py-2 pr-4 pl-2.5 text-left text-xl font-bold ${CHOICE[state][0]}`;
}

export function ChoiceContent({
  letter,
  state,
  children,
}: {
  letter: string;
  state: ChoiceState;
  children: ReactNode;
}) {
  return (
    <>
      <span
        aria-hidden
        className={`grid size-11 shrink-0 place-items-center rounded-xl ${CHOICE[state][1]}`}
      >
        {letter}
      </span>
      <span className="min-w-0 flex-1 wrap-break-word">{children}</span>
      {state === "correct" && <Check className="shrink-0 text-primary" aria-hidden />}
      {state === "wrong" && <X className="shrink-0 text-danger" aria-hidden />}
    </>
  );
}

/** Initials in a circle, or the user's avatar photo when present. */
export function Avatar({ name, image }: { name: string; image?: string | null }) {
  if (image) {
    return (
      <img
        src={image}
        alt=""
        aria-hidden
        className="size-10 shrink-0 rounded-full object-cover ring-1 ring-line"
      />
    );
  }
  const words = name.trim().split(/\s+/).slice(-2);
  return (
    <span
      aria-hidden
      className="grid size-10 shrink-0 place-items-center rounded-full bg-primary-soft text-sm font-extrabold text-primary-dark"
    >
      {words.map((w) => w[0]?.toUpperCase()).join("")}
    </span>
  );
}

/** One number with its icon. */
export function StatTile({
  icon,
  value,
  label,
}: {
  icon: ReactNode;
  value: ReactNode;
  label: string;
}) {
  return (
    <div className={`${cardClass(true)} flex items-center gap-3 p-4 text-primary`}>
      {icon}
      <p className="text-ink">
        <span className="block text-2xl leading-tight font-extrabold">{value}</span>
        <span className="text-muted">{label}</span>
      </p>
    </div>
  );
}

/** Days left, as a number tile. */
export function CountTile({ value, unit }: { value: ReactNode; unit: string }) {
  return (
    <span className="grid w-14 shrink-0 self-center rounded-2xl bg-accent-soft py-1.5 text-center text-accent-dark">
      <span className="text-xl leading-tight font-extrabold">{value}</span>
      <span className="text-xs font-bold">{unit}</span>
    </span>
  );
}

const BADGE = {
  neutral: "bg-slate-100 text-slate-700",
  primary: "bg-primary-soft text-primary-dark",
  accent: "bg-accent-soft text-accent-dark",
  danger: "bg-danger-soft text-danger",
} as const;
export type Tone = keyof typeof BADGE;

export function Badge({ tone = "neutral", children }: { tone?: Tone; children: ReactNode }) {
  return (
    <span
      className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-bold ${BADGE[tone]}`}
    >
      {children}
    </span>
  );
}

export function EmptyState({ text, pose = "sleep" }: { text: string; pose?: MascotPose }) {
  return (
    <div className="flex flex-col items-center gap-3 py-8 text-center">
      <Mascot pose={pose} className="size-36" />
      <p className="text-lg font-bold text-muted">{text}</p>
    </div>
  );
}

/** `value` from 0 to 1. */
export function ProgressBar({ value, label }: { value: number; label: string }) {
  const percent = Math.round(value * 100);
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuenow={percent}
      aria-valuemin={0}
      aria-valuemax={100}
      className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200"
    >
      <div className="h-full rounded-full bg-primary" style={{ width: `${percent}%` }} />
    </div>
  );
}

/** `value` from 0 to 1. */
export function ProgressRing({ value, label }: { value: number; label: string }) {
  const percent = Math.round(value * 100);
  return (
    <svg viewBox="0 0 80 80" role="img" aria-label={`${label}: ${percent}%`} className="size-20">
      <g fill="none" strokeWidth={8} transform="rotate(-90 40 40)">
        <circle cx={40} cy={40} r={34} className="stroke-slate-200" />
        {percent > 0 && (
          <circle
            cx={40}
            cy={40}
            r={34}
            pathLength={100}
            strokeDasharray={`${percent} 100`}
            className="stroke-primary"
          />
        )}
      </g>
      <text x={40} y={46} textAnchor="middle" className="fill-ink text-lg font-extrabold">
        {percent}%
      </text>
    </svg>
  );
}
