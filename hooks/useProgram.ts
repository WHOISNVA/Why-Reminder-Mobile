import AsyncStorage from "@react-native-async-storage/async-storage";
import { useCallback, useEffect, useRef, useState } from "react";
import { fetchProgram, putProgram } from "@/lib/api";
import {
  PROGRAM_SECTIONS,
  defaultProgram,
  parseProgram,
  sectionStarted,
  storageKey,
  type ProgramData,
} from "@/lib/program";

const SAVE_DELAY = 700;

function hasAnything(program: ProgramData) {
  return PROGRAM_SECTIONS.some((section) => sectionStarted(section.id, program));
}

async function readCached(userId?: number) {
  try {
    const raw = await AsyncStorage.getItem(storageKey(userId));
    if (!raw) return defaultProgram();
    return parseProgram(JSON.parse(raw));
  } catch {
    return defaultProgram();
  }
}

async function writeCached(program: ProgramData, userId?: number) {
  try {
    await AsyncStorage.setItem(storageKey(userId), JSON.stringify(program));
  } catch {
    // Still usable in memory.
  }
}

export function useProgram(userId?: number) {
  const [program, setProgram] = useState<ProgramData>(defaultProgram);
  const [ready, setReady] = useState(false);
  const pending = useRef<ProgramData | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const editedBeforeLoad = useRef(false);

  const flush = useCallback(async () => {
    if (timer.current) clearTimeout(timer.current);
    const next = pending.current;
    if (!next || !userId) return;
    pending.current = null;
    try {
      await putProgram(next);
    } catch {
      pending.current = pending.current ?? next;
    }
  }, [userId]);

  useEffect(() => {
    let cancelled = false;
    editedBeforeLoad.current = false;
    setReady(false);

    (async () => {
      const cached = await readCached(userId);
      if (cancelled) return;
      setProgram(cached);
      setReady(true);

      if (!userId) return;
      try {
        const body = await fetchProgram();
        if (cancelled || editedBeforeLoad.current) return;
        if (body?.program) {
          const fromServer = parseProgram(body.program);
          setProgram(fromServer);
          await writeCached(fromServer, userId);
        } else if (hasAnything(cached)) {
          await putProgram(cached).catch(() => undefined);
        }
      } catch {
        // Offline / auth issues — keep cache.
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [userId]);

  useEffect(() => {
    return () => {
      void flush();
    };
  }, [flush]);

  const updateProgram = (next: ProgramData) => {
    setProgram(next);
    void writeCached(next, userId);
    if (!userId) return;
    editedBeforeLoad.current = true;
    pending.current = next;
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      void flush();
    }, SAVE_DELAY);
  };

  const reload = useCallback(async () => {
    if (pending.current) return;
    setProgram(await readCached(userId));
  }, [userId]);

  return { program, updateProgram, ready, reload };
}
