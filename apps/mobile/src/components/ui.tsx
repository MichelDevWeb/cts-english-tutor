import { colors as lightColors } from "@cts/shared";
import type { LucideIcon } from "./icons";
import type { ReactNode } from "react";
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import Animated, { useAnimatedStyle, withTiming } from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";
import { useTheme } from "../lib/theme";
import { Mascot, type MascotPose } from "./mascot";
import { AnimatedPressable } from "./motion";
import { Text } from "./text";

/** Default light tokens (prefer `useTheme().colors` in new code for Dark Mode). */
export const colors = lightColors;

/** Pill button with a solid bottom edge, 60dp tall so grade-1 children can tap it easily. */
export function BigButton({
  label,
  onPress,
  loading,
  disabled,
  variant = "primary",
  icon: Icon,
}: {
  label: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  variant?: "primary" | "secondary" | "accent";
  icon?: LucideIcon;
}) {
  const { colors: c, surface } = useTheme();
  const palette =
    variant === "accent"
      ? { bg: c.accent, edge: c["accent-edge"], text: surface.onAccent }
      : variant === "secondary"
        ? { bg: surface.surface, edge: c.line, text: c.ink }
        : { bg: c.primary, edge: c["primary-dark"], text: surface.onPrimary };

  return (
    <AnimatedPressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      disabled={loading || disabled}
      haptic="light"
      style={[
        styles.button,
        { backgroundColor: palette.bg, borderColor: palette.edge },
        (loading || disabled) && { opacity: 0.55 },
      ]}
    >
      {loading ? (
        <ActivityIndicator color={palette.text} />
      ) : (
        <>
          {Icon && <Icon size={22} color={palette.text} />}
          <Text style={[styles.buttonText, { color: palette.text }]}>{label}</Text>
        </>
      )}
    </AnimatedPressable>
  );
}

/** Round button with only an icon: `label` is read by screen readers. */
export function IconButton({
  label,
  icon: Icon,
  onPress,
  disabled,
  size = 52,
}: {
  label: string;
  icon: LucideIcon;
  onPress: () => void;
  disabled?: boolean;
  size?: number;
}) {
  const { colors: c, surface } = useTheme();
  return (
    <AnimatedPressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
      haptic="light"
      style={[
        styles.iconButton,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: surface.surface,
          borderColor: c.line,
        },
        disabled && { opacity: 0.4 },
      ]}
    >
      <Icon size={26} color={c.ink} />
    </AnimatedPressable>
  );
}

export function Card({ style, children }: { style?: StyleProp<ViewStyle>; children: ReactNode }) {
  const { colors: c, surface } = useTheme();
  return (
    <View
      style={[
        cardStyle,
        { backgroundColor: surface.surface, borderColor: c.line },
        style,
      ]}
    >
      {children}
    </View>
  );
}

/** Centered empty state: Capy and one short line of text. */
export function EmptyState({ pose = "sleep", text }: { pose?: MascotPose; text: string }) {
  const { colors: c } = useTheme();
  return (
    <View style={styles.empty}>
      <Mascot pose={pose} size={150} />
      <Text style={[styles.emptyText, { color: c.muted }]}>{text}</Text>
    </View>
  );
}

export function Heading({ children }: { children: ReactNode }) {
  const { colors: c } = useTheme();
  return (
    <Text accessibilityRole="header" style={[styles.heading, { color: c.ink }]}>
      {children}
    </Text>
  );
}

export function ProgressBar({ value, dark }: { value: number; dark?: boolean }) {
  const { colors: c, surface } = useTheme();
  const clamped = Math.max(0, Math.min(1, Number.isFinite(value) ? value : 0));
  const fillStyle = useAnimatedStyle(() => ({
    width: withTiming(`${clamped * 100}%`, { duration: 280 }),
  }));
  return (
    <View
      style={[styles.bar, { backgroundColor: dark ? "rgba(0,0,0,0.25)" : surface.skeleton }]}
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: Math.round(clamped * 100) }}
    >
      <Animated.View
        style={[
          styles.bar,
          { backgroundColor: dark ? c.accent : c.primary },
          fillStyle,
        ]}
      />
    </View>
  );
}

/** A tab screen: safe area, title, scrolling content that reloads when pulled down. */
export function Screen({
  title,
  onRefresh,
  refreshing = false,
  headerRight,
  children,
}: {
  title: string;
  onRefresh?: () => void;
  refreshing?: boolean;
  headerRight?: ReactNode;
  children: ReactNode;
}) {
  const { colors: c } = useTheme();
  return (
    <SafeAreaView edges={["top", "left", "right"]} style={[styles.screen, { backgroundColor: c.canvas }]}>
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          onRefresh && (
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={[c.primary]}
              tintColor={c.primary}
            />
          )
        }
      >
        <View style={styles.titleRow}>
          <Text accessibilityRole="header" style={[styles.title, { color: c.ink }]}>
            {title}
          </Text>
          {headerRight}
        </View>
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}

export const cardStyle: ViewStyle = {
  backgroundColor: "#fff",
  borderRadius: 20,
  borderWidth: 1,
  borderBottomWidth: 4,
  borderColor: lightColors.line,
  padding: 14,
};

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: {
    flexGrow: 1,
    padding: 16,
    paddingBottom: 28,
    gap: 14,
    width: "100%",
    maxWidth: 640,
    alignSelf: "center",
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  title: { fontSize: 30, lineHeight: 38, fontWeight: "800", flex: 1 },
  heading: { fontSize: 21, lineHeight: 28, fontWeight: "800", marginTop: 6 },
  button: {
    minHeight: 60,
    paddingHorizontal: 22,
    borderRadius: 999,
    borderWidth: 1,
    borderBottomWidth: 4,
    flexDirection: "row",
    gap: 8,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  buttonText: { fontSize: 19, fontWeight: "800" },
  iconButton: {
    borderWidth: 1,
    borderBottomWidth: 3,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  bar: { height: 10, borderRadius: 5 },
  empty: { flexGrow: 1, alignItems: "center", justifyContent: "center", gap: 8, padding: 24 },
  emptyText: { fontSize: 19, fontWeight: "700", textAlign: "center" },
});
