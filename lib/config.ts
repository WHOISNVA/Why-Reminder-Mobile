import Constants from "expo-constants";
import { Platform } from "react-native";

/**
 * Resolve the WhyReminderMD API base URL.
 * Physical devices cannot reach "localhost" on your computer — use the LAN IP.
 */
function resolveApiUrl() {
  const fromEnv = process.env.EXPO_PUBLIC_API_URL?.replace(/\/$/, "");
  const hostUri =
    Constants.expoConfig?.hostUri ||
    Constants.expoGoConfig?.debuggerHost ||
    Constants.linkingUri;

  const expoHost = typeof hostUri === "string" ? hostUri.split(":")[0] : null;
  const isLoopback = (value?: string | null) =>
    !value ||
    value.includes("localhost") ||
    value.includes("127.0.0.1");

  // Prefer a non-loopback env URL.
  if (fromEnv && !isLoopback(fromEnv)) return fromEnv;

  // On a real device / Expo Go, rewrite localhost → Expo packager host IP.
  if (fromEnv && isLoopback(fromEnv) && expoHost && !isLoopback(expoHost)) {
    const portMatch = fromEnv.match(/:(\d+)$/);
    const port = portMatch?.[1] ?? "5001";
    return `http://${expoHost}:${port}`;
  }

  if (expoHost && !isLoopback(expoHost)) {
    return `http://${expoHost}:5001`;
  }

  if (Platform.OS === "android" && fromEnv && isLoopback(fromEnv)) {
    const portMatch = fromEnv.match(/:(\d+)$/);
    const port = portMatch?.[1] ?? "5001";
    return `http://10.0.2.2:${port}`;
  }

  // Store builds have no .env. They talk to the hosted API.
  return fromEnv || "https://whyreminder.click";
}

export const API_URL = resolveApiUrl();
