import { useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useThemeMode } from "@/hooks/useThemeMode";
import { PROGRAM_SECTIONS, sectionStarted, toMarkdown, type ProgramData, type ProgramSection } from "@/lib/program";

export type CardSyncState =
  | { status: "syncing" }
  | { status: "done"; created: number; updated: number; total: number }
  | { status: "error"; message: string };

type Props = {
  program: ProgramData;
  cards: CardSyncState;
  onTalk: (section: ProgramSection) => void;
  onEdit: (section: ProgramSection) => void;
  onOpenDeck: () => void;
  onRetryCards: () => void;
};

function cardsMessage(cards: CardSyncState) {
  if (cards.status === "syncing") return "Turning your answers into cards…";
  if (cards.status === "error") return cards.message;
  if (cards.created > 0) {
    return `${cards.created} new ${cards.created === 1 ? "card" : "cards"} added to your Swipe deck. Tap the pencil on a card to add a photo.`;
  }
  if (cards.updated > 0) return "Your Swipe cards were updated with your latest answers.";
  if (cards.total > 0) return "Your Swipe cards are up to date. Tap the pencil on a card to add a photo.";
  return "Once you've talked through a file, your answers show up here as Swipe cards.";
}

export function ProgramSummary({ program, cards, onTalk, onEdit, onOpenDeck, onRetryCards }: Props) {
  const { colors } = useThemeMode();
  const [open, setOpen] = useState<ProgramSection | null>(null);
  const doneCount = PROGRAM_SECTIONS.filter((entry) => sectionStarted(entry.id, program)).length;

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: colors.background }]} edges={["top", "left", "right"]}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={[styles.eyebrow, { color: colors.primary }]}>
          {doneCount} of {PROGRAM_SECTIONS.length} files written
        </Text>
        <Text style={[styles.title, { color: colors.foreground }]}>Your Program</Text>
        <Text style={[styles.lede, { color: colors.mutedForeground }]}>
          Everything you said is saved into four files. Your reminders read these back to you.
        </Text>

        <View style={[styles.deckCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={styles.deckRow}>
            {cards.status === "syncing" ? <ActivityIndicator color={colors.primary} /> : null}
            <Text style={[styles.deckText, { color: cards.status === "error" ? colors.destructive : colors.foreground }]}>
              {cardsMessage(cards)}
            </Text>
          </View>
          {cards.status === "error" ? (
            <Pressable onPress={onRetryCards} style={[styles.deckBtn, { borderColor: colors.border }]}>
              <Text style={{ color: colors.foreground, fontWeight: "600" }}>Try again</Text>
            </Pressable>
          ) : cards.status === "done" && cards.total > 0 ? (
            <Pressable
              onPress={onOpenDeck}
              style={({ pressed }) => [styles.deckBtn, { backgroundColor: colors.primary, borderColor: colors.primary, opacity: pressed ? 0.8 : 1 }]}
            >
              <Text style={{ color: colors.primaryForeground, fontWeight: "700" }}>Open my Swipe deck</Text>
            </Pressable>
          ) : null}
        </View>

        {PROGRAM_SECTIONS.map((entry) => {
          const written = sectionStarted(entry.id, program);
          const expanded = open === entry.id;
          return (
            <View key={entry.id} style={[styles.file, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <Pressable onPress={() => setOpen(expanded ? null : entry.id)} style={styles.fileHead}>
                <View style={{ flex: 1, gap: 4 }}>
                  <Text style={[styles.fileName, { color: colors.primary }]}>{entry.label}</Text>
                  <Text style={[styles.fileTitle, { color: colors.foreground }]}>{entry.title}</Text>
                </View>
                <View
                  style={[
                    styles.status,
                    { backgroundColor: written ? colors.primary : "transparent", borderColor: written ? colors.primary : colors.border },
                  ]}
                >
                  <Text style={{ color: written ? colors.primaryForeground : colors.mutedForeground, fontSize: 12, fontWeight: "700" }}>
                    {written ? "Written" : "Not yet"}
                  </Text>
                </View>
              </Pressable>

              {expanded ? (
                <View style={[styles.markdown, { backgroundColor: colors.background, borderColor: colors.border }]}>
                  <Text style={{ color: colors.foreground, fontFamily: "SpaceMono", fontSize: 12, lineHeight: 19 }}>
                    {toMarkdown(entry.id, program)}
                  </Text>
                </View>
              ) : null}

              <View style={[styles.fileActions, { borderTopColor: colors.border }]}>
                <Pressable style={styles.fileAction} onPress={() => setOpen(expanded ? null : entry.id)}>
                  <Text style={{ color: colors.mutedForeground, fontWeight: "600" }}>{expanded ? "Hide file" : "View file"}</Text>
                </Pressable>
                <View style={[styles.divider, { backgroundColor: colors.border }]} />
                <Pressable style={styles.fileAction} onPress={() => onEdit(entry.id)}>
                  <Text style={{ color: colors.mutedForeground, fontWeight: "600" }}>Edit</Text>
                </Pressable>
                <View style={[styles.divider, { backgroundColor: colors.border }]} />
                <Pressable style={styles.fileAction} onPress={() => onTalk(entry.id)}>
                  <Text style={{ color: colors.primary, fontWeight: "700" }}>{written ? "Talk again" : "Start"}</Text>
                </Pressable>
              </View>
            </View>
          );
        })}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { padding: 20, paddingBottom: 32, gap: 12 },
  eyebrow: { fontFamily: "SpaceMono", fontSize: 12, letterSpacing: 1.5, textTransform: "uppercase" },
  title: { fontFamily: "BebasNeue", fontSize: 48, lineHeight: 50, textTransform: "uppercase" },
  lede: { fontSize: 15, lineHeight: 22, marginBottom: 4 },
  deckCard: { borderWidth: StyleSheet.hairlineWidth, borderRadius: 20, padding: 16, gap: 12 },
  deckRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  deckText: { flex: 1, fontSize: 15, lineHeight: 21 },
  deckBtn: { height: 44, borderRadius: 12, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  file: { borderWidth: StyleSheet.hairlineWidth, borderRadius: 20, overflow: "hidden" },
  fileHead: { flexDirection: "row", alignItems: "center", gap: 12, padding: 16 },
  fileName: { fontFamily: "SpaceMono", fontSize: 12, letterSpacing: 1 },
  fileTitle: { fontSize: 17, fontWeight: "600" },
  status: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  markdown: { marginHorizontal: 16, marginBottom: 14, borderWidth: StyleSheet.hairlineWidth, borderRadius: 12, padding: 12 },
  fileActions: { flexDirection: "row", borderTopWidth: StyleSheet.hairlineWidth },
  fileAction: { flex: 1, alignItems: "center", paddingVertical: 12 },
  divider: { width: StyleSheet.hairlineWidth },
});
