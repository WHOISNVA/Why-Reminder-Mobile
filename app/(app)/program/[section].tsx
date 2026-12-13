import { useLocalSearchParams, useRouter } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { clearThread } from "@/components/program/ProgramChat";
import { PlanEditor, SkillEditor, SoulEditor, WhysEditor } from "@/components/program/ProgramEditors";
import { useAuth } from "@/hooks/useAuth";
import { useProgram } from "@/hooks/useProgram";
import { useThemeMode } from "@/hooks/useThemeMode";
import {
  PROGRAM_SECTIONS,
  clearSection,
  isProgramSection,
  sectionStarted,
  toMarkdown,
  type ProgramSection,
} from "@/lib/program";

type ViewMode = "edit" | "file";

export default function ProgramEditScreen() {
  const { section: raw } = useLocalSearchParams<{ section: string }>();
  const router = useRouter();
  const { colors } = useThemeMode();
  const { user } = useAuth();
  const section: ProgramSection = isProgramSection(raw) ? raw : "whys";
  const { program, updateProgram } = useProgram(user?.id);
  const [view, setView] = useState<ViewMode>("edit");
  const [confirmClear, setConfirmClear] = useState(false);
  const current = PROGRAM_SECTIONS.find((entry) => entry.id === section) ?? PROGRAM_SECTIONS[0];
  const started = sectionStarted(section, program);

  useEffect(() => {
    setConfirmClear(false);
    setView("edit");
  }, [section]);

  const back = () => (router.canGoBack() ? router.back() : router.replace("/program"));

  const clearFile = () => {
    updateProgram(clearSection(section, program));
    void clearThread(user?.id, section);
    setConfirmClear(false);
    setView("edit");
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={["top", "left", "right"]}>
      <View style={[styles.header, { borderBottomColor: colors.border }]}>
        <Pressable accessibilityRole="button" accessibilityLabel="Back" hitSlop={10} onPress={back} style={styles.headerSide}>
          <SymbolView
            name="chevron.left"
            size={18}
            weight="semibold"
            tintColor={colors.foreground}
            fallback={<Text style={{ color: colors.foreground, fontSize: 24 }}>‹</Text>}
          />
        </Pressable>
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>{current.label}</Text>
        <Pressable accessibilityRole="button" hitSlop={10} onPress={back} style={[styles.headerSide, { alignItems: "flex-end" }]}>
          <Text style={{ color: colors.primary, fontWeight: "700", fontSize: 15 }}>Done</Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>
        <Text style={[styles.title, { color: colors.foreground }]}>{current.title}</Text>
        <Text style={{ color: colors.mutedForeground, lineHeight: 22 }}>{current.description}</Text>

        <View style={styles.toolbar}>
          <View style={[styles.toggle, { borderColor: colors.border, backgroundColor: colors.card }]}>
            {(["edit", "file"] as const).map((mode) => (
              <Pressable
                key={mode}
                onPress={() => setView(mode)}
                style={[styles.togglePill, view === mode && { backgroundColor: colors.primary }]}
              >
                <Text style={{ color: view === mode ? colors.primaryForeground : colors.mutedForeground, fontWeight: "600" }}>
                  {mode === "edit" ? "Your words" : "File"}
                </Text>
              </Pressable>
            ))}
          </View>
          {started ? (
            confirmClear ? (
              <View style={{ flexDirection: "row", gap: 16 }}>
                <Pressable onPress={clearFile}>
                  <Text style={{ color: colors.destructive, fontWeight: "600" }}>Clear file</Text>
                </Pressable>
                <Pressable onPress={() => setConfirmClear(false)}>
                  <Text style={{ color: colors.mutedForeground }}>Keep</Text>
                </Pressable>
              </View>
            ) : (
              <Pressable onPress={() => setConfirmClear(true)}>
                <Text style={{ color: colors.mutedForeground }}>Clear</Text>
              </Pressable>
            )
          ) : null}
        </View>

        <View style={[styles.doc, { borderColor: colors.border, backgroundColor: colors.card }]}>
          {view === "file" ? (
            <Text style={{ color: colors.foreground, fontFamily: "SpaceMono", fontSize: 13, lineHeight: 20 }}>
              {toMarkdown(section, program)}
            </Text>
          ) : (
            <>
              {section === "whys" && <WhysEditor program={program} updateProgram={updateProgram} />}
              {section === "voice" && <SoulEditor program={program} updateProgram={updateProgram} />}
              {section === "routines" && <SkillEditor program={program} updateProgram={updateProgram} />}
              {section === "plan" && <PlanEditor program={program} updateProgram={updateProgram} />}
            </>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  headerSide: { width: 56, justifyContent: "center" },
  headerTitle: { flex: 1, textAlign: "center", fontFamily: "SpaceMono", fontSize: 13, letterSpacing: 1 },
  content: { padding: 20, paddingBottom: 40, gap: 8 },
  title: { fontFamily: "BebasNeue", fontSize: 40, lineHeight: 42, textTransform: "uppercase" },
  toolbar: { marginTop: 12, marginBottom: 4, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  toggle: { flexDirection: "row", borderWidth: 1, borderRadius: 999, padding: 4 },
  togglePill: { borderRadius: 999, paddingHorizontal: 16, paddingVertical: 8 },
  doc: { borderWidth: 1, borderRadius: 24, padding: 16 },
});
