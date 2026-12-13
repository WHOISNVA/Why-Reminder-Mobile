export const palette = {
  light: {
    background: "#FEFDF8",
    foreground: "#171717",
    card: "#FFFFFF",
    cardForeground: "#171717",
    muted: "#F4F4F5",
    mutedForeground: "#71717A",
    border: "#E4E4E7",
    primary: "#14B8A6",
    primaryForeground: "#FFFFFF",
    destructive: "#EF4444",
    accent: "#F4F4F5",
  },
  dark: {
    background: "#0A0A0A",
    foreground: "#FAFAFA",
    card: "#141414",
    cardForeground: "#FAFAFA",
    muted: "#1C1C1C",
    mutedForeground: "#A1A1AA",
    border: "#27272A",
    primary: "#14B8A6",
    primaryForeground: "#FFFFFF",
    destructive: "#F87171",
    accent: "#1C1C1C",
  },
} as const;

export type ThemeColors = {
  background: string;
  foreground: string;
  card: string;
  cardForeground: string;
  muted: string;
  mutedForeground: string;
  border: string;
  primary: string;
  primaryForeground: string;
  destructive: string;
  accent: string;
};
export type ThemeMode = "light" | "dark";

export const EMOTIONS: Record<string, { emoji: string; label: string; color: string; bg: string }> = {
  motivated: { emoji: "🔥", label: "Motivated", color: "#D9775F", bg: "rgba(217,119,95,0.16)" },
  excited: { emoji: "⚡", label: "Excited", color: "#D6A24E", bg: "rgba(214,162,78,0.16)" },
  determined: { emoji: "💪", label: "Determined", color: "#6F8FBF", bg: "rgba(111,143,191,0.16)" },
  inspired: { emoji: "✨", label: "Inspired", color: "#A68BC4", bg: "rgba(166,139,196,0.16)" },
  focused: { emoji: "🎯", label: "Focused", color: "#4FA39A", bg: "rgba(79,163,154,0.16)" },
  hopeful: { emoji: "🌟", label: "Hopeful", color: "#C9A857", bg: "rgba(201,168,87,0.16)" },
  confident: { emoji: "🚀", label: "Confident", color: "#C27E96", bg: "rgba(194,126,150,0.16)" },
  peaceful: { emoji: "🕊️", label: "Peaceful", color: "#7FA88A", bg: "rgba(127,168,138,0.16)" },
  grateful: { emoji: "🙏", label: "Grateful", color: "#CC8A5C", bg: "rgba(204,138,92,0.16)" },
  energized: { emoji: "⚡", label: "Energized", color: "#8B8FCC", bg: "rgba(139,143,204,0.16)" },
};

export const CATEGORIES = [
  { id: "all", label: "All Whys" },
  { id: "career", label: "Career Goals" },
  { id: "health", label: "Health & Fitness" },
  { id: "relationships", label: "Relationships" },
  { id: "personal", label: "Personal Growth" },
  { id: "financial", label: "Financial" },
] as const;

/** Curated card background swatches (id is what we persist). */
export const CARD_BACKGROUNDS = [
  { id: "default", label: "Default", color: null },
  { id: "charcoal", label: "Charcoal", color: "#171717" },
  { id: "burgundy", label: "Burgundy", color: "#2A1518" },
  { id: "espresso", label: "Espresso", color: "#241810" },
  { id: "navy", label: "Navy", color: "#121A2A" },
  { id: "forest", label: "Forest", color: "#132018" },
  { id: "plum", label: "Plum", color: "#1E1528" },
  { id: "slate", label: "Slate", color: "#1A1F24" },
  { id: "teal", label: "Teal", color: "#102422" },
] as const;

export type CardBackgroundId = (typeof CARD_BACKGROUNDS)[number]["id"];

export function resolveCardBackground(
  id: string | null | undefined,
  fallback: string,
): string {
  const match = CARD_BACKGROUNDS.find((entry) => entry.id === id);
  return match?.color ?? fallback;
}

/** Relative luminance 0–1 for hex colors like #RGB / #RRGGBB. */
export function colorLuminance(hex: string): number {
  const raw = hex.replace("#", "").trim();
  const full =
    raw.length === 3
      ? raw
          .split("")
          .map((char) => char + char)
          .join("")
      : raw;
  if (full.length !== 6) return 0.5;
  const r = Number.parseInt(full.slice(0, 2), 16) / 255;
  const g = Number.parseInt(full.slice(2, 4), 16) / 255;
  const b = Number.parseInt(full.slice(4, 6), 16) / 255;
  const toLinear = (channel: number) =>
    channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

export function isDarkColor(hex: string): boolean {
  return colorLuminance(hex) < 0.45;
}

/** Text/chip colors that stay readable on a card background in either app theme. */
export function cardContentColors(backgroundHex: string, theme: ThemeColors) {
  if (!isDarkColor(backgroundHex)) {
    return {
      foreground: theme.foreground,
      mutedForeground: theme.mutedForeground,
      chipFill: theme.muted,
      chipBorder: theme.border,
      mediaFill: theme.muted,
      border: theme.border,
    };
  }
  return {
    foreground: "#FAFAFA",
    mutedForeground: "rgba(250,250,250,0.72)",
    chipFill: "rgba(255,255,255,0.12)",
    chipBorder: "rgba(255,255,255,0.18)",
    mediaFill: "rgba(255,255,255,0.08)",
    border: "rgba(255,255,255,0.12)",
  };
}
