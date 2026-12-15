import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { SymbolView } from "expo-symbols";
import { SafeAreaView } from "react-native-safe-area-context";
import { MenuSheet } from "@/components/chrome/MenuSheet";
import { Wordmark } from "@/components/Wordmark";
import { CreateReminderSheet } from "@/components/swipe/CreateReminderSheet";
import { SwipeDeck } from "@/components/swipe/SwipeDeck";
import { useAuth } from "@/hooks/useAuth";
import { useProgram } from "@/hooks/useProgram";
import { useReminders } from "@/hooks/useReminders";
import { useThemeMode } from "@/hooks/useThemeMode";
import { syncProgramCards } from "@/lib/programCards";
import type { Reminder } from "@/shared/types";

export default function SwipeScreen() {
  const { colors } = useThemeMode();
  const { user, logout } = useAuth();
  const { program, ready } = useProgram(user?.id);
  const queryClient = useQueryClient();
  const router = useRouter();
  const [category, setCategory] = useState("all");
  const [search, setSearch] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editing, setEditing] = useState<Reminder | null>(null);
  const { data: reminders = [], isLoading } = useReminders({ category, search });
  const editingReminder = editing
    ? reminders.find((item) => item.id === editing.id) ?? editing
    : null;

  useEffect(() => {
    if (!ready) return;
    let cancelled = false;
    syncProgramCards(user?.id, program)
      .then((result) => {
        if (!cancelled && (result.created || result.updated)) {
          return queryClient.invalidateQueries({ queryKey: ["/api/reminders"] });
        }
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [program, queryClient, ready, user?.id]);

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: colors.background }]} edges={["top", "left", "right"]}>
      <View style={styles.top}>
        <Pressable
          onPress={() => setMenuOpen(true)}
          accessibilityRole="button"
          accessibilityLabel="Open menu"
          style={({ pressed }) => [styles.menuBtn, { borderColor: colors.border, backgroundColor: colors.card, opacity: pressed ? 0.7 : 1 }]}
        >
          <SymbolView
            name="line.3.horizontal"
            size={17}
            weight="semibold"
            tintColor={colors.foreground}
            fallback={<Text style={{ color: colors.foreground, fontWeight: "700" }}>☰</Text>}
          />
          {category !== "all" || search.trim() ? <View style={[styles.filterDot, { backgroundColor: colors.primary, borderColor: colors.card }]} /> : null}
        </Pressable>
        <View style={styles.brandWrap}>
          <Wordmark width={220} />
        </View>
        <Pressable
          onPress={() => {
            setEditing(null);
            setSheetOpen(true);
          }}
          accessibilityRole="button"
          accessibilityLabel="Add a new why"
          style={({ pressed }) => [styles.menuBtn, { borderColor: colors.primary, backgroundColor: colors.primary, opacity: pressed ? 0.8 : 1 }]}
        >
          <SymbolView
            name="plus"
            size={17}
            weight="bold"
            tintColor={colors.primaryForeground}
            fallback={<Text style={{ color: colors.primaryForeground, fontWeight: "700" }}>+</Text>}
          />
        </Pressable>
      </View>

      {isLoading ? (
        <View style={styles.center}>
          <Text style={{ color: colors.mutedForeground }}>Loading your reminders…</Text>
        </View>
      ) : reminders.length === 0 && (category !== "all" || search.trim()) ? (
        <View style={styles.center}>
          <Text style={[styles.emptyTitle, { color: colors.foreground }]}>No matches</Text>
          <Text style={{ color: colors.mutedForeground, textAlign: "center" }}>
            Try another category or clear your search.
          </Text>
        </View>
      ) : (
        <SwipeDeck
          reminders={reminders}
          onEdit={(reminder) => {
            setEditing(reminder);
            setSheetOpen(true);
          }}
        />
      )}

      <MenuSheet
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        category={category}
        search={search}
        onCategory={setCategory}
        onSearch={setSearch}
        onCreate={() => {
          setMenuOpen(false);
          setEditing(null);
          setSheetOpen(true);
        }}
        onStruggle={() => {
          setMenuOpen(false);
          router.push("/struggling");
        }}
        onLogout={() => {
          setMenuOpen(false);
          void logout.mutateAsync();
        }}
      />

      <CreateReminderSheet
        open={sheetOpen}
        reminder={editingReminder}
        onClose={() => {
          setSheetOpen(false);
          setEditing(null);
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  top: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 4,
  },
  menuBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  filterDot: {
    position: "absolute",
    top: 7,
    right: 7,
    width: 10,
    height: 10,
    borderRadius: 5,
    borderWidth: 2,
  },
  brandWrap: { flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 4 },
  center: { flex: 1, alignItems: "center", justifyContent: "center", padding: 32, gap: 8 },
  emptyTitle: { fontSize: 22, fontWeight: "700" },
});
