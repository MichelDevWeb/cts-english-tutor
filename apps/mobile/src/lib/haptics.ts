import * as Haptics from "expo-haptics";
import { Platform } from "react-native";

function safe(fn: () => Promise<void>) {
  if (Platform.OS === "web") return;
  void fn().catch(() => {});
}

/** Tactile feedback tuned for iOS Taptic Engine and Android haptics. */
export const haptics = {
  light: () => safe(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)),
  medium: () => safe(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)),
  selection: () => safe(() => Haptics.selectionAsync()),
  success: () => safe(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)),
  warning: () => safe(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning)),
  error: () => safe(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error)),
};
