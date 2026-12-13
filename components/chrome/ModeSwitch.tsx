import { Pressable, StyleSheet, Text, View } from "react-native";
import { useGlobalSearchParams, usePathname, useRouter } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useThemeMode } from "@/hooks/useThemeMode";

const TABS = [
  { id: "swipe", label: "Swipe", icon: "rectangle.stack.fill", fallback: "▤", href: "/" },
  { id: "program", label: "Program", icon: "list.bullet.rectangle.fill", fallback: "☰", href: "/program" },
] as const;

export function ModeSwitch() {
  const pathname = usePathname();
  const { phase } = useGlobalSearchParams<{ phase?: string }>();
  const router = useRouter();
  const { colors } = useThemeMode();
  const insets = useSafeAreaInsets();
  if (pathname?.includes("struggling") || phase === "chat") return null;

  const active = pathname?.includes("/program") ? "program" : "swipe";

  return (
    <View
      style={[
        styles.bar,
        {
          backgroundColor: colors.card,
          borderTopColor: colors.border,
          paddingBottom: Math.max(insets.bottom, 10),
        },
      ]}
    >
      {TABS.map((tab) => {
        const selected = tab.id === active;
        const tint = selected ? colors.primary : colors.mutedForeground;
        return (
          <Pressable
            key={tab.id}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            accessibilityLabel={tab.label}
            onPress={() => {
              if (pathname !== tab.href) router.replace(tab.href);
            }}
            style={({ pressed }) => [styles.tab, { opacity: pressed ? 0.6 : 1 }]}
          >
            <SymbolView
              name={tab.icon}
              size={22}
              tintColor={tint}
              fallback={<Text style={{ color: tint, fontSize: 18 }}>{tab.fallback}</Text>}
            />
            <Text style={[styles.label, { color: tint, fontWeight: selected ? "700" : "500" }]}>{tab.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: "row",
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 8,
  },
  tab: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 3,
    paddingVertical: 2,
  },
  label: {
    fontSize: 11,
    letterSpacing: 0.2,
  },
});
