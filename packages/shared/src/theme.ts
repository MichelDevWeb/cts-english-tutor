import type { Skill } from "./content/common";

/**
 * Colours shared by web and mobile. The web has the same values as CSS variables in
 * apps/web/src/app/globals.css; a test there fails when the two differ.
 */
export const colors = {
  primary: "#be185d",
  "primary-dark": "#9d174d",
  "primary-soft": "#fce7f3",
  accent: "#7c3aed",
  "accent-edge": "#5b21b6",
  "accent-dark": "#5b21b6",
  "accent-soft": "#ede9fe",
  ink: "#1e1222",
  muted: "#64536b",
  line: "#f0dce5",
  canvas: "#fdf8fa",
  danger: "#b91c1c",
  "danger-soft": "#fee2e2",
} as const;

/** `dark` on `soft`; every pair has at least 4.5:1 contrast. Always shown next to the name. */
export const skillColors: Record<Skill, { dark: string; soft: string }> = {
  vocabulary: { dark: "#92400e", soft: "#fef3c7" },
  grammar: { dark: "#9d174d", soft: "#fce7f3" },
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
  primary: "#f472b6",
  "primary-dark": "#f9a8d4",
  "primary-soft": "#3b0f26",
  accent: "#a78bfa",
  "accent-edge": "#7c3aed",
  "accent-dark": "#c4b5fd",
  "accent-soft": "#281b45",
  ink: "#faf5f8",
  muted: "#b8a3b8",
  line: "#332238",
  canvas: "#120d14",
  danger: "#f87171",
  "danger-soft": "#3b1318",
};

/** Readable skill badges on dark surfaces. */
export const darkSkillColors: Record<Skill, { dark: string; soft: string }> = {
  vocabulary: { dark: "#fcd34d", soft: "#332409" },
  grammar: { dark: "#f9a8d4", soft: "#3b0f26" },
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
    surfaceSubtle: "#f7eef3",
    tabBar: "#ffffff",
    inputBg: "#ffffff",
    overlay: "rgba(30, 18, 34, 0.48)",
    skeleton: "#f2e2ea",
    skeletonHighlight: "#faf3f6",
    onPrimary: "#ffffff",
    onAccent: "#ffffff",
    onDanger: "#ffffff",
  },
  dark: {
    surface: "#1c1420",
    surfaceElevated: "#251a2b",
    surfaceSubtle: "#221827",
    tabBar: "#160f19",
    inputBg: "#18111c",
    overlay: "rgba(0, 0, 0, 0.68)",
    skeleton: "#2a1e30",
    skeletonHighlight: "#382840",
    onPrimary: "#2a0818",
    onAccent: "#1e1038",
    onDanger: "#450a0a",
  },
};
