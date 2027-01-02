import { useEffect, useState, type ReactNode } from "react";
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
  type LayoutChangeEvent,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import ReanimatedSwipeable from "react-native-gesture-handler/ReanimatedSwipeable";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { API_URL } from "../lib/config";
import { haptics } from "../lib/haptics";
import { t } from "../lib/i18n";
import { useAppSession } from "../lib/session";
import { useTheme, type ThemeMode } from "../lib/theme";
import {
  ArrowLeft,
  ArrowLeftRight,
  ChevronRight,
  Eye,
  EyeOff,
  Search,
  X,
  type LucideIcon,
} from "./icons";
import { AnimatedPressable, SMOOTH_EASE } from "./motion";
import { Text, TextInput } from "./text";

/** Crisp card for Teacher & Admin screens. */
export function ProCard({
  style,
  children,
}: {
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
}) {
  const { colors, surface, isDark } = useTheme();
  return (
    <View
      style={[
        p.card,
        {
          backgroundColor: surface.surface,
          borderColor: colors.line,
          shadowOpacity: isDark ? 0 : 0.04,
          elevation: isDark ? 0 : 2,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}

export function ProButton({
  label,
  onPress,
  loading,
  disabled,
  variant = "primary",
  size = "md",
  icon: Icon,
  style,
}: {
  label: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  variant?: "primary" | "secondary" | "danger" | "ghost";
  size?: "sm" | "md";
  icon?: LucideIcon;
  style?: StyleProp<ViewStyle>;
}) {
  const { colors, surface } = useTheme();
  const palette =
    variant === "danger"
      ? { bg: colors.danger, border: colors.danger, text: surface.onDanger }
      : variant === "secondary"
        ? { bg: surface.surface, border: colors.line, text: colors.ink }
        : variant === "ghost"
          ? { bg: "transparent", border: "transparent", text: colors["primary-dark"] }
          : { bg: colors.primary, border: colors.primary, text: surface.onPrimary };

  return (
    <AnimatedPressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      disabled={loading || disabled}
      haptic="light"
      style={[
        p.button,
        size === "sm" && p.buttonSm,
        { backgroundColor: palette.bg, borderColor: palette.border },
        (loading || disabled) && { opacity: 0.5 },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={palette.text} />
      ) : (
        <>
          {Icon && <Icon size={size === "sm" ? 16 : 18} color={palette.text} />}
          <Text
            style={[
              p.buttonText,
              size === "sm" && { fontSize: 14 },
              { color: palette.text },
            ]}
          >
            {label}
          </Text>
        </>
      )}
    </AnimatedPressable>
  );
}

export type BadgeTone = "primary" | "accent" | "danger" | "muted";

export function Badge({
  label,
  tone = "muted",
}: {
  label: string;
  tone?: BadgeTone;
}) {
  const { colors, surface } = useTheme();
  const style =
    tone === "primary"
      ? { bg: colors["primary-soft"], text: colors["primary-dark"] }
      : tone === "accent"
        ? { bg: colors["accent-soft"], text: colors["accent-dark"] }
        : tone === "danger"
          ? { bg: colors["danger-soft"], text: colors.danger }
          : { bg: surface.surfaceSubtle, text: colors.muted };
  return (
    <View style={[p.badge, { backgroundColor: style.bg }]}>
      <Text style={[p.badgeText, { color: style.text }]}>{label}</Text>
    </View>
  );
}

export function Avatar({
  name,
  image,
  size = 40,
}: {
  name: string;
  image?: string | null;
  size?: number;
}) {
  const { colors } = useTheme();
  if (image) {
    const uri = image.startsWith("http") ? image : `${API_URL}${image}`;
    return (
      <Image
        source={{ uri }}
        style={{
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: colors["primary-soft"],
        }}
      />
    );
  }
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(-2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: colors["primary-soft"],
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Text
        style={{
          fontSize: Math.round(size * 0.36),
          fontWeight: "800",
          color: colors["primary-dark"],
        }}
      >
        {initials || "?"}
      </Text>
    </View>
  );
}

export function StatCard({
  icon: Icon,
  label,
  value,
  hint,
  tone = "primary",
  onPress,
  footer,
}: {
  icon: LucideIcon;
  label: string;
  value: string;
  hint?: string;
  tone?: "primary" | "accent" | "danger";
  onPress?: () => void;
  footer?: ReactNode;
}) {
  const { colors, surface, isDark } = useTheme();
  const iconTone =
    tone === "accent"
      ? { bg: colors["accent-soft"], fg: colors["accent-dark"] }
      : tone === "danger"
        ? { bg: colors["danger-soft"], fg: colors.danger }
        : { bg: colors["primary-soft"], fg: colors["primary-dark"] };

  const body = (
    <View
      style={[
        p.statCard,
        {
          backgroundColor: surface.surface,
          borderColor: colors.line,
          shadowOpacity: isDark ? 0 : 0.04,
          elevation: isDark ? 0 : 2,
        },
      ]}
    >
      <View style={p.statTop}>
        <View style={[p.statIcon, { backgroundColor: iconTone.bg }]}>
          <Icon size={18} color={iconTone.fg} />
        </View>
        {onPress && <ChevronRight size={16} color={colors.muted} />}
      </View>
      <Text tabular style={[p.statValue, { color: colors.ink }]}>
        {value}
      </Text>
      <Text style={[p.statLabel, { color: colors.muted }]} numberOfLines={1}>
        {label}
      </Text>
      {hint ? (
        <Text tabular style={[p.statHint, { color: colors.muted }]} numberOfLines={2}>
          {hint}
        </Text>
      ) : null}
      {footer}
    </View>
  );

  if (!onPress) return body;
  return (
    <AnimatedPressable
      accessibilityRole="button"
      accessibilityLabel={`${label}: ${value}`}
      onPress={onPress}
      haptic="light"
      style={{ flex: 1 }}
    >
      {body}
    </AnimatedPressable>
  );
}

/** Smooth, non-bouncing segmented control. */
export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
}: {
  options: readonly { value: T; label: string; count?: number }[];
  value: T;
  onChange: (next: T) => void;
}) {
  const { colors, surface } = useTheme();
  const [width, setWidth] = useState(0);
  const idx = Math.max(
    0,
    options.findIndex((o) => o.value === value),
  );
  const segWidth = width > 0 ? (width - 8) / Math.max(1, options.length) : 0;
  const x = useSharedValue(0);

  useEffect(() => {
    if (segWidth > 0) {
      x.value = withTiming(idx * segWidth, { duration: 190, easing: SMOOTH_EASE });
    }
  }, [idx, segWidth, x]);

  const thumbStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: x.value }],
  }));

  function onLayout(e: LayoutChangeEvent) {
    setWidth(e.nativeEvent.layout.width);
  }

  return (
    <View
      onLayout={onLayout}
      accessibilityRole="tablist"
      style={[p.segWrap, { backgroundColor: surface.surfaceSubtle, borderColor: colors.line }]}
    >
      {segWidth > 0 && (
        <Animated.View
          style={[
            p.segThumb,
            {
              width: segWidth,
              backgroundColor: surface.surfaceElevated,
              borderColor: colors.line,
            },
            thumbStyle,
          ]}
        />
      )}
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <Pressable
            key={opt.value}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            onPress={() => {
              if (!active) {
                haptics.selection();
                onChange(opt.value);
              }
            }}
            style={p.segItem}
          >
            <Text
              numberOfLines={1}
              style={[
                p.segText,
                { color: active ? colors.ink : colors.muted, fontWeight: active ? "800" : "700" },
              ]}
            >
              {opt.label}
              {opt.count !== undefined ? ` (${opt.count})` : ""}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/**
 * Bottom sheet anchored immediately at the bottom edge from frame 0,
 * sliding smoothly without bounce or delayed repositioning.
 */
export function BottomSheet({
  visible,
  title,
  onClose,
  children,
}: {
  visible: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const { colors, surface } = useTheme();
  const insets = useSafeAreaInsets();
  const translateY = useSharedValue(480);
  const opacity = useSharedValue(0);

  useEffect(() => {
    if (visible) {
      opacity.value = withTiming(1, { duration: 170, easing: SMOOTH_EASE });
      translateY.value = withTiming(0, { duration: 220, easing: SMOOTH_EASE });
    } else {
      opacity.value = 0;
      translateY.value = 480;
    }
  }, [visible, opacity, translateY]);

  const backdropStyle = useAnimatedStyle(() => ({ opacity: opacity.value }));
  const sheetStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
  }));

  if (!visible) return null;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onClose}
    >
      <View style={p.sheetRoot}>
        <Animated.View
          style={[p.backdrop, { backgroundColor: surface.overlay }, backdropStyle]}
        >
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={onClose}
            accessibilityLabel={t.mobileTeacher.close}
          />
        </Animated.View>
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          style={p.sheetAvoid}
          pointerEvents="box-none"
        >
          <Animated.View
            style={[
              p.sheet,
              {
                backgroundColor: surface.surfaceElevated,
                borderColor: colors.line,
                paddingBottom: Math.max(insets.bottom, 16) + 12,
              },
              sheetStyle,
            ]}
          >
            <View style={[p.grabber, { backgroundColor: colors.line }]} />
            <View style={p.sheetHeader}>
              <Text accessibilityRole="header" style={[p.sheetTitle, { color: colors.ink }]}>
                {title}
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t.mobileTeacher.close}
                onPress={onClose}
                style={[p.closeBtn, { backgroundColor: surface.surfaceSubtle }]}
              >
                <X size={18} color={colors.muted} />
              </Pressable>
            </View>
            <ScrollView
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ gap: 12, paddingBottom: 4 }}
            >
              {children}
            </ScrollView>
          </Animated.View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

