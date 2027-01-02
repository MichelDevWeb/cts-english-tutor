import {
  colors as lightColors,
  darkColors,
  darkSkillColors,
  skillColors as lightSkillColors,
  surfaceColors,
  type Skill,
  type SurfaceColors,
  type ThemeColors,
} from "@cts/shared";
import { NavigationBar } from "expo-navigation-bar";
import { StatusBar } from "expo-status-bar";
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import { Platform, useColorScheme } from "react-native";
import { getStoredItem, setStoredItem } from "./storage";

export type ThemeMode = "system" | "light" | "dark";

const THEME_KEY = "cts-theme-mode";

function readInitialMode(): ThemeMode {
  const saved = getStoredItem(THEME_KEY);
  return saved === "light" || saved === "dark" || saved === "system" ? saved : "system";
}

export interface ThemeValue {
  mode: ThemeMode;
  setMode: (mode: ThemeMode) => void;
  scheme: "light" | "dark";
  isDark: boolean;
  colors: ThemeColors;
  skillColors: Record<Skill, { dark: string; soft: string }>;
  surface: SurfaceColors;
}

const ThemeContext = createContext<ThemeValue>({
  mode: "system",
  setMode: () => {},
  scheme: "light",
  isDark: false,
  colors: lightColors,
  skillColors: lightSkillColors,
  surface: surfaceColors.light,
});

export function ThemeProvider({ children }: { children: ReactNode }) {
  const systemScheme = useColorScheme();
  const [mode, setModeState] = useState<ThemeMode>(readInitialMode);

  const setMode = useCallback((next: ThemeMode) => {
    setModeState(next);
    setStoredItem(THEME_KEY, next);
  }, []);

  const scheme: "light" | "dark" =
    mode === "system" ? (systemScheme === "dark" ? "dark" : "light") : mode;
  const isDark = scheme === "dark";

  const value = useMemo<ThemeValue>(
    () => ({
      mode,
      setMode,
      scheme,
      isDark,
      colors: isDark ? darkColors : lightColors,
      skillColors: isDark ? darkSkillColors : lightSkillColors,
      surface: surfaceColors[scheme],
    }),
    [mode, setMode, scheme, isDark],
  );

  return (
    <ThemeContext.Provider value={value}>
      <StatusBar style={isDark ? "light" : "dark"} />
      {Platform.OS === "android" && <NavigationBar style={isDark ? "light" : "dark"} />}
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme(): ThemeValue {
  return useContext(ThemeContext);
}
