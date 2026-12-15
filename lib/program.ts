export const PROGRAM_SECTIONS = [
  {
    id: "whys",
    label: "MEMORY.md",
    title: "What I want, and why",
    description: "What you want to accomplish, who you're doing it for, and what you want to say to yourself in five years, in your own words. Reminders read this back to you.",
    opener: "What do you want to accomplish, and why does it matter to you now? Say it however it comes out.",
  },
  {
    id: "voice",
    label: "SOUL.md",
    title: "Who I'm becoming",
    description: "The person you're becoming, and how that person talks to the world. Reminders speak back to you in this voice.",
    opener: "Picture yourself already living the life you want. Finish the sentence: I'm someone who...",
  },
  {
    id: "routines",
    label: "SKILL.md",
    title: "Habits I'm building and breaking",
    description: "Each habit starts with one choice: are you building it or breaking it? Then a few plain questions turn it into a plan.",
    opener: "Are you building this habit or breaking it?",
  },
  {
    id: "plan",
    label: "PLAN.md",
    title: "My life and story",
    description: "Your story so far and where it's going, written out across every part of your life.",
    opener: "Picture the last chapter of your life. What do you hope people say about the life you lived?",
  },
] as const;

export type ProgramSection = (typeof PROGRAM_SECTIONS)[number]["id"];

export const VOICE_PRESETS = [
  { id: "gentle", label: "Gentle", detail: "Warm and steady with people" },
  { id: "blunt", label: "Blunt", detail: "Straight, no fluff" },
  { id: "funny", label: "Funny", detail: "Light, quick to laugh" },
  { id: "coach", label: "Coach-like", detail: "Direct, pushes people forward" },
] as const;

export type VoicePreset = (typeof VOICE_PRESETS)[number]["id"];

export interface WhyEntry {
  id: string;
  prompt: string;
  text: string;
}

export type HabitKind = "build" | "break";

export interface Routine {
  id: string;
  kind: HabitKind;
  name: string;
  goal: string;
  frequency: string;
  time: string;
  place: string;
  minimum: string;
  milestone: string;
  signal: string;
  reminder: string;
  cue: string;
  replacement: string;
  ifFeel: string;
  ifWill: string;
  support: string;
  slip: string;
}

export type HabitField = Exclude<keyof Routine, "id" | "kind">;

export const HABIT_KINDS = [
  { id: "build", label: "Building a habit", short: "Building", detail: "Something you want to start doing and keep doing." },
  { id: "break", label: "Breaking a habit", short: "Breaking", detail: "Something you want to stop, and what to do instead." },
] as const;

export const BUILD_QUESTIONS: { field: HabitField; question: string }[] = [
  { field: "frequency", question: "How often (daily, weekdays, 3x a week)?" },
  { field: "time", question: "What time of day, and what existing routine could it follow?" },
  { field: "place", question: "Where will you do it?" },
  { field: "minimum", question: "What's the smallest version you'd still count on a bad day?" },
  { field: "milestone", question: "What milestone are you working toward right now?" },
  { field: "signal", question: "How will you know it's working?" },
  { field: "reminder", question: "How do you want to be reminded, and what should the reminder say?" },
];

export const BREAK_QUESTIONS: { field: HabitField; question: string }[] = [
  { field: "cue", question: "What usually happens right before (time, place, feeling, person)?" },
  { field: "replacement", question: "What will you do instead in those first five minutes?" },
  { field: "support", question: "Who could you reach out to when it gets hard?" },
  { field: "slip", question: "If you slip, what do you want to hear, and what's your next step?" },
];

export function createEntryId() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export function emptyRoutine(kind: HabitKind): Routine {
  return {
    id: createEntryId(),
    kind,
    name: "",
    goal: "",
    frequency: "",
    time: "",
    place: "",
    minimum: "",
    milestone: "",
    signal: "",
    reminder: "",
    cue: "",
    replacement: "",
    ifFeel: "",
    ifWill: "",
    support: "",
    slip: "",
  };
}

function parseRoutine(value: unknown): Routine | null {
  if (!value || typeof value !== "object") return null;
  const item = value as Record<string, unknown>;
  const text = (key: string) => (typeof item[key] === "string" ? item[key] as string : "");
  const base = emptyRoutine(item.kind === "break" ? "break" : "build");
  const routine: Routine = {
    ...base,
    id: text("id") || base.id,
    name: text("name"),
    goal: text("goal") || text("why"),
    frequency: text("frequency"),
    time: text("time") || text("trigger"),
    place: text("place"),
    minimum: text("minimum"),
    milestone: text("milestone"),
    signal: text("signal"),
    reminder: text("reminder") || text("fallback"),
    cue: text("cue"),
    replacement: text("replacement"),
    ifFeel: text("ifFeel"),
    ifWill: text("ifWill"),
    support: text("support"),
    slip: text("slip"),
  };
  return routine;
}

export interface IfThen {
  id: string;
  if: string;
  then: string;
}

export interface Facet {
  id: string;
  area: string;
  text: string;
}

