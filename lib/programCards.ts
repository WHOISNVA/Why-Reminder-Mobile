import AsyncStorage from "@react-native-async-storage/async-storage";
import { fetchReminders, saveReminder } from "@/lib/api";
import type { ProgramData, Routine } from "@/lib/program";
import type { ContentType, Reminder } from "@/shared/types";

export type ProgramCard = {
  key: string;
  title: string;
  content: string;
  category: string;
  emotion: string;
  backgroundColor: string;
};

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

function lines(...parts: (string | false)[]) {
  return parts.filter((part): part is string => Boolean(part && part.trim())).join("\n\n");
}

function routineContent(routine: Routine) {
  if (routine.kind === "break") {
    return lines(
      Boolean(routine.ifFeel.trim() && routine.ifWill.trim()) &&
        `If I feel ${routine.ifFeel.trim()}, I will ${routine.ifWill.trim()}.`,
      routine.replacement.trim() && `Instead: ${routine.replacement.trim()}`,
      routine.slip.trim() && `If I slip: ${routine.slip.trim()}`,
    );
  }
  return lines(
    routine.goal.trim() && `For: ${routine.goal.trim()}`,
    routine.minimum.trim() && `On a bad day: ${routine.minimum.trim()}`,
    routine.reminder.trim(),
  );
}

export function deriveProgramCards(program: ProgramData): ProgramCard[] {
  const cards: ProgramCard[] = [];

  for (const why of program.whys) {
    const text = why.text.trim();
    if (!text) continue;
    const preset = WHY_CARDS[why.id] ?? {
      title: why.prompt,
      category: "personal",
      emotion: "inspired",
      backgroundColor: "charcoal",
    };
    cards.push({ key: `whys:${why.id}`, content: text, ...preset });
  }

  if (program.voice.identity.trim()) {
    cards.push({
      key: "voice:identity",
      title: "Who I'm becoming",
      content: program.voice.identity.trim(),
      category: "personal",
      emotion: "confident",
      backgroundColor: "plum",
    });
  }

  for (const routine of program.routines) {
    const name = routine.name.trim();
    const content = routineContent(routine);
    if (!name || !content) continue;
    cards.push({
      key: `routines:${routine.id}`,
      title: `${routine.kind === "break" ? "Breaking" : "Building"}: ${name}`,
      content,
      category: "health",
      emotion: "determined",
      backgroundColor: "forest",
    });
  }

  if (program.plan.story.trim()) {
    cards.push({
      key: "plan:story",
      title: "My story",
      content: program.plan.story.trim(),
      category: "personal",
      emotion: "inspired",
      backgroundColor: "espresso",
    });
  }

  for (const facet of program.plan.facets) {
    const text = facet.text.trim();
    if (!text) continue;
    cards.push({
      key: `plan:${facet.id}`,
      title: facet.area.trim() || "Another part of my life",
      content: text,
      category: FACET_CATEGORIES[facet.id] ?? "personal",
      emotion: "focused",
      backgroundColor: "slate",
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
