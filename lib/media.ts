import { absoluteUrl } from "@/lib/sessionCookie";

export { absoluteUrl };

export function mediaUrl(path: string | null | undefined) {
  if (!path) return null;
  return absoluteUrl(path);
}