/** 1-hand swipeable row with a coloured trailing quick-action button. */
export function SwipeableRow({
  actionLabel,
  actionIcon: Icon,
  actionTone = "primary",
  onAction,
  children,
}: {
  actionLabel: string;
  actionIcon: LucideIcon;
  actionTone?: "primary" | "danger" | "accent";
  onAction: () => void;
  children: ReactNode;
}) {
  const { colors, surface } = useTheme();
  const palette =
    actionTone === "danger"
      ? { bg: colors.danger, fg: surface.onDanger }
      : actionTone === "accent"
        ? { bg: colors.accent, fg: surface.onAccent }
        : { bg: colors.primary, fg: surface.onPrimary };

  if (Platform.OS === "web") return <>{children}</>;

  return (
    <ReanimatedSwipeable
      overshootRight={false}
      rightThreshold={44}
      dragOffsetFromRight={18}
      onSwipeableOpen={() => haptics.selection()}
      renderRightActions={(_progress, _drag, swipeable) => (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={actionLabel}
          onPress={() => {
            swipeable.close();
            haptics.medium();
            onAction();
          }}
          style={[p.swipeAction, { backgroundColor: palette.bg }]}
        >
          <Icon size={18} color={palette.fg} />
          <Text style={[p.swipeLabel, { color: palette.fg }]}>{actionLabel}</Text>
        </Pressable>
      )}
    >
      {children}
    </ReanimatedSwipeable>
  );
}

