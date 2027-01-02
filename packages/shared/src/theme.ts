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

export type ThemeColors = { [K in keyof typeof colors]: string };

/**
 * Dark-mode palette with the exact same keys as `colors`.
 * Every foreground/background pair targets WCAG AA (>= 4.5:1).
 */
export const darkColors: ThemeColors = {
  primary: "#14b8a6",
  "primary-dark": "#2dd4bf",
  "primary-soft": "#102e2c",
  accent: "#fbbf24",
  "accent-edge": "#d97706",
  "accent-dark": "#fcd34d",
  "accent-soft": "#332409",
  ink: "#f1f5f9",
  muted: "#94a3b8",
  line: "#243242",
  canvas: "#0b1117",
  danger: "#f87171",
  "danger-soft": "#3b1318",
};

/** Readable skill badges on dark surfaces. */
export const darkSkillColors: Record<Skill, { dark: string; soft: string }> = {
  vocabulary: { dark: "#fcd34d", soft: "#332409" },
  grammar: { dark: "#5eead4", soft: "#102e2c" },
  reading: { dark: "#93c5fd", soft: "#172554" },
  listening: { dark: "#d8b4fe", soft: "#2e1065" },
  writing: { dark: "#fda4af", soft: "#4c0519" },
  speaking: { dark: "#fdba74", soft: "#431407" },
  pronunciation: { dark: "#67e8f9", soft: "#083344" },
};

export interface SurfaceColors {
  surface: string;
  surfaceElevated: string;
  surfaceSubtle: string;
  tabBar: string;
  inputBg: string;
  overlay: string;
  skeleton: string;
  skeletonHighlight: string;
  onPrimary: string;
  onAccent: string;
  onDanger: string;
}

/** Semantic surface tokens used primarily by mobile (cards, sheets, inputs, tab bar). */
export const surfaceColors: Record<"light" | "dark", SurfaceColors> = {
  light: {
    surface: "#ffffff",
    surfaceElevated: "#ffffff",
    surfaceSubtle: "#f1f5f9",
    tabBar: "#ffffff",
    inputBg: "#ffffff",
    overlay: "rgba(15, 23, 42, 0.45)",
    skeleton: "#e2e8f0",
    skeletonHighlight: "#f1f5f9",
    onPrimary: "#ffffff",
    onAccent: "#0f172a",
    onDanger: "#ffffff",
  },
  dark: {
    surface: "#131c26",
    surfaceElevated: "#1b2735",
    surfaceSubtle: "#1a2532",
    tabBar: "#101820",
    inputBg: "#0f1722",
    overlay: "rgba(0, 0, 0, 0.65)",
    skeleton: "#1e293b",
    skeletonHighlight: "#2b3a4f",
    onPrimary: "#042f2e",
    onAccent: "#0f172a",
    onDanger: "#450a0a",
  },
};
