import { Pressable, StyleSheet, Text, View } from "react-native";
import { Button } from "@/components/ui/Button";
import { TextField } from "@/components/ui/TextField";
import { useThemeMode } from "@/hooks/useThemeMode";
import {
  BREAK_QUESTIONS,
  BUILD_QUESTIONS,
  HABIT_KINDS,
  VOICE_PRESETS,
  createEntryId,
  emptyRoutine,
  type HabitField,
  type HabitKind,
  type ProgramData,
  type Routine,
  type VoicePreset,
} from "@/lib/program";

type Editor = { program: ProgramData; updateProgram: (next: ProgramData) => void };

const WHY_QUESTIONS: Record<string, { question: string; help: string }> = {
  toward: {
    question: "What do you want to accomplish, and why does it matter to you now?",
    help: "Say it plainly. Big or small, it counts.",
  },
  reason: {
    question: "Who are you doing this for, and what do you want them to see in you?",
    help: "Family, friends, someone you haven't met yet, or yourself.",
  },
  values: {
    question: "Five years from now, what do you want to be able to tell yourself you did?",
    help: "Say it the way you'd want to hear it then.",
  },
};

const FACET_QUESTIONS: Record<string, { question: string; help: string }> = {
  creative: {
    question: "What do you want to have created, and what would make you proud of it?",
    help: "What you want to make, play, write, or build.",
  },
  financial: {
    question: "Where do you want to be with money, and what would that free you to do?",
    help: "Where your money is now, where you want it to be, and why.",
  },
  family: {
    question: "Who do you want to be to the people closest to you?",
    help: "Partner, kids, parents, friends, or people you haven't met yet.",
  },
  health: {
    question: "How do you want to feel in your body and mind, and what would that let you do?",
    help: "Body, sleep, and mind.",
  },
  work: {
    question: "What do you want your work to mean, and who should it help?",
    help: "What you do now, and what you want it to become.",
  },
  growth: {
    question: "Where do you want to grow as a person?",
    help: "Faith, learning, peace of mind, or something else.",
  },
};

function Question({
  question,
  help,
  tag,
  children,
}: {
  question: string;
  help?: string;
  tag?: string;
  children: React.ReactNode;
}) {
  const { colors } = useThemeMode();
  return (
    <View style={{ gap: 8 }}>
      {tag ? (
        <Text style={{ color: colors.mutedForeground, fontSize: 11, letterSpacing: 1.5, textTransform: "uppercase" }}>
          {tag}
        </Text>
      ) : null}
      <Text style={{ color: colors.foreground, fontSize: 16, fontWeight: "600" }}>{question}</Text>
      {help ? <Text style={{ color: colors.mutedForeground, fontSize: 13 }}>{help}</Text> : null}
      {children}
    </View>
  );
}

export function WhysEditor({ program, updateProgram }: Editor) {
  const { colors } = useThemeMode();
  return (
    <View style={{ gap: 24 }}>
      {program.whys.map((entry) => {
        const copy = WHY_QUESTIONS[entry.id];
        return (
          <Question
            key={entry.id}
            tag={copy ? entry.prompt : undefined}
            question={copy?.question ?? entry.prompt}
            help={copy?.help}
          >
            <TextField
              value={entry.text}
              multiline
              onChangeText={(text) =>
                updateProgram({
                  ...program,
                  whys: program.whys.map((item) => (item.id === entry.id ? { ...item, text } : item)),
                })
              }
            />
            {!copy ? (
              <Pressable
                onPress={() =>
                  updateProgram({
                    ...program,
                    whys: program.whys.filter((item) => item.id !== entry.id),
                  })
                }
              >
                <Text style={{ color: colors.destructive }}>Remove</Text>
              </Pressable>
            ) : null}
          </Question>
        );
      })}
      <Button
        title="Add something else"
        variant="ghost"
        onPress={() =>
          updateProgram({
            ...program,
            whys: [...program.whys, { id: createEntryId(), prompt: "Something else that matters", text: "" }],
          })
        }
      />
    </View>
  );
}

