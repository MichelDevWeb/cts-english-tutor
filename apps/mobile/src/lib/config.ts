import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

const SERVER_KEY = "cts-server";

/** Test APKs only: the tester types the API address on the sign-in screen. */
export const TEST_BUILD = process.env.EXPO_PUBLIC_TEST_BUILD === "1" && Platform.OS !== "web";

/**
 * API origin. On a real phone `localhost` is the phone itself: set EXPO_PUBLIC_API_URL to
 * your computer's LAN address (e.g. http://192.168.1.10:8787) in apps/mobile/.env.
 */
export const API_URL =
  (TEST_BUILD ? SecureStore.getItem(SERVER_KEY) : null) ??
  process.env.EXPO_PUBLIC_API_URL ??
  "http://localhost:8787";

/** Takes effect after a reload: the API and auth clients read the address when they start. */
export const saveServer = (url: string) => SecureStore.setItem(SERVER_KEY, url);
