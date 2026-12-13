import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type ScrollViewInstance,
} from "react-native";
import { SymbolView } from "expo-symbols";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useThemeMode } from "@/hooks/useThemeMode";
import { programChat } from "@/lib/api";
import {
  PROGRAM_SECTIONS,
  parseProgram,
  sectionComplete,
  sectionStarted,
  type ProgramData,
  type ProgramSection,
} from "@/lib/program";

type Turn = { role: "user" | "assistant"; content: string };

function threadKey(userId: number | undefined, section: ProgramSection) {
  return `whyreminder-talk:${userId ?? "local"}:${section}`;
}

export async function clearThread(userId: number | undefined, section: ProgramSection) {
  try {
    await AsyncStorage.removeItem(threadKey(userId, section));
  } catch {
    // ignore
  }
}

async function readThread(userId: number | undefined, section: ProgramSection): Promise<Turn[]> {
  try {
    const raw = await AsyncStorage.getItem(threadKey(userId, section));
    const parsed = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (turn) =>
          turn && (turn.role === "user" || turn.role === "assistant") && typeof turn.content === "string",
      )
      .slice(-30);
  } catch {
    return [];
  }
}

type Props = {
  userId?: number;
  section: ProgramSection;
  program: ProgramData;
  onProgram: (next: ProgramData) => void;
  onBack: () => void;
  onContinue: () => void;
};