export function SoulEditor({ program, updateProgram }: Editor) {
  const { colors } = useThemeMode();
  const setVoice = (patch: Partial<ProgramData["voice"]>) => {
    updateProgram({ ...program, voice: { ...program.voice, ...patch } });
  };

  return (
    <View style={{ gap: 24 }}>
      <Question tag="Identity" question="Who are you becoming?" help="Picture yourself already living the life you want. Finish the sentence: I'm someone who…">
        <TextField
          value={program.voice.identity}
          multiline
          onChangeText={(identity) => setVoice({ identity })}
        />
      </Question>
      <Question tag="Voice" question="When you're at your best, how do people experience you?" help="Pick the one that sounds most like you.">
        <View style={{ gap: 8 }}>
          {VOICE_PRESETS.map((preset) => {
            const selected = program.voice.preset === preset.id;
            return (
              <Pressable
                key={preset.id}
                onPress={() => setVoice({ preset: preset.id as VoicePreset })}
                style={[
                  styles.choice,
                  {
                    borderColor: selected ? colors.primary : colors.border,
                    backgroundColor: selected ? "rgba(20,184,166,0.12)" : colors.background,
                  },
                ]}
              >
                <Text style={{ color: colors.foreground, fontWeight: "600" }}>{preset.label}</Text>
                <Text style={{ color: colors.mutedForeground, marginTop: 4 }}>{preset.detail}</Text>
              </Pressable>
            );
          })}
        </View>
      </Question>
      <Question question="How do you want to talk to people, even on a hard day?" help="Words you use, how you treat people, what you'd never say.">
        <TextField value={program.voice.note} multiline onChangeText={(note) => setVoice({ note })} />
      </Question>
    </View>
  );
}

export function SkillEditor({ program, updateProgram }: Editor) {
  const { colors } = useThemeMode();
  const setRoutines = (routines: Routine[]) => updateProgram({ ...program, routines });
  const planAreas = program.plan.facets.filter((facet) => facet.text.trim()).map((facet) => facet.area);

  const addRoutine = (kind: HabitKind) => setRoutines([...program.routines, emptyRoutine(kind)]);
  const update = (id: string, patch: Partial<Routine>) => {
    setRoutines(program.routines.map((routine) => (routine.id === id ? { ...routine, ...patch } : routine)));
  };

  const field = (routine: Routine, key: HabitField, question: string) => (
    <Question key={key} question={question}>
      <TextField
        value={routine[key]}
        multiline
        multilineMin={56}
        onChangeText={(value) => update(routine.id, { [key]: value })}
      />
    </Question>
  );

  return (
    <View style={{ gap: 16 }}>
      {program.routines.length === 0 ? (
        <Question question="Are you building this habit or breaking it?">
          <View style={{ gap: 8 }}>
            {HABIT_KINDS.map((kind) => (
              <Pressable
                key={kind.id}
                onPress={() => addRoutine(kind.id)}
                style={[styles.choice, { borderColor: colors.border, backgroundColor: colors.background }]}
              >
                <Text style={{ color: colors.foreground, fontWeight: "600" }}>{kind.label}</Text>
                <Text style={{ color: colors.mutedForeground, marginTop: 4 }}>{kind.detail}</Text>
              </Pressable>
            ))}
          </View>
        </Question>
      ) : null}

      {program.routines.map((routine) => {
        const building = routine.kind === "build";
        return (
          <View
            key={routine.id}
            style={[styles.habit, { borderColor: colors.border, backgroundColor: colors.background }]}
          >
            <View style={styles.habitHead}>
              <Text style={{ color: building ? colors.primary : "#F97316", fontWeight: "700" }}>
                {building ? "Building" : "Breaking"}
              </Text>
              <Pressable onPress={() => setRoutines(program.routines.filter((item) => item.id !== routine.id))}>
                <Text style={{ color: colors.destructive }}>Remove</Text>
              </Pressable>
            </View>

            {building ? (
              <>
                <Question question="What is the habit, and which Plan goal does it serve?">
                  <TextField
                    label="The habit"
                    value={routine.name}
                    onChangeText={(name) => update(routine.id, { name })}
                  />
                  <TextField
                    label="The Plan goal it serves"
                    value={routine.goal}
                    onChangeText={(goal) => update(routine.id, { goal })}
                  />
                  {planAreas.length > 0 ? (
                    <View style={styles.row}>
                      {planAreas.map((area) => (
                        <Pressable
                          key={area}
                          onPress={() => update(routine.id, { goal: area })}
                          style={[
                            styles.miniChip,
                            {
                              borderColor: colors.border,
                              backgroundColor: routine.goal === area ? "rgba(20,184,166,0.15)" : "transparent",
                            },
                          ]}
                        >
                          <Text style={{ color: colors.foreground, fontSize: 12 }}>{area}</Text>
                        </Pressable>
                      ))}
                    </View>
                  ) : null}
                </Question>
                {BUILD_QUESTIONS.map((entry) => field(routine, entry.field, entry.question))}
              </>
            ) : (
              <>
                <Question question="What habit are you breaking?">
                  <TextField value={routine.name} onChangeText={(name) => update(routine.id, { name })} />
                </Question>
                {BREAK_QUESTIONS.slice(0, 2).map((entry) => field(routine, entry.field, entry.question))}
                <Question question={'Finish: "If I feel ___, I will ___."'}>
                  <TextField
                    label="If I feel"
                    value={routine.ifFeel}
                    onChangeText={(ifFeel) => update(routine.id, { ifFeel })}
                  />
                  <TextField
                    label="I will"
                    value={routine.ifWill}
                    onChangeText={(ifWill) => update(routine.id, { ifWill })}
                  />
                </Question>
                {BREAK_QUESTIONS.slice(2).map((entry) => field(routine, entry.field, entry.question))}
              </>
            )}
          </View>
        );
      })}

      {program.routines.length > 0 ? (
        <View style={{ gap: 8 }}>
          {HABIT_KINDS.map((kind) => (
            <Button key={kind.id} title={`Add ${kind.short.toLowerCase()} habit`} variant="outline" onPress={() => addRoutine(kind.id)} />
          ))}
        </View>
      ) : null}
    </View>
  );
}

