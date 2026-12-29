import { colors } from "@cts/shared";
import type { LucideIcon } from "./icons";
import type { ReactNode } from "react";
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Mascot, type MascotPose } from "./mascot";
import { Text } from "./text";

export { colors };

const BUTTON = {
  primary: { bg: colors.primary, edge: colors["primary-dark"], text: "#fff" },
  secondary: { bg: "#fff", edge: colors.line, text: colors.ink },
  // The main action on a teal surface.
  accent: { bg: colors.accent, edge: colors["accent-edge"], text: colors.ink },
} as const;

/** Pill button with a solid bottom edge, 60dp tall so grade-1 children can tap it easily. */
export function BigButton({
  label,
  onPress,
  loading,
  variant = "primary",
  icon: Icon,
}: {
  label: string;
  onPress: () => void;
  loading?: boolean;
  variant?: keyof typeof BUTTON;
  icon?: LucideIcon;
}) {
  const c = BUTTON[variant];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      disabled={loading}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: c.bg, borderColor: c.edge },
        pressed && styles.pressed,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={c.text} />
      ) : (
        <>
          {Icon && <Icon size={22} color={c.text} />}
          <Text style={[styles.buttonText, { color: c.text }]}>{label}</Text>
        </>
      )}
    </Pressable>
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
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.iconButton,
        { width: size, height: size, borderRadius: size / 2 },
        disabled && { opacity: 0.4 },
        pressed && styles.pressed,
      ]}
    >
      <Icon size={26} color={colors.ink} />
    </Pressable>
  );
}

export function Card({ style, children }: { style?: StyleProp<ViewStyle>; children: ReactNode }) {
  return <View style={[cardStyle, style]}>{children}</View>;
}

/** Centered empty state: Capy and one short line of text. */
export function EmptyState({ pose = "sleep", text }: { pose?: MascotPose; text: string }) {
  return (
    <View style={styles.empty}>
      <Mascot pose={pose} size={150} />
      <Text style={styles.emptyText}>{text}</Text>
    </View>
  );
}

export function Heading({ children }: { children: ReactNode }) {
  return (
    <Text accessibilityRole="header" style={styles.heading}>
      {children}
    </Text>
  );
}

export function ProgressBar({ value, dark }: { value: number; dark?: boolean }) {
  return (
    <View
      style={[styles.bar, { backgroundColor: dark ? "rgba(0,0,0,0.25)" : "#E2E8F0" }]}
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: Math.round(value * 100) }}
    >
      <View
        style={[
          styles.bar,
          { width: `${value * 100}%`, backgroundColor: dark ? colors.accent : colors.primary },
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
  children,
}: {
  title: string;
  onRefresh?: () => void;
  refreshing?: boolean;
  children: ReactNode;
}) {
  return (
    <SafeAreaView edges={["top", "left", "right"]} style={styles.screen}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          onRefresh && (
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={[colors.primary]}
              tintColor={colors.primary}
            />
          )
        }
      >
        <Text accessibilityRole="header" style={styles.title}>
          {title}
        </Text>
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
  borderColor: colors.line,
  padding: 14,
};

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.canvas },
  content: { flexGrow: 1, padding: 16, gap: 14, width: "100%", maxWidth: 640, alignSelf: "center" },
  title: { fontSize: 28, lineHeight: 36, fontWeight: "800", color: colors.ink },
  heading: { fontSize: 20, fontWeight: "800", color: colors.ink, marginTop: 6 },
  button: {
    minHeight: 60,
    flexDirection: "row",
    gap: 10,
    borderRadius: 30,
    borderWidth: 1,
    borderBottomWidth: 4,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
  },
  pressed: { opacity: 0.85 },
  buttonText: { flexShrink: 1, fontSize: 20, fontWeight: "800" },
  iconButton: {
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderBottomWidth: 4,
    borderColor: colors.line,
    backgroundColor: "#fff",
  },
  empty: { flexGrow: 1, alignItems: "center", justifyContent: "center", gap: 12, padding: 16 },
  emptyText: { fontSize: 20, lineHeight: 28, color: colors.muted, textAlign: "center" },
  bar: { height: 12, borderRadius: 6, overflow: "hidden" },
});