/** Small top pill shown when an Admin is browsing the Teacher workspace. */
export function WorkspaceBanner() {
  const { isAdminInTeacherMode, setAdminMode } = useAppSession();
  const { colors } = useTheme();
  if (!isAdminInTeacherMode) return null;
  return (
    <AnimatedPressable
      onPress={() => setAdminMode("admin")}
      haptic="selection"
      accessibilityRole="button"
      accessibilityLabel={t.workspace.backToAdmin}
      style={[
        p.banner,
        { backgroundColor: colors["accent-soft"], borderColor: colors["accent-edge"] },
      ]}
    >
      <ArrowLeftRight size={15} color={colors["accent-dark"]} />
      <Text style={[p.bannerText, { color: colors["accent-dark"] }]}>
        {t.workspace.adminViewingTeacher}
      </Text>
      <Text style={[p.bannerAction, { color: colors["accent-dark"] }]}>
        {t.workspace.returnAdminShort} →
      </Text>
    </AnimatedPressable>
  );
}

export function ThemePicker() {
  const { mode, setMode, colors } = useTheme();
  const options: { value: ThemeMode; label: string }[] = [
    { value: "system", label: t.appearance.system },
    { value: "light", label: t.appearance.light },
    { value: "dark", label: t.appearance.dark },
  ];
  return (
    <View style={{ gap: 8 }}>
      <Text style={{ fontSize: 15, fontWeight: "700", color: colors.muted }}>
        {t.appearance.title}
      </Text>
      <SegmentedControl options={options} value={mode} onChange={setMode} />
    </View>
  );
}

export function SearchField({
  value,
  onChangeText,
  placeholder,
}: {
  value: string;
  onChangeText: (text: string) => void;
  placeholder: string;
}) {
  const { colors, surface } = useTheme();
  return (
    <View style={[p.search, { backgroundColor: surface.inputBg, borderColor: colors.line }]}>
      <Search size={18} color={colors.muted} />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        autoCapitalize="none"
        autoCorrect={false}
        style={[p.searchInput, { color: colors.ink }]}
      />
      {value.length > 0 && (
        <Pressable onPress={() => onChangeText("")} hitSlop={8}>
          <X size={16} color={colors.muted} />
        </Pressable>
      )}
    </View>
  );
}

