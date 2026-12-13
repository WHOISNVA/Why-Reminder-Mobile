import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Button } from "@/components/ui/Button";
import { useThemeMode } from "@/hooks/useThemeMode";
import { PROGRAM_SECTIONS, type ProgramSection } from "@/lib/program";

const TOPICS: Record<ProgramSection, string[]> = {
  whys: ["What you want to accomplish", "Who you're doing it for", "What you want to say to yourself in five years"],
  voice: ["Who you're becoming", "How that person talks to the world"],
  routines: ["Whether you're building or breaking a habit", "When, where and the smallest version", "What to do if you slip"],
  plan: ["Your story so far", "Where your life is going, one area at a time"],
};

const HOW_IT_WORKS = [
  "Four short conversations, one question at a time.",
  "Just talk. Everything is written into your files for you.",
  "Your answers become cards on your Swipe deck. Add photos to them anytime.",
];

type Props = {
  section: ProgramSection;
  started: boolean;
  onStart: () => void;
  onSkip: () => void;
  onWriteMyself: () => void;
};

export function ProgramIntro({ section, started, onStart, onSkip, onWriteMyself }: Props) {
  const { colors } = useThemeMode();
  const stepIndex = PROGRAM_SECTIONS.findIndex((entry) => entry.id === section);
  const current = PROGRAM_SECTIONS[stepIndex];
  const last = stepIndex === PROGRAM_SECTIONS.length - 1;

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: colors.background }]} edges={["top", "left", "right"]}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.progressRow}>
          <View style={styles.progress}>
            {PROGRAM_SECTIONS.map((entry, i) => (
              <View
                key={entry.id}
                style={[styles.progressSeg, { backgroundColor: i <= stepIndex ? colors.primary : colors.border }]}
              />
            ))}
          </View>
          <Text style={[styles.step, { color: colors.mutedForeground }]}>
            Step {stepIndex + 1} of {PROGRAM_SECTIONS.length}
          </Text>
        </View>

        <Text style={[styles.fileName, { color: colors.primary }]}>{current.label}</Text>
        <Text style={[styles.title, { color: colors.foreground }]}>{current.title}</Text>
        <Text style={[styles.description, { color: colors.mutedForeground }]}>{current.description}</Text>

        <View style={[styles.panel, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.panelLabel, { color: colors.mutedForeground }]}>You'll talk about</Text>
          {TOPICS[section].map((topic) => (
            <View key={topic} style={styles.bulletRow}>
              <View style={[styles.bullet, { backgroundColor: colors.primary }]} />
              <Text style={[styles.bulletText, { color: colors.foreground }]}>{topic}</Text>
            </View>
          ))}
        </View>

        {stepIndex === 0 && !started ? (
          <View style={[styles.panel, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[styles.panelLabel, { color: colors.mutedForeground }]}>How this works</Text>
            {HOW_IT_WORKS.map((line, i) => (
              <View key={line} style={styles.bulletRow}>
                <Text style={[styles.number, { color: colors.primary }]}>{i + 1}</Text>
                <Text style={[styles.bulletText, { color: colors.foreground }]}>{line}</Text>
              </View>
            ))}
          </View>
        ) : null}
      </ScrollView>

      <View style={[styles.footer, { borderTopColor: colors.border }]}>
        <Button title={started ? "Pick up the conversation" : "Start talking"} size="lg" onPress={onStart} />
        <View style={styles.secondaryRow}>
          <Pressable hitSlop={8} onPress={onWriteMyself}>
            <Text style={[styles.link, { color: colors.mutedForeground }]}>Write it myself</Text>
          </Pressable>
          <Pressable hitSlop={8} onPress={onSkip}>
            <Text style={[styles.link, { color: colors.mutedForeground }]}>
              {last ? "Go to summary" : "Skip for now"}
            </Text>
          </Pressable>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { padding: 24, paddingBottom: 32, gap: 12 },
  progressRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 20 },
  progress: { flexDirection: "row", gap: 5 },
  progressSeg: { width: 28, height: 4, borderRadius: 2 },
  step: { fontSize: 13, fontWeight: "600" },
  fileName: { fontFamily: "SpaceMono", fontSize: 13, letterSpacing: 1.5 },
  title: { fontFamily: "BebasNeue", fontSize: 46, lineHeight: 48, textTransform: "uppercase" },
  description: { fontSize: 16, lineHeight: 24 },
  panel: { marginTop: 8, borderWidth: StyleSheet.hairlineWidth, borderRadius: 20, padding: 18, gap: 12 },
  panelLabel: { fontSize: 12, fontWeight: "700", letterSpacing: 1, textTransform: "uppercase" },
  bulletRow: { flexDirection: "row", alignItems: "flex-start", gap: 12 },
  bullet: { width: 6, height: 6, borderRadius: 3, marginTop: 9 },
  number: { width: 14, fontWeight: "800", fontSize: 15, lineHeight: 22 },
  bulletText: { flex: 1, fontSize: 15, lineHeight: 22 },
  footer: { paddingHorizontal: 24, paddingTop: 14, paddingBottom: 12, gap: 14, borderTopWidth: StyleSheet.hairlineWidth },
  secondaryRow: { flexDirection: "row", justifyContent: "space-between" },
  link: { fontSize: 15, fontWeight: "500" },
});