export function ProgramChat({ userId, section, program, onProgram, onBack, onContinue }: Props) {
  const { colors } = useThemeMode();
  const insets = useSafeAreaInsets();
  const scroller = useRef<ScrollViewInstance>(null);
  const [draft, setDraft] = useState("");
  const [thread, setThread] = useState<Turn[]>([]);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [savedThisVisit, setSavedThisVisit] = useState(false);

  const stepIndex = PROGRAM_SECTIONS.findIndex((entry) => entry.id === section);
  const current = PROGRAM_SECTIONS[stepIndex];
  const nextSection = PROGRAM_SECTIONS[stepIndex + 1];
  const started = sectionStarted(section, program);
  const complete = sectionComplete(section, program);
  const continueLabel = nextSection ? `Continue to ${nextSection.label}` : "See my summary";

  useEffect(() => {
    readThread(userId, section).then(setThread);
    setDraft("");
    setError("");
    setSavedThisVisit(false);
  }, [userId, section]);

  const shown: Turn[] = thread.length ? thread : [{ role: "assistant", content: current.opener }];
  const lastAssistant = [...shown].reverse().find((turn) => turn.role === "assistant")?.content ?? "";
  const assistantSaysDone = /in your words\.|Continue when you're ready\.|written into SKILL\.md\./i.test(lastAssistant)
    && !/[?]/.test(lastAssistant);
  const showContinue = Boolean(savedThisVisit && !pending && (complete || assistantSaysDone));

  const saveThread = async (next: Turn[]) => {
    const kept = next.slice(-30);
    setThread(kept);
    try {
      await AsyncStorage.setItem(threadKey(userId, section), JSON.stringify(kept));
    } catch {
      // keep in memory
    }
  };

  const send = async () => {
    const content = draft.trim();
    if (!content || pending) return;
    const history = [...shown, { role: "user" as const, content }];
    await saveThread(history);
    setDraft("");
    setPending(true);
    setError("");
    try {
      const body = await programChat({ focus: section, messages: history.slice(-12), program });
      if (body.program) {
        onProgram(parseProgram(body.program));
        setSavedThisVisit(true);
      }
      await saveThread([...history, { role: "assistant", content: body.reply || "Got it." }]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "That could not be sent just now.");
    } finally {
      setPending(false);
    }
  };

  const canSend = draft.trim().length > 0 && !pending;

  return (
    <View style={[styles.screen, { backgroundColor: colors.background, paddingTop: insets.top }]}>
      <View style={[styles.header, { borderBottomColor: colors.border }]}>
        <Pressable accessibilityRole="button" accessibilityLabel="Back" hitSlop={10} onPress={onBack} style={styles.headerSide}>
          <SymbolView
            name="chevron.left"
            size={18}
            weight="semibold"
            tintColor={colors.foreground}
            fallback={<Text style={{ color: colors.foreground, fontSize: 24 }}>‹</Text>}
          />
        </Pressable>
        <View style={styles.headerCenter}>
          <Text style={[styles.fileName, { color: colors.primary }]}>{current.label}</Text>
          <View style={styles.progress}>
            {PROGRAM_SECTIONS.map((entry, i) => (
              <View
                key={entry.id}
                style={[
                  styles.progressSeg,
                  { backgroundColor: i <= stepIndex ? colors.primary : colors.border },
                ]}
              />
            ))}
          </View>
        </View>
        <Pressable accessibilityRole="button" hitSlop={10} onPress={onContinue} style={[styles.headerSide, { alignItems: "flex-end" }]}>
          <Text style={{ color: started ? colors.primary : colors.mutedForeground, fontWeight: "600", fontSize: 15 }}>
            {nextSection ? "Next" : "Done"}
          </Text>
        </Pressable>
      </View>

      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView
          ref={scroller}
          style={styles.flex}
          contentContainerStyle={styles.thread}
          keyboardDismissMode="interactive"
          keyboardShouldPersistTaps="handled"
          onContentSizeChange={() => scroller.current?.scrollToEnd({ animated: true })}
        >
          <Text style={[styles.threadTitle, { color: colors.mutedForeground }]}>{current.title}</Text>
          {shown.map((turn, i) => {
            const mine = turn.role === "user";
            return (
              <View
                key={`${turn.role}-${i}`}
                style={[
                  styles.bubble,
                  mine
                    ? { alignSelf: "flex-end", backgroundColor: colors.primary, borderBottomRightRadius: 6 }
                    : { alignSelf: "flex-start", backgroundColor: colors.card, borderColor: colors.border, borderWidth: StyleSheet.hairlineWidth, borderBottomLeftRadius: 6 },
                ]}
              >
                <Text style={{ color: mine ? colors.primaryForeground : colors.foreground, fontSize: 16, lineHeight: 23 }}>
                  {turn.content}
                </Text>
              </View>
            );
          })}
          {pending ? (
            <View style={[styles.bubble, styles.typing, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <ActivityIndicator size="small" color={colors.mutedForeground} />
            </View>
          ) : null}
          {error ? <Text style={{ color: colors.destructive, textAlign: "center" }}>{error}</Text> : null}

          {showContinue ? (
            <View style={[styles.savedCard, { backgroundColor: colors.card, borderColor: colors.primary }]}>
              <Text style={{ color: colors.foreground, fontSize: 14, fontWeight: "600" }}>
                {complete ? `${current.label} is done.` : `${current.label} is ready to leave for now.`}
              </Text>
              <Text style={{ color: colors.mutedForeground, fontSize: 13, marginTop: 4 }}>
                You can keep talking to add more, or move on.
              </Text>
              <Pressable
                accessibilityRole="button"
                onPress={onContinue}
                style={({ pressed }) => [styles.continueBtn, { backgroundColor: colors.primary, opacity: pressed ? 0.8 : 1 }]}
              >
                <Text style={{ color: colors.primaryForeground, fontWeight: "700", fontSize: 15 }}>{continueLabel}</Text>
              </Pressable>
            </View>
          ) : null}
        </ScrollView>

        <View
          style={[
            styles.composer,
            { borderTopColor: colors.border, backgroundColor: colors.background, paddingBottom: Math.max(insets.bottom, 10) },
          ]}
        >
          <View style={[styles.inputWrap, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <TextInput
              value={draft}
              onChangeText={setDraft}
              placeholder="Say it however it comes out…"
              placeholderTextColor={colors.mutedForeground}
              multiline
              style={[styles.input, { color: colors.foreground }]}
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Send"
              disabled={!canSend}
              onPress={() => void send()}
              style={[styles.sendBtn, { backgroundColor: canSend ? colors.primary : colors.border }]}
            >
              <SymbolView
                name="arrow.up"
                size={16}
                weight="bold"
                tintColor={colors.primaryForeground}
                fallback={<Text style={{ color: colors.primaryForeground, fontWeight: "800" }}>↑</Text>}
              />
            </Pressable>
          </View>
          <Text style={[styles.disclaimer, { color: colors.mutedForeground }]}>
            What you type is sent to OpenAI through the server.
          </Text>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  flex: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  headerSide: { width: 56, justifyContent: "center" },
  headerCenter: { flex: 1, alignItems: "center", gap: 6 },
  fileName: { fontFamily: "SpaceMono", fontSize: 12, letterSpacing: 1 },
  progress: { flexDirection: "row", gap: 4 },
  progressSeg: { width: 22, height: 3, borderRadius: 2 },
  thread: { padding: 16, gap: 10, paddingBottom: 24 },
  threadTitle: { textAlign: "center", fontSize: 13, marginBottom: 6 },
  bubble: { maxWidth: "84%", borderRadius: 20, paddingHorizontal: 15, paddingVertical: 10 },
  typing: { alignSelf: "flex-start", borderWidth: StyleSheet.hairlineWidth, paddingHorizontal: 18 },
  savedCard: {
    marginTop: 8,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 18,
    padding: 14,
    gap: 12,
  },
  continueBtn: { height: 46, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  composer: { borderTopWidth: StyleSheet.hairlineWidth, paddingHorizontal: 12, paddingTop: 10, gap: 6 },
  inputWrap: {
    flexDirection: "row",
    alignItems: "flex-end",
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 22,
    paddingLeft: 14,
    paddingRight: 5,
    paddingVertical: 5,
  },
  input: { flex: 1, fontSize: 16, maxHeight: 120, paddingTop: 8, paddingBottom: 8 },
  sendBtn: { width: 34, height: 34, borderRadius: 17, alignItems: "center", justifyContent: "center" },
  disclaimer: { fontSize: 11, textAlign: "center" },
});
