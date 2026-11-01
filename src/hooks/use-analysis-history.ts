"use client";

import { useCallback, useSyncExternalStore } from "react";

export interface HistoryEntry {
  url: string;
  finalUrl: string;
  score: number;
  grade: string;
  analyzedAt: string;
}

const STORAGE_KEY = "metalens:history";
const MAX_ENTRIES = 5;
const EMPTY: HistoryEntry[] = [];

function parse(raw: string | null): HistoryEntry[] {
  if (!raw) return EMPTY;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return EMPTY;
    return parsed.filter(
      (entry): entry is HistoryEntry =>
        typeof entry === "object" &&
        entry !== null &&
        typeof (entry as HistoryEntry).url === "string",
    );
  } catch {
    return EMPTY;
  }
}

// useSyncExternalStore requires getSnapshot to return a stable reference
// when nothing changed, so the parsed array is cached against the raw
// localStorage string that produced it.
let cachedRaw: string | null | undefined;
let cachedEntries: HistoryEntry[] = EMPTY;

function getSnapshot(): HistoryEntry[] {
  const raw = window.localStorage.getItem(STORAGE_KEY);
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cachedEntries = parse(raw);
  }
  return cachedEntries;
}

function getServerSnapshot(): HistoryEntry[] {
  return EMPTY;
}

const listeners = new Set<() => void>();

function subscribe(onStoreChange: () => void) {
  listeners.add(onStoreChange);
  // The native "storage" event only fires in *other* tabs, giving us
  // cross-tab sync for free; same-tab updates call notify() directly.
  window.addEventListener("storage", onStoreChange);
  return () => {
    listeners.delete(onStoreChange);
    window.removeEventListener("storage", onStoreChange);
  };
}

function notify() {
  listeners.forEach((listener) => listener());
}

function writeEntries(entries: HistoryEntry[]) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
  } catch {
    // ignore — localStorage can throw (quota, private mode)
  }
  notify();
}

/**
 * Keeps a small, per-browser history of past analyses in localStorage.
 * Non-critical convenience feature: any storage failure is swallowed
 * rather than surfaced to the user.
 */
export function useAnalysisHistory() {
  const history = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  const addEntry = useCallback((entry: HistoryEntry) => {
    const next = [entry, ...getSnapshot().filter((item) => item.url !== entry.url)].slice(
      0,
      MAX_ENTRIES,
    );
    writeEntries(next);
  }, []);

  const clear = useCallback(() => {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
    notify();
  }, []);

  return { history, addEntry, clear };
}
