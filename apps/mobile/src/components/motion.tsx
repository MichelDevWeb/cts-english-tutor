import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  Platform,
  Pressable,
  StyleSheet,
  View,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import Animated, {
  Easing,
  FadeIn,
  FadeOut,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { haptics } from "../lib/haptics";
import { useTheme } from "../lib/theme";
import { CircleAlert, CircleCheck, Sparkles } from "./icons";
import { Text } from "./text";

const ReanimatedPressable = Animated.createAnimatedComponent(Pressable);

/** Smooth, zero-bounce easing curve used across the whole app. */
export const SMOOTH_EASE = Easing.out(Easing.cubic);

/** Pressable with subtle, non-bouncing scale feedback (iOS) and clipped ripple (Android). */
export function AnimatedPressable({
  style,
  scaleTo = 0.985,
  haptic,
  onPressIn,
  onPressOut,
  onPress,
  disabled,
  children,
  ...props
}: Omit<PressableProps, "style" | "children"> & {
  style?: StyleProp<ViewStyle>;
  scaleTo?: number;
  haptic?: "light" | "medium" | "selection";
  children: ReactNode;
}) {
  const reduced = useReducedMotion();
  const scale = useSharedValue(1);
  const { isDark } = useTheme();

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <ReanimatedPressable
      {...props}
      disabled={disabled}
      android_ripple={
        Platform.OS === "android"
          ? {
              color: isDark ? "rgba(255,255,255,0.10)" : "rgba(190,24,93,0.10)",
              foreground: true,
            }
          : undefined
      }
      onPressIn={(e) => {
        if (!reduced && !disabled) {
          scale.value = withTiming(scaleTo, { duration: 90, easing: SMOOTH_EASE });
        }
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        if (!reduced) {
          scale.value = withTiming(1, { duration: 140, easing: SMOOTH_EASE });
        }
        onPressOut?.(e);
      }}
      onPress={(e) => {
        if (haptic) haptics[haptic]();
        onPress?.(e);
      }}
      style={[animatedStyle, style]}
    >
      {children}
    </ReanimatedPressable>
  );
}

/** Gentle, non-bouncing fade-in wrapper that honours Reduced Motion. */
export function FadeInItem({
  index = 0,
  style,
  children,
}: {
  index?: number;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
}) {
  const reduced = useReducedMotion();
  if (reduced) return <View style={style}>{children}</View>;
  return (
    <Animated.View
      entering={FadeIn.delay(Math.min(index, 4) * 28).duration(180).easing(SMOOTH_EASE)}
      style={style}
    >
      {children}
    </Animated.View>
  );
}

/** Soft pulsing shimmer block for loading states. */
export function Skeleton({
  height = 18,
  width = "100%",
  radius = 10,
  style,
}: {
  height?: number;
  width?: number | `${number}%`;
  radius?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const { surface } = useTheme();
  const reduced = useReducedMotion();
  const opacity = useSharedValue(0.65);

  useEffect(() => {
    if (reduced) return;
    opacity.value = withRepeat(
      withSequence(withTiming(1, { duration: 650 }), withTiming(0.45, { duration: 650 })),
      -1,
      true,
    );
  }, [reduced, opacity]);

  const animStyle = useAnimatedStyle(() => ({ opacity: opacity.value }));

  return (
    <Animated.View
      style={[
        { height, width, borderRadius: radius, backgroundColor: surface.skeleton },
        animStyle,
        style,
      ]}
    />
  );
}

export function SkeletonCard({ lines = 2 }: { lines?: number }) {
  const { colors, surface } = useTheme();
  return (
    <View
      style={[
        sk.card,
        { backgroundColor: surface.surface, borderColor: colors.line },
      ]}
    >
      <Skeleton height={44} width={44} radius={14} />
      <View style={{ flex: 1, gap: 8 }}>
        <Skeleton height={16} width="72%" radius={8} />
        {lines > 1 && <Skeleton height={12} width="48%" radius={6} />}
        {lines > 2 && <Skeleton height={12} width="85%" radius={6} />}
      </View>
    </View>
  );
}

export type ToastKind = "success" | "error" | "info";

interface ToastState {
  id: number;
  message: string;
  kind: ToastKind;
}

interface ToastContextValue {
  show: (message: string, kind?: ToastKind) => void;
}

const ToastContext = createContext<ToastContextValue>({ show: () => {} });

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<ToastState | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const insets = useSafeAreaInsets();
  const { colors, surface } = useTheme();

  const show = useCallback((message: string, kind: ToastKind = "success") => {
    if (timer.current) clearTimeout(timer.current);
    if (kind === "success") haptics.success();
    else if (kind === "error") haptics.error();
    else haptics.light();
    const id = Date.now();
    setToast({ id, message, kind });
    timer.current = setTimeout(() => {
      setToast((cur) => (cur?.id === id ? null : cur));
    }, 2800);
  }, []);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  const value = useMemo(() => ({ show }), [show]);

  const tone =
    toast?.kind === "error"
      ? { bg: colors["danger-soft"], border: colors.danger, text: colors.danger, Icon: CircleAlert }
      : toast?.kind === "info"
        ? {
            bg: surface.surfaceElevated,
            border: colors.primary,
            text: colors.ink,
            Icon: Sparkles,
          }
        : {
            bg: colors["primary-soft"],
            border: colors.primary,
            text: colors["primary-dark"],
            Icon: CircleCheck,
          };

  return (
    <ToastContext.Provider value={value}>
      {children}
      {toast && (
        <View
          pointerEvents="box-none"
          style={[sk.toastWrap, { top: Math.max(insets.top, 12) + 8 }]}
        >
          <Animated.View
            key={toast.id}
            entering={FadeIn.duration(160).easing(SMOOTH_EASE)}
            exiting={FadeOut.duration(140)}
            accessibilityLiveRegion="polite"
            style={[
              sk.toast,
              {
                backgroundColor: tone.bg,
                borderColor: tone.border,
              },
            ]}
          >
            <tone.Icon size={20} color={tone.text} />
            <Text style={[sk.toastText, { color: tone.text }]}>{toast.message}</Text>
          </Animated.View>
        </View>
      )}
    </ToastContext.Provider>
  );
}

export function useToast() {
  return useContext(ToastContext);
}

const sk = StyleSheet.create({
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
  },
  toastWrap: {
    position: "absolute",
    left: 16,
    right: 16,
    alignItems: "center",
    zIndex: 999,
  },
  toast: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    maxWidth: 480,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 16,
    borderWidth: 1.5,
    shadowColor: "#1e1222",
    shadowOpacity: 0.14,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 8,
  },
  toastText: { fontSize: 15, fontWeight: "700", flexShrink: 1 },
});
