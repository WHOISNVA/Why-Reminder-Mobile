import AsyncStorage from "@react-native-async-storage/async-storage";
import { fetchReminders, saveReminder } from "@/lib/api";
import {
  BREAK_QUESTIONS,
  BUILD_QUESTIONS,
  FACET_QUESTIONS,
  HABIT_PROMPTS,
  STORY_QUESTION,
  SUPPORT_QUESTION,
  VOICE_QUESTIONS,
  WHY_QUESTIONS,
  type ProgramData,
  type Routine,
} from "@/lib/program";
import type { ContentType, Reminder } from "@/shared/types";

export type ProgramCard = {
  key: string;
  title: string;
  content: string;
  category: string;
  emotion: string;
  backgroundColor: string;
};

export type ProgramPrompt = { question: string; answer: string };

export type ProgramCardCopy = { kicker: string; pairs: ProgramPrompt[] };

type LedgerEntry = { id: number; title: string; content: string };
type Ledger = Record<string, LedgerEntry>;

const WHY_CARDS: Record<string, Omit<ProgramCard, "key" | "content">> = {
  toward: { title: "What I want", category: "personal", emotion: "motivated", backgroundColor: "charcoal" },
  reason: { title: "Who I'm doing it for", category: "relationships", emotion: "grateful", backgroundColor: "burgundy" },
  values: { title: "Five years from now", category: "personal", emotion: "hopeful", backgroundColor: "navy" },
};

const FACET_CATEGORIES: Record<string, string> = {
  creative: "personal",
  financial: "financial",
  family: "relationships",
  health: "health",
  work: "career",
  growth: "personal",
};

function formatProgramContent(kicker: string, pairs: ProgramPrompt[]) {
  const body = pairs.map((pair) => `> ${pair.question.trim()}\n\n${pair.answer.trim()}`).join("\n\n");
  return `Program · ${kicker.trim()}\n\n${body}`;
}

/** Pulls the section label and each question/answer out of a Program card. */
export function parseProgramContent(content: string | null | undefined): ProgramCardCopy | null {
  if (!content) return null;
  const match = content.match(/^Program · ([^\n]+)\n\n([\s\S]+)$/);
  if (!match) return null;
  const pairs: ProgramPrompt[] = [];
  for (const chunk of match[2].split(/\n\n(?=> )/)) {
    const parts = chunk.match(/^> ([^\n]+)\n\n([\s\S]+)$/);
    if (!parts) return null;
    const question = parts[1].trim();
    const answer = parts[2].trim();
    if (!question || !answer) return null;
    pairs.push({ question, answer });
  }
  return pairs.length ? { kicker: match[1].trim(), pairs } : null;
}

/** Editor shows the questions and answers, without the section marker. */
export function programContentForEditor(content: string | null | undefined) {
  const parsed = parseProgramContent(content);
  if (!parsed) return content ?? "";
  return parsed.pairs.map((pair) => `> ${pair.question}\n\n${pair.answer}`).join("\n\n");
}

/** Keeps a hand-edited Program card tied to its questions when the answers still line up. */
export function programContentForSave(original: string | null | undefined, edited: string) {
  const parsed = parseProgramContent(original);
  if (!parsed) return edited;
  const wrapped = `Program · ${parsed.kicker}\n\n${edited.trim()}`;
  return parseProgramContent(wrapped) ? wrapped : edited.trim();
}

function cardContent(kicker: string, pairs: Array<ProgramPrompt | false>) {
  const filled = pairs.filter((pair): pair is ProgramPrompt => Boolean(pair && pair.answer.trim()));
  return filled.length ? formatProgramContent(kicker, filled) : "";
}

function asked(question: string, answer: string): ProgramPrompt | false {
  const text = answer.trim();
  return text ? { question, answer: text } : false;
}

function routinePairs(routine: Routine): Array<ProgramPrompt | false> {
  if (routine.kind === "break") {
    const ifThen = [routine.ifFeel.trim() && `If I feel ${routine.ifFeel.trim()}`, routine.ifWill.trim() && `I will ${routine.ifWill.trim()}`]
      .filter((part): part is string => Boolean(part))
      .join(", ");
    return [
      asked(BREAK_QUESTIONS[0].question, routine.cue),
      asked(BREAK_QUESTIONS[1].question, routine.replacement),
      asked(HABIT_PROMPTS.ifThen, ifThen ? `${ifThen}.` : ""),
      asked(BREAK_QUESTIONS[2].question, routine.support),
      asked(BREAK_QUESTIONS[3].question, routine.slip),
    ];
  }
  return [
    asked(HABIT_PROMPTS.goal, routine.goal),
    ...BUILD_QUESTIONS.map((entry) => asked(entry.question, routine[entry.field])),
  ];
}