export function FormField({
  label,
  value,
  onChangeText,
  placeholder,
  secureTextEntry,
  keyboardType,
  autoCapitalize,
  multiline,
}: {
  label: string;
  value: string;
  onChangeText: (v: string) => void;
  placeholder?: string;
  secureTextEntry?: boolean;
  keyboardType?: "default" | "email-address" | "numeric" | "number-pad" | "decimal-pad" | "phone-pad";
  autoCapitalize?: "none" | "sentences" | "words";
  multiline?: boolean;
}) {
  const { colors, surface } = useTheme();
  const [hidden, setHidden] = useState(Boolean(secureTextEntry));
  const isPassword = Boolean(secureTextEntry);

  return (
    <View style={{ gap: 6 }}>
      <Text style={{ fontSize: 14, fontWeight: "700", color: colors.muted }}>{label}</Text>
      <View
        style={[
          p.inputWrap,
          multiline && { minHeight: 84, alignItems: "flex-start" },
          { backgroundColor: surface.inputBg, borderColor: colors.line },
        ]}
      >
        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          secureTextEntry={isPassword && hidden}
          keyboardType={keyboardType}
          autoCapitalize={
            autoCapitalize ?? (isPassword || keyboardType === "email-address" ? "none" : "sentences")
          }
          autoCorrect={!isPassword && keyboardType !== "email-address"}
          multiline={multiline}
          style={[
            p.inputInner,
            multiline && { minHeight: 80, textAlignVertical: "top", paddingTop: 10 },
            { color: colors.ink },
          ]}
        />
        {isPassword && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={hidden ? t.studentV2.showPassword : t.studentV2.hidePassword}
            onPress={() => {
              haptics.selection();
              setHidden((v) => !v);
            }}
            hitSlop={8}
            style={p.eyeBtn}
          >
            {hidden ? (
              <Eye size={19} color={colors.muted} />
            ) : (
              <EyeOff size={19} color={colors.primary} />
            )}
          </Pressable>
        )}
      </View>
    </View>
  );
}

