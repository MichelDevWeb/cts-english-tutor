import { createApiClient } from "@cts/shared";
import { Platform } from "react-native";
import { authClient } from "./auth-client";
import { API_URL } from "./config";

/**
 * CTS API client. On iOS/Android it sends the session cookie stored by the auth client;
 * on web the browser sends its own cookies (credentials: "include").
 */
export const api = createApiClient({
  baseUrl: API_URL,
  headers: async () => {
    if (Platform.OS === "web") return undefined;
    const cookie = await authClient.getCookie();
    return cookie ? { cookie } : undefined;
  },
});
