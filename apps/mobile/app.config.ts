import type { ConfigContext, ExpoConfig } from "expo/config";
import { withAndroidManifest } from "expo/config-plugins";

/**
 * app.json, plus one change for test APKs (EXPO_PUBLIC_TEST_BUILD=1): Android release builds
 * refuse plain http, which is what the API on the tester's computer speaks.
 */
export default ({ config }: ConfigContext): ExpoConfig => {
  const base = config as ExpoConfig;
  if (process.env.EXPO_PUBLIC_TEST_BUILD !== "1") return base;
  return withAndroidManifest({ ...base, name: "CTS English (test)" }, (mod) => {
    const app = mod.modResults.manifest.application?.[0];
    if (!app) throw new Error("AndroidManifest has no <application>");
    app.$["android:usesCleartextTraffic"] = "true";
    return mod;
  });
};