export function deriveProgramCards(program: ProgramData): ProgramCard[] {
  const cards: ProgramCard[] = [];

  for (const why of program.whys) {
    const text = why.text.trim();
    if (!text) continue;
    const known = WHY_CARDS[why.id];
    const preset = known ?? {
      title: why.prompt,
      category: "personal",
      emotion: "inspired",
      backgroundColor: "charcoal",
    };
    const question = WHY_QUESTIONS[why.id]?.question ?? why.prompt;
    const content = cardContent(known ? known.title : "In my own words", [asked(question, text)]);
    if (content) cards.push({ key: `whys:${why.id}`, content, ...preset });
  }

  const identity = cardContent("Who I'm becoming", [
    asked("I'm someone who…", program.voice.identity),
  ]);
  if (identity) {
    cards.push({
      key: "voice:identity",
      title: "Who I'm becoming",
      content: identity,
      category: "personal",
      emotion: "confident",
      backgroundColor: "plum",
    });
  }

  const voiceNote = cardContent("How I talk", [asked(VOICE_QUESTIONS.note.question, program.voice.note)]);
  if (voiceNote) {
    cards.push({
      key: "voice:note",
      title: "How I talk",
      content: voiceNote,
      category: "personal",
      emotion: "peaceful",
      backgroundColor: "plum",
    });
  }

  for (const routine of program.routines) {
    const name = routine.name.trim();
    const content = cardContent(routine.kind === "break" ? "Breaking a habit" : "Building a habit", routinePairs(routine));
    if (!name || !content) continue;
    cards.push({
      key: `routines:${routine.id}`,
      title: name,
      content,
      category: "health",
      emotion: "determined",
      backgroundColor: "forest",
    });
  }

  const story = cardContent("My story", [
    asked(`${STORY_QUESTION.question} ${STORY_QUESTION.help}`, program.plan.story),
  ]);
  if (story) {
    cards.push({
      key: "plan:story",
      title: "My story",
      content: story,
      category: "personal",
      emotion: "inspired",
      backgroundColor: "espresso",
    });
  }

  for (const facet of program.plan.facets) {
    const text = facet.text.trim();
    const area = facet.area.trim() || "Another part of my life";
    const content = cardContent(area, [asked(FACET_QUESTIONS[facet.id]?.question ?? `What's your plan for ${area}?`, text)]);
    if (!content) continue;
    cards.push({
      key: `plan:${facet.id}`,
      title: area,
      content,
      category: FACET_CATEGORIES[facet.id] ?? "personal",
      emotion: "focused",
      backgroundColor: "slate",
    });
  }

  const support = [program.plan.supportName.trim(), program.plan.supportContact.trim()].filter(Boolean).join("\n");
  const supportCard = cardContent("Someone to call", [asked(SUPPORT_QUESTION.question, support)]);
  if (supportCard) {
    cards.push({
      key: "plan:support",
      title: "Someone to call",
      content: supportCard,
      category: "relationships",
      emotion: "grateful",
      backgroundColor: "burgundy",
    });
  }

  return cards;
}

function ledgerKey(userId?: number) {
  return `whyreminder-program-cards:${userId ?? "local"}`;
}

async function readLedger(userId?: number): Promise<Ledger> {
  try {
    const raw = await AsyncStorage.getItem(ledgerKey(userId));
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

async function writeLedger(userId: number | undefined, ledger: Ledger) {
  try {
    await AsyncStorage.setItem(ledgerKey(userId), JSON.stringify(ledger));
  } catch {
    // Next sync falls back to matching on title and content.
  }
}

function same(reminder: Reminder, title: string, content: string) {
  return reminder.title === title && (reminder.content ?? "") === content;
}

let running: Promise<{ created: number; updated: number }> | null = null;

/**
 * Creates a Swipe card for each answer in the program and keeps it in step with later answers.
 * A card the user edited by hand is left alone, and a card they deleted is not recreated.
 */
export function syncProgramCards(userId: number | undefined, program: ProgramData) {
  const previous = running ?? Promise.resolve({ created: 0, updated: 0 });
  const next = previous.catch(() => undefined).then(() => runSync(userId, program));
  running = next.finally(() => {
    if (running === next) running = null;
  });
  return next;
}

async function runSync(userId: number | undefined, program: ProgramData) {
  const cards = deriveProgramCards(program);
  if (!cards.length) return { created: 0, updated: 0 };

  const ledger = await readLedger(userId);
  const existing = await fetchReminders();
  const byId = new Map(existing.map((reminder) => [reminder.id, reminder]));
  let created = 0;
  let updated = 0;

  for (const card of cards) {
    const entry = ledger[card.key];
    if (entry) {
      const reminder = byId.get(entry.id);
      if (!reminder || same(reminder, card.title, card.content)) continue;
      if (!same(reminder, entry.title, entry.content)) continue;
      await saveReminder(
        {
          title: card.title,
          content: card.content,
          category: reminder.category,
          contentType: reminder.contentType as ContentType,
          emotion: reminder.emotion,
        },
        reminder.id,
      );
      ledger[card.key] = { id: reminder.id, title: card.title, content: card.content };
      updated += 1;
      continue;
    }

    const match = existing.find((reminder) => same(reminder, card.title, card.content));
    if (match) {
      ledger[card.key] = { id: match.id, title: card.title, content: card.content };
      continue;
    }

    const reminder = await saveReminder({
      title: card.title,
      content: card.content,
      category: card.category,
      contentType: "text",
      emotion: card.emotion,
      backgroundColor: card.backgroundColor,
    });
    ledger[card.key] = { id: reminder.id, title: card.title, content: card.content };
    created += 1;
  }

  await writeLedger(userId, ledger);
  return { created, updated };
}
