import { expoClient } from "@better-auth/expo/client";
import { usernameClient } from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";
import * as SecureStore from "expo-secure-store";
import { API_URL } from "./config";

/** Better Auth client: the session cookie is kept in SecureStore on iOS/Android. */
export const authClient = createAuthClient({
  baseURL: API_URL,
  basePath: "/api/auth",
  plugins: [
    expoClient({ scheme: "ctsenglish", storagePrefix: "cts", storage: SecureStore }),
    usernameClient(),
  ],
});
