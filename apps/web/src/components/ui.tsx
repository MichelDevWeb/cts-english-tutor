import type { ReactNode } from "react";
import { Mascot, type MascotPose } from "./mascot";

const BUTTON = {
  primary: "border-primary-dark bg-primary text-white hover:bg-primary-dark",
  secondary: "border-line bg-white text-ink hover:bg-primary-soft",
} as const;

/** Pill button with a solid bottom edge. A class, so <button> and <Link> look the same. */
export function buttonClass(variant: keyof typeof BUTTON = "primary", size: "md" | "lg" = "md") {
  const sizing = size === "lg" ? "min-h-14 px-7 text-lg" : "min-h-12 px-5 text-sm";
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

export function Card({ className = "", children }: { className?: string; children: ReactNode }) {
  return (
    <div className={`rounded-card border border-b-4 border-line bg-white p-5 ${className}`}>
      {children}
    </div>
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
