import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

/** Safe small-value persistence: SecureStore on iOS/Android, localStorage on web. */
export function getStoredItem(key: string): string | null {
  try {
    if (Platform.OS === "web") {
      return typeof localStorage !== "undefined" ? localStorage.getItem(key) : null;
    }
    return SecureStore.getItem(key);
  } catch {
    return null;
  }
}

export function setStoredItem(key: string, value: string): void {
  try {
    if (Platform.OS === "web") {
      if (typeof localStorage !== "undefined") localStorage.setItem(key, value);
      return;
    }
    SecureStore.setItem(key, value);
  } catch {
    // Ignore storage errors so UI state still updates.
  }
}
