import { useQueryClient } from "@tanstack/react-query";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, View } from "react-native";
import { ProgramChat } from "@/components/program/ProgramChat";
import { ProgramIntro } from "@/components/program/ProgramIntro";
import { ProgramSummary, type CardSyncState } from "@/components/program/ProgramSummary";
import { useAuth } from "@/hooks/useAuth";
import { useProgram } from "@/hooks/useProgram";
import { useThemeMode } from "@/hooks/useThemeMode";
import { PROGRAM_SECTIONS, isProgramSection, sectionStarted, type ProgramSection } from "@/lib/program";
import { deriveProgramCards, syncProgramCards } from "@/lib/programCards";

type Phase = "intro" | "chat" | "summary";

export default function ProgramFlowScreen() {
  const params = useLocalSearchParams<{ section?: string; phase?: string }>();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { colors } = useThemeMode();
  const { user } = useAuth();
  const { program, updateProgram, ready, reload } = useProgram(user?.id);
  const [cards, setCards] = useState<CardSyncState>({ status: "syncing" });

  useFocusEffect(
    useCallback(() => {
      if (ready) void reload();
    }, [ready, reload]),
  );

  const firstOpen = PROGRAM_SECTIONS.find((entry) => !sectionStarted(entry.id, program));
  const section: ProgramSection = isProgramSection(params.section) ? params.section : firstOpen?.id ?? "whys";
  const phase: Phase =
    params.phase === "intro" || params.phase === "chat" || params.phase === "summary"
      ? params.phase
      : firstOpen
        ? "intro"
        : "summary";

  const go = (next: { section?: ProgramSection; phase: Phase }) => {
    router.setParams({ section: next.section ?? section, phase: next.phase });
  };

  const advance = (from: ProgramSection) => {
    const index = PROGRAM_SECTIONS.findIndex((entry) => entry.id === from);
    const next = PROGRAM_SECTIONS[index + 1];
    go(next ? { section: next.id, phase: "intro" } : { phase: "summary" });
  };

  const syncCards = useCallback(async () => {
    setCards({ status: "syncing" });
    try {
      const result = await syncProgramCards(user?.id, program);
      setCards({ status: "done", ...result, total: deriveProgramCards(program).length });
      if (result.created || result.updated) {
        await queryClient.invalidateQueries({ queryKey: ["/api/reminders"] });
      }
    } catch (err) {
      setCards({ status: "error", message: err instanceof Error ? err.message : "Could not create your cards." });
    }
  }, [program, queryClient, user?.id]);

  useEffect(() => {
    if (ready && phase === "summary") void syncCards();
  }, [phase, ready, syncCards]);

  if (!ready) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.background }}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }

  if (phase === "chat") {
    return (
      <ProgramChat
        userId={user?.id}
        section={section}
        program={program}
        onProgram={updateProgram}
        onBack={() => go({ phase: "intro" })}
        onContinue={() => {
          syncProgramCards(user?.id, program)
            .then((result) => {
              if (result.created || result.updated) {
                return queryClient.invalidateQueries({ queryKey: ["/api/reminders"] });
              }
            })
            .catch(() => undefined);
          advance(section);
        }}
      />
    );
  }

  if (phase === "summary") {
    return (
      <ProgramSummary
        program={program}
        cards={cards}
        onTalk={(id) => go({ section: id, phase: "chat" })}
        onEdit={(id) => router.push(`/program/${id}`)}
        onOpenDeck={() => router.replace("/")}
        onRetryCards={() => void syncCards()}
      />
    );
  }

  return (
    <ProgramIntro
      section={section}
      started={sectionStarted(section, program)}
      onStart={() => go({ phase: "chat" })}
      onSkip={() => advance(section)}
      onWriteMyself={() => router.push(`/program/${section}`)}
    />
  );
}
