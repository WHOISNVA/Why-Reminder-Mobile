import { useEffect, useState } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View, useWindowDimensions } from "react-native";
import Animated, { Easing, useAnimatedStyle, useSharedValue, withSpring, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { SymbolView, type SFSymbol } from "expo-symbols";
import { Wordmark } from "@/components/Wordmark";
import { useAuth } from "@/hooks/useAuth";
import { useThemeMode } from "@/hooks/useThemeMode";
import { CATEGORIES } from "@/lib/theme";

const STRUGGLE = "#FF6A13";

const CATEGORY_ICONS: Record<string, { icon: SFSymbol; fallback: string }> = {
  all: { icon: "square.stack.fill", fallback: "▤" },
  career: { icon: "briefcase.fill", fallback: "◼" },
  health: { icon: "heart.fill", fallback: "♥" },
  relationships: { icon: "person.2.fill", fallback: "☺" },
  personal: { icon: "leaf.fill", fallback: "✦" },
  financial: { icon: "dollarsign.circle.fill", fallback: "$" },
};

type Props = {
  open: boolean;
  onClose: () => void;
  category: string;
  search: string;
  onCategory: (value: string) => void;
  onSearch: (value: string) => void;
  onCreate: () => void;
  onStruggle: () => void;
  onLogout: () => void;
};

function Icon({ name, fallback, size = 17, color }: { name: SFSymbol; fallback: string; size?: number; color: string }) {
  return (
    <SymbolView
      name={name}
      size={size}
      tintColor={color}
      weight="semibold"
      fallback={<Text style={{ color, fontSize: size, fontWeight: "700" }}>{fallback}</Text>}
    />
  );
}

export function MenuSheet({
  open,
  onClose,
  category,
  search,
  onCategory,
  onSearch,
  onCreate,
  onStruggle,
  onLogout,
}: Props) {
  const { colors, mode, setMode } = useThemeMode();
  const { user } = useAuth();
  const insets = useSafeAreaInsets();
  const { width: screenWidth } = useWindowDimensions();
  const panelWidth = Math.min(screenWidth * 0.86, 360);
  const [mounted, setMounted] = useState(open);
  const progress = useSharedValue(0);

  useEffect(() => {
    if (open) {
      setMounted(true);
      progress.value = withSpring(1, { damping: 22, stiffness: 220, mass: 0.9 });
      return;
    }
    progress.value = withTiming(0, { duration: 200, easing: Easing.in(Easing.cubic) });
    const timer = setTimeout(() => setMounted(false), 210);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const backdropStyle = useAnimatedStyle(() => ({ opacity: progress.value }));
  const panelStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: (progress.value - 1) * (panelWidth + 24) }],
  }));

  const name = user ? [user.firstName, user.lastName].filter(Boolean).join(" ") || user.username : "";
  const initials = name.split(/\s+/).map((part) => part[0]).join("").slice(0, 2).toUpperCase();
  const tint = mode === "dark" ? "rgba(20,184,166,0.14)" : "rgba(20,184,166,0.10)";

  return (
    <Modal visible={mounted} transparent animationType="none" onRequestClose={onClose} statusBarTranslucent>
      <Animated.View style={[StyleSheet.absoluteFill, styles.backdrop, backdropStyle]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Close menu" />
      </Animated.View>

      <Animated.View
        style={[
          styles.panel,
          {
            width: panelWidth,
            backgroundColor: colors.card,
            borderColor: colors.border,
            paddingTop: insets.top + 14,
            paddingBottom: Math.max(insets.bottom, 16),
          },
          panelStyle,
        ]}
      >
        <View style={styles.header}>
          <Wordmark width={168} />
          <Pressable
            onPress={onClose}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel="Close menu"
            style={({ pressed }) => [styles.close, { backgroundColor: colors.muted, opacity: pressed ? 0.6 : 1 }]}
          >
            <Icon name="xmark" fallback="✕" size={13} color={colors.mutedForeground} />
          </Pressable>
        </View>

        {user ? (
          <View style={styles.profile}>
            <View style={[styles.avatar, { backgroundColor: tint }]}>
              <Text style={[styles.avatarText, { color: colors.primary }]}>{initials || "?"}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.profileName, { color: colors.foreground }]} numberOfLines={1}>{name}</Text>
              <Text style={[styles.profileHandle, { color: colors.mutedForeground }]} numberOfLines={1}>@{user.username}</Text>
            </View>
          </View>
        ) : null}

        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={styles.body}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={[styles.search, { backgroundColor: colors.muted, borderColor: colors.border }]}>
            <Icon name="magnifyingglass" fallback="⌕" size={15} color={colors.mutedForeground} />
            <TextInput
              value={search}
              onChangeText={onSearch}
              placeholder="Find a why"
              placeholderTextColor={colors.mutedForeground}
              autoCapitalize="none"
              returnKeyType="search"
              style={[styles.searchInput, { color: colors.foreground }]}
            />
            {search ? (
              <Pressable onPress={() => onSearch("")} hitSlop={8} accessibilityLabel="Clear search">
                <Icon name="xmark.circle.fill" fallback="✕" size={16} color={colors.mutedForeground} />
              </Pressable>
            ) : null}
          </View>

          <Text style={[styles.label, { color: colors.mutedForeground }]}>CATEGORIES</Text>
          <View style={styles.list}>
            {CATEGORIES.map((entry) => {
              const selected = category === entry.id;
              const icon = CATEGORY_ICONS[entry.id] ?? CATEGORY_ICONS.all;
              return (
                <Pressable
                  key={entry.id}
                  onPress={() => {
                    onCategory(entry.id);
                    onClose();
                  }}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  style={({ pressed }) => [
                    styles.row,
                    { backgroundColor: selected ? tint : pressed ? colors.muted : "transparent" },
                  ]}
                >
                  <View style={[styles.rowIcon, { backgroundColor: selected ? colors.primary : colors.muted }]}>
                    <Icon name={icon.icon} fallback={icon.fallback} size={14} color={selected ? colors.primaryForeground : colors.mutedForeground} />
                  </View>
                  <Text style={[styles.rowText, { color: colors.foreground, fontWeight: selected ? "700" : "500" }]}>
                    {entry.label}
                  </Text>
                  {selected ? <Icon name="checkmark" fallback="✓" size={13} color={colors.primary} /> : null}
                </Pressable>
              );
            })}
          </View>

          <Pressable
            onPress={onCreate}
            accessibilityRole="button"
            style={({ pressed }) => [styles.cta, { backgroundColor: colors.primary, opacity: pressed ? 0.85 : 1, transform: [{ scale: pressed ? 0.98 : 1 }] }]}
          >
            <Icon name="plus" fallback="+" size={15} color={colors.primaryForeground} />
            <Text style={[styles.ctaText, { color: colors.primaryForeground }]}>Add a new why</Text>
          </Pressable>

          <Pressable
            onPress={onStruggle}
            accessibilityRole="button"
            style={({ pressed }) => [
              styles.struggle,
              { borderColor: "rgba(255,106,19,0.35)", backgroundColor: pressed ? "rgba(255,106,19,0.16)" : "rgba(255,106,19,0.08)" },
            ]}
          >
            <View style={[styles.rowIcon, { backgroundColor: "rgba(255,106,19,0.18)" }]}>
              <Icon name="lifepreserver.fill" fallback="✚" size={14} color={STRUGGLE} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.rowText, { color: colors.foreground, fontWeight: "700" }]}>I'm struggling</Text>
              <Text style={{ color: colors.mutedForeground, fontSize: 12, marginTop: 1 }}>Get back to your why, right now</Text>
            </View>
            <Icon name="chevron.right" fallback="›" size={12} color={colors.mutedForeground} />
          </Pressable>

          <Text style={[styles.label, { color: colors.mutedForeground }]}>APPEARANCE</Text>
          <View style={[styles.segment, { backgroundColor: colors.muted, borderColor: colors.border }]}>
            {(["light", "dark"] as const).map((option) => {
              const selected = mode === option;
              return (
                <Pressable
                  key={option}
                  onPress={() => setMode(option)}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  style={[styles.segmentItem, selected && { backgroundColor: colors.card, borderColor: colors.border }]}
                >
                  <Icon
                    name={option === "light" ? "sun.max.fill" : "moon.fill"}
                    fallback={option === "light" ? "☀" : "☾"}
                    size={13}
                    color={selected ? colors.foreground : colors.mutedForeground}
                  />
                  <Text style={{ color: selected ? colors.foreground : colors.mutedForeground, fontWeight: "600", fontSize: 13 }}>
                    {option === "light" ? "Light" : "Dark"}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </ScrollView>

        <View style={[styles.footer, { borderTopColor: colors.border }]}>
          <Pressable
            onPress={onLogout}
            accessibilityRole="button"
            hitSlop={6}
            style={({ pressed }) => [styles.logout, { opacity: pressed ? 0.6 : 1 }]}
          >
            <Icon name="rectangle.portrait.and.arrow.right" fallback="⇥" size={14} color={colors.destructive} />
            <Text style={{ color: colors.destructive, fontWeight: "600", fontSize: 14 }}>Log out</Text>
          </Pressable>
          <Text style={[styles.version, { color: colors.mutedForeground }]}>WhyReminder.md</Text>
        </View>
      </Animated.View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { backgroundColor: "rgba(0,0,0,0.55)" },
  panel: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: 0,
    borderTopRightRadius: 28,
    borderBottomRightRadius: 28,
    borderRightWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 18,
    shadowColor: "#000",
    shadowOpacity: 0.35,
    shadowRadius: 24,
    shadowOffset: { width: 8, height: 0 },
    elevation: 24,
  },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  close: { width: 30, height: 30, borderRadius: 15, alignItems: "center", justifyContent: "center" },
  profile: { flexDirection: "row", alignItems: "center", gap: 12, marginTop: 20, marginBottom: 6 },
  avatar: { width: 42, height: 42, borderRadius: 21, alignItems: "center", justifyContent: "center" },
  avatarText: { fontWeight: "800", fontSize: 15, letterSpacing: 0.5 },
  profileName: { fontSize: 16, fontWeight: "700" },
  profileHandle: { fontSize: 13, marginTop: 1 },
  body: { paddingTop: 14, paddingBottom: 12, gap: 10 },
  search: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    height: 44,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 12,
  },
  searchInput: { flex: 1, fontSize: 15, paddingVertical: 0 },
  label: { fontFamily: "SpaceMono", fontSize: 11, letterSpacing: 1.4, marginTop: 10, marginLeft: 4 },
  list: { gap: 2 },
  row: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 8, paddingVertical: 9, borderRadius: 14 },
  rowIcon: { width: 30, height: 30, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  rowText: { flex: 1, fontSize: 15 },
  cta: {
    marginTop: 12,
    height: 50,
    borderRadius: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  ctaText: { fontSize: 16, fontWeight: "700" },
  struggle: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 10,
    borderRadius: 16,
    borderWidth: 1,
  },
  segment: { flexDirection: "row", padding: 3, borderRadius: 14, borderWidth: StyleSheet.hairlineWidth },
  segmentItem: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    height: 36,
    borderRadius: 11,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "transparent",
  },
  footer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 14,
    paddingHorizontal: 4,
  },
  logout: { flexDirection: "row", alignItems: "center", gap: 8 },
  version: { fontFamily: "SpaceMono", fontSize: 11 },
});