export function PlanEditor({ program, updateProgram }: Editor) {
  const setPlan = (patch: Partial<ProgramData["plan"]>) => {
    updateProgram({ ...program, plan: { ...program.plan, ...patch } });
  };

  return (
    <View style={{ gap: 24 }}>
      <Question tag="Story" question="Picture the last chapter of your life." help="What do you hope people say about the life you lived?">
        <TextField
          value={program.plan.story}
          multiline
          multilineMin={120}
          onChangeText={(story) => setPlan({ story })}
        />
      </Question>
      {program.plan.facets.map((facet) => {
        const copy = FACET_QUESTIONS[facet.id];
        return (
          <Question
            key={facet.id}
            tag={facet.area}
            question={copy?.question ?? `What's your plan for ${facet.area}?`}
            help={copy?.help}
          >
            <TextField
              value={facet.text}
              multiline
              onChangeText={(text) =>
                setPlan({
                  facets: program.plan.facets.map((item) => (item.id === facet.id ? { ...item, text } : item)),
                })
              }
            />
          </Question>
        );
      })}
      <Question question="Who can you contact when you're struggling?" help="Optional. Name and phone, email, or link.">
        <TextField
          label="Name"
          value={program.plan.supportName}
          onChangeText={(supportName) => setPlan({ supportName })}
        />
        <TextField
          label="Contact"
          value={program.plan.supportContact}
          onChangeText={(supportContact) => setPlan({ supportContact })}
          autoCapitalize="none"
        />
      </Question>
    </View>
  );
}

const styles = StyleSheet.create({
  choice: { borderWidth: 1, borderRadius: 18, padding: 14 },
  habit: { borderWidth: 1, borderRadius: 18, padding: 14, gap: 16 },
  habitHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  row: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 8 },
  miniChip: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 6 },
});
