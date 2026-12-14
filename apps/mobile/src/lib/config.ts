/**
 * API origin. On a real phone `localhost` is the phone itself: set EXPO_PUBLIC_API_URL to
 * your computer's LAN address (e.g. http://192.168.1.10:8787) in apps/mobile/.env.
 */
export const API_URL = process.env.EXPO_PUBLIC_API_URL ?? "http://localhost:8787";