/** Tab/Stack screen shell for Teacher & Admin with compact header. */
export function ProScreen({
  title,
  subtitle,
  onRefresh,
  refreshing = false,
  headerRight,
  onBack,
  showWorkspaceBanner = true,
  children,
}: {
  title: string;
  subtitle?: string;
  onRefresh?: () => void;
  refreshing?: boolean;
  headerRight?: ReactNode;
  onBack?: () => void;
  showWorkspaceBanner?: boolean;
  children: ReactNode;
}) {
  const { colors } = useTheme();
  return (
    <SafeAreaView edges={["top", "left", "right"]} style={[p.screen, { backgroundColor: colors.canvas }]}>
      <ScrollView
        contentContainerStyle={p.content}
        keyboardShouldPersistTaps="handled"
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
        {showWorkspaceBanner && <WorkspaceBanner />}
        <View style={p.header}>
          {onBack && (
            <AnimatedPressable
              accessibilityRole="button"
              accessibilityLabel={t.play.back}
              onPress={onBack}
              haptic="light"
              style={[p.backBtn, { borderColor: colors.line }]}
            >
              <ArrowLeft size={20} color={colors.ink} />
            </AnimatedPressable>
          )}
          <View style={{ flex: 1 }}>
            <Text accessibilityRole="header" style={[p.title, { color: colors.ink }]} numberOfLines={2}>
              {title}
            </Text>
            {subtitle ? (
              <Text style={[p.subtitle, { color: colors.muted }]} numberOfLines={2}>
                {subtitle}
              </Text>
            ) : null}
          </View>
          {headerRight}
        </View>
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}

export function SectionHeader({ title, right }: { title: string; right?: ReactNode }) {
  const { colors } = useTheme();
  return (
    <View style={p.sectionHeader}>
      <Text accessibilityRole="header" style={[p.sectionTitle, { color: colors.ink }]}>
        {title}
      </Text>
      {right}
    </View>
  );
}

export function MenuRow({
  icon: Icon,
  label,
  value,
  badge,
  tone = "primary",
  onPress,
}: {
  icon: LucideIcon;
  label: string;
  value?: string;
  badge?: string;
  tone?: "primary" | "accent" | "danger";
  onPress: () => void;
}) {
  const { colors } = useTheme();
  const iconColors =
    tone === "accent"
      ? { bg: colors["accent-soft"], fg: colors["accent-dark"] }
      : tone === "danger"
        ? { bg: colors["danger-soft"], fg: colors.danger }
        : { bg: colors["primary-soft"], fg: colors["primary-dark"] };

  return (
    <AnimatedPressable onPress={onPress} haptic="light" style={p.menuRow}>
      <View style={[p.menuIcon, { backgroundColor: iconColors.bg }]}>
        <Icon size={18} color={iconColors.fg} />
      </View>
      <Text style={[p.menuLabel, { color: colors.ink }]}>{label}</Text>
      {badge && <Badge label={badge} tone={tone === "danger" ? "danger" : "accent"} />}
      {value && <Text style={{ fontSize: 13, color: colors.muted }}>{value}</Text>}
      <ChevronRight size={18} color={colors.muted} />
    </AnimatedPressable>
  );
}

const p = StyleSheet.create({
  screen: { flex: 1 },
  content: {
    flexGrow: 1,
    padding: 16,
    paddingBottom: 32,
    gap: 12,
    width: "100%",
    maxWidth: 680,
    alignSelf: "center",
  },
  header: { flexDirection: "row", alignItems: "center", gap: 10 },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  title: { fontSize: 26, lineHeight: 32, fontWeight: "800" },
  subtitle: { fontSize: 14, lineHeight: 20, marginTop: 1 },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 6,
  },
  sectionTitle: { fontSize: 17, fontWeight: "800" },
  card: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    shadowColor: "#1e1222",
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
  button: {
    minHeight: 46,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    overflow: "hidden",
  },
  buttonSm: { minHeight: 36, paddingHorizontal: 12, borderRadius: 10 },
  buttonText: { fontSize: 15, fontWeight: "800" },
  badge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999 },
  badgeText: { fontSize: 12, fontWeight: "800" },
  statCard: {
    flex: 1,
    borderRadius: 16,
    borderWidth: 1,
    padding: 13,
    gap: 4,
    shadowColor: "#1e1222",
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
    overflow: "hidden",
  },
  statTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  statIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  statValue: { fontSize: 22, lineHeight: 28, fontWeight: "800", marginTop: 4 },
  statLabel: { fontSize: 13, fontWeight: "700" },
  statHint: { fontSize: 12, lineHeight: 16 },
  segWrap: {
    flexDirection: "row",
    borderRadius: 12,
    borderWidth: 1,
    padding: 3,
    position: "relative",
    alignItems: "center",
  },
  segThumb: {
    position: "absolute",
    left: 3,
    top: 3,
    bottom: 3,
    borderRadius: 9,
    borderWidth: 0.5,
  },
  segItem: {
    flex: 1,
    minHeight: 36,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 6,
    zIndex: 1,
  },
  segText: { fontSize: 14 },
  sheetRoot: { flex: 1, justifyContent: "flex-end" },
  sheetAvoid: { justifyContent: "flex-end" },
  backdrop: { position: "absolute", top: 0, right: 0, bottom: 0, left: 0 },
  sheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 1,
    paddingHorizontal: 18,
    paddingTop: 10,
    maxHeight: "90%",
    gap: 12,
    elevation: 16,
  },
  grabber: { width: 38, height: 4, borderRadius: 2, alignSelf: "center", marginBottom: 4 },
  sheetHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  sheetTitle: { fontSize: 20, fontWeight: "800", flex: 1 },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  swipeAction: {
    minWidth: 86,
    borderRadius: 16,
    marginLeft: 8,
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    paddingHorizontal: 12,
  },
  swipeLabel: { fontSize: 12, fontWeight: "800" },
  banner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 12,
    borderWidth: 1,
    overflow: "hidden",
  },
  bannerText: { fontSize: 13, fontWeight: "700", flex: 1 },
  bannerAction: { fontSize: 13, fontWeight: "800" },
  search: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    minHeight: 44,
  },
  searchInput: { flex: 1, fontSize: 15, paddingVertical: 8 },
  inputWrap: {
    minHeight: 46,
    borderWidth: 1,
    borderRadius: 12,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    gap: 8,
  },
  inputInner: { flex: 1, fontSize: 16, paddingVertical: 10 },
  eyeBtn: { padding: 4 },
  menuRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 10,
  },
  menuIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  menuLabel: { flex: 1, fontSize: 16, fontWeight: "700" },
});
