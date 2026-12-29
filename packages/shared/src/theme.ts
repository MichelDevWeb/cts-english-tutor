import type { Skill } from "./content/common";

/**
 * Colours shared by web and mobile. The web has the same values as CSS variables in
 * apps/web/src/app/globals.css; a test there fails when the two differ.
 */
export const colors = {
  primary: "#0f766e",
  "primary-dark": "#115e59",
  "primary-soft": "#e6f5f2",
  accent: "#f59e0b",
  "accent-edge": "#b45309",
  "accent-dark": "#92400e",
  "accent-soft": "#fef3c7",
  ink: "#0f172a",
  muted: "#526077",
  line: "#dde5ea",
  canvas: "#f5f8f8",
  danger: "#b91c1c",
  "danger-soft": "#fee2e2",
} as const;

/** `dark` on `soft`; every pair has at least 4.5:1 contrast. Always shown next to the name. */
export const skillColors: Record<Skill, { dark: string; soft: string }> = {
  vocabulary: { dark: "#92400e", soft: "#fef3c7" },
  grammar: { dark: "#115e59", soft: "#e6f5f2" },
  reading: { dark: "#1e40af", soft: "#e0eaff" },
  listening: { dark: "#6b21a8", soft: "#f3e8ff" },
  writing: { dark: "#9f1239", soft: "#ffe4e9" },
  speaking: { dark: "#9a3412", soft: "#ffedd5" },
  pronunciation: { dark: "#155e75", soft: "#cffafe" },
};
