import AsyncStorage from "@react-native-async-storage/async-storage";
import { API_URL } from "@/lib/config";

const COOKIE_KEY = "whyreminder-connect-sid";

let memoryCookie: string | null = null;

export function absoluteUrl(path: string) {
  if (!path) return API_URL;
  if (/^https?:\/\//i.test(path)) return path;
  if (path.startsWith("/")) return `${API_URL}${path}`;
  return `${API_URL}/${path}`;
}

export async function loadSessionCookie() {
  if (memoryCookie) return memoryCookie;
  try {
    memoryCookie = await AsyncStorage.getItem(COOKIE_KEY);
  } catch {
    memoryCookie = null;
  }
  return memoryCookie;
}

export async function saveSessionCookie(value: string | null) {
  memoryCookie = value;
  try {
    if (value) await AsyncStorage.setItem(COOKIE_KEY, value);
    else await AsyncStorage.removeItem(COOKIE_KEY);
  } catch {
    // In-memory cookie still works for this session.
  }
}

export function extractSessionCookie(header: string | null): string | null {
  if (!header) return null;
  const match = header.match(/connect\.sid=[^;]+/);
  return match ? match[0] : null;
}

/** Headers that survive RN/Expo fetch (Cookie is a forbidden header name). */
export function sessionAuthHeaders(cookie: string | null | undefined): Record<string, string> {
  if (!cookie) return {};
  return {
    "X-Session-Cookie": cookie,
    Authorization: `Bearer ${cookie}`,
  };
}