export interface ProgramData {
  whys: WhyEntry[];
  voice: {
    preset: VoicePreset;
    note: string;
    identity: string;
  };
  routines: Routine[];
  plan: {
    story: string;
    facets: Facet[];
    triggers: string;
    ifThens: IfThen[];
    slipPlan: string;
    supportName: string;
    supportContact: string;
  };
}

const WHY_PROMPTS = [
  { id: "toward", prompt: "Goals" },
  { id: "reason", prompt: "People" },
  { id: "values", prompt: "Five years from now" },
];

export const LIFE_FACETS = [
  { id: "creative", area: "Creative" },
  { id: "financial", area: "Financial" },
  { id: "family", area: "Family & relationships" },
  { id: "health", area: "Health & body" },
  { id: "work", area: "Work & purpose" },
  { id: "growth", area: "Growth & spirit" },
] as const;

export const WHY_QUESTIONS: Record<string, { question: string; help: string }> = {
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

export const FACET_QUESTIONS: Record<string, { question: string; help: string }> = {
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

export const VOICE_QUESTIONS = {
  identity: {
    question: "Who are you becoming?",
    help: "Picture yourself already living the life you want. Finish the sentence: I'm someone who…",
  },
  preset: {
    question: "When you're at your best, how do people experience you?",
    help: "Pick the one that sounds most like you.",
  },
  note: {
    question: "How do you want to talk to people, even on a hard day?",
    help: "Words you use, how you treat people, what you'd never say.",
  },
} as const;

export const STORY_QUESTION = {
  question: "Picture the last chapter of your life.",
  help: "What do you hope people say about the life you lived?",
};

export const SUPPORT_QUESTION = {
  question: "Who can you contact when you're struggling?",
  help: "Optional. Name and phone, email, or link.",
};

export const HABIT_PROMPTS = {
  buildIntro: "What is the habit, and which Plan goal does it serve?",
  breakIntro: "What habit are you breaking?",
  goal: "Which Plan goal does it serve?",
  ifThen: 'If you feel this, what will you do?',
} as const;

function mergeFacets(saved: Facet[] | undefined): Facet[] {
  const list = Array.isArray(saved) ? saved.filter((entry) => entry && entry.id) : [];
  const template = LIFE_FACETS.map((entry) => ({
    id: entry.id,
    area: entry.area,
    text: list.find((item) => item.id === entry.id)?.text ?? "",
  }));
  const extras = list.filter((item) => !LIFE_FACETS.some((entry) => entry.id === item.id));
  return [...template, ...extras.map((item) => ({ id: item.id, area: item.area ?? "", text: item.text ?? "" }))];
}

const VOICE_ALIASES: Record<string, VoicePreset> = {
  gentle: "gentle",
  blunt: "blunt",
  funny: "funny",
  coach: "coach",
  calm: "gentle",
  warm: "gentle",
  direct: "blunt",
  brief: "blunt",
};

function voicePreset(value: unknown): VoicePreset {
  return typeof value === "string" && value in VOICE_ALIASES ? VOICE_ALIASES[value] : "gentle";
}

const LEGACY_WHY_IDS: Record<string, string> = {
  remember: "reason",
  protect: "reason",
  who: "values",
};

function mergeWhys(saved: WhyEntry[] | undefined): WhyEntry[] {
  const list = Array.isArray(saved) ? saved.filter((entry) => entry && entry.id && entry.prompt) : [];
  const used = new Set<string>();
  const template = WHY_PROMPTS.map((entry) => {
    const own = list.find((item) => item.id === entry.id);
    const legacy = list.find((item) => LEGACY_WHY_IDS[item.id] === entry.id && item.text.trim());
    const source = own?.text.trim() ? own : legacy?.text.trim() ? legacy : own;
    if (source) used.add(source.id);
    if (own && source && own.id !== source.id) used.add(own.id);
    return { id: entry.id, prompt: entry.prompt, text: source?.text ?? "" };
  });
  const extras = list.filter((item) => item.text.trim() && !used.has(item.id) && !WHY_PROMPTS.some((entry) => entry.id === item.id));
  return [...template, ...extras];
}

export function storageKey(userId?: number) {
  return userId ? `whyreminder-program:${userId}` : "whyreminder-program";
}

export function isProgramSection(value: string | undefined): value is ProgramSection {
  return PROGRAM_SECTIONS.some((section) => section.id === value);
}

export function defaultProgram(): ProgramData {
  return {
    whys: WHY_PROMPTS.map((entry) => ({ ...entry, text: "" })),
    voice: { preset: "gentle", note: "", identity: "" },
    routines: [],
    plan: {
      story: "",
      facets: mergeFacets(undefined),
      triggers: "",
      ifThens: [],
      slipPlan: "",
      supportName: "",
      supportContact: "",
    },
  };
}

export function parseProgram(value: unknown): ProgramData {
  const parsed = (value && typeof value === "object" ? value : {}) as Partial<ProgramData>;
  const legacyPlan = parsed.plan as { goals?: string } | undefined;
  return {
    whys: mergeWhys(parsed.whys),
    voice: {
      preset: voicePreset(parsed.voice?.preset),
      note: parsed.voice?.note ?? "",
      identity: parsed.voice?.identity ?? "",
    },
    routines: Array.isArray(parsed.routines)
      ? parsed.routines.map(parseRoutine).filter((routine): routine is Routine => routine !== null)
      : [],
    plan: {
      story: parsed.plan?.story ?? legacyPlan?.goals ?? "",
      facets: mergeFacets(parsed.plan?.facets),
      triggers: parsed.plan?.triggers ?? "",
      ifThens: Array.isArray(parsed.plan?.ifThens) ? parsed.plan.ifThens : [],
      slipPlan: parsed.plan?.slipPlan ?? "",
      supportName: parsed.plan?.supportName ?? "",
      supportContact: parsed.plan?.supportContact ?? "",
    },
  };
}

export function sectionStarted(section: ProgramSection, program: ProgramData) {
  if (section === "whys") return program.whys.some((entry) => entry.text.trim());
  if (section === "voice") return Boolean(program.voice.identity.trim() || program.voice.note.trim());
  if (section === "routines") return program.routines.length > 0;
  return Boolean(program.plan.story.trim() || program.plan.facets.some((entry) => entry.text.trim()));
}

const BUILD_FIELDS: HabitField[] = ["name", "goal", "frequency", "time", "place", "minimum", "milestone", "signal", "reminder"];
const BREAK_FIELDS: HabitField[] = ["name", "cue", "replacement", "ifFeel", "ifWill", "support", "slip"];

/** Every question in the section has an answer, so it's time to offer the next section. */
export function sectionComplete(section: ProgramSection, program: ProgramData) {
  if (section === "whys") return WHY_PROMPTS.every((entry) => program.whys.find((why) => why.id === entry.id)?.text.trim());
  if (section === "voice") return Boolean(program.voice.identity.trim() && program.voice.note.trim());
  if (section === "routines") {
    return program.routines.length > 0 && program.routines.every((routine) => (
      (routine.kind === "break" ? BREAK_FIELDS : BUILD_FIELDS).every((field) => routine[field].trim())
    ));
  }
  return Boolean(program.plan.story.trim()) && LIFE_FACETS.every((entry) => (
    program.plan.facets.find((facet) => facet.id === entry.id)?.text.trim()
  ));
}

export function clearSection(section: ProgramSection, program: ProgramData): ProgramData {
  const empty = defaultProgram();
  if (section === "whys") return { ...program, whys: empty.whys };
  if (section === "voice") return { ...program, voice: empty.voice };
  if (section === "routines") return { ...program, routines: [] };
  return { ...program, plan: { ...program.plan, story: "", facets: empty.plan.facets } };
}

function block(text: string) {
  return text.trim() || "_Not written yet._";
}

export function toMarkdown(section: ProgramSection, program: ProgramData) {
  if (section === "whys") {
    const parts = program.whys.map((entry) => `## ${entry.prompt}\n${block(entry.text)}`);
    return ["# MEMORY.md", ...parts].join("\n\n");
  }
  if (section === "voice") {
    const preset = VOICE_PRESETS.find((entry) => entry.id === program.voice.preset);
    const tone = preset ? `${preset.label}. ${preset.detail}.` : "";
    return [
      "# SOUL.md",
      `## Who I'm becoming\n${block(program.voice.identity)}`,
      `## How I talk to the world\n${tone}${program.voice.note.trim() ? `\n${program.voice.note.trim()}` : ""}`,
    ].join("\n\n");
  }
  if (section === "routines") {
    const line = (label: string, text: string) => `- ${label}: ${text.trim() || "_not set_"}`;
    const parts = program.routines.map((routine) => {
      const title = `## ${routine.kind === "break" ? "Breaking" : "Building"}: ${routine.name.trim() || "Untitled habit"}`;
      if (routine.kind === "break") {
        const ifThen = routine.ifFeel.trim() || routine.ifWill.trim()
          ? `If I feel ${routine.ifFeel.trim() || "___"}, I will ${routine.ifWill.trim() || "___"}.`
          : "";
        return [
          title,
          line("Right before", routine.cue),
          line("Instead, in the first five minutes", routine.replacement),
          line("If-then", ifThen),
          line("Who I can reach out to", routine.support),
          line("If I slip", routine.slip),
        ].join("\n");
      }
      return [
        title,
        line("Serves", routine.goal),
        line("How often", routine.frequency),
        line("When", routine.time),
        line("Where", routine.place),
        line("Smallest version", routine.minimum),
        line("Milestone", routine.milestone),
        line("How I'll know it's working", routine.signal),
        line("Reminder", routine.reminder),
      ].join("\n");
    });
    return ["# SKILL.md", ...(parts.length ? parts : ["_No habits yet._"])].join("\n\n");
  }
  return [
    "# PLAN.md",
    `## My story\n${block(program.plan.story)}`,
    ...program.plan.facets.map((entry) => `## ${entry.area.trim() || "Another part of my life"}\n${block(entry.text)}`),
  ].join("\n\n");
}
