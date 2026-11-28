"use client";
import { DEFAULT_SETTINGS, readSettings, writeSettings, type Settings } from "./settings";
import { addHistory, clearHistory, readHistory, removeHistory, type HistoryItem } from "./history";

/**
 * Tiny external stores for useSyncExternalStore: settings and history live in
 * localStorage on this device only.
 */
function ls(): Storage | undefined {
  try {
    return typeof window !== "undefined" ? window.localStorage : undefined;
  } catch {
    return undefined;
  }
}

type Listener = () => void;

function createStore<T>(load: () => T, server: T) {
  let value: T | null = null;
  const listeners = new Set<Listener>();
  return {
    get: () => (value ??= load()),
    server: () => server,
    set(next: T) {
      value = next;
      listeners.forEach((l) => l());
    },
    reload() {
      value = load();
      listeners.forEach((l) => l());
    },
    subscribe(l: Listener) {
      listeners.add(l);
      return () => listeners.delete(l);
    },
  };
}

export const settingsStore = createStore<Settings>(() => readSettings(ls()), DEFAULT_SETTINGS);
const EMPTY: HistoryItem[] = [];
export const historyStore = createStore<HistoryItem[]>(() => readHistory(ls()), EMPTY);

export function updateSettings(patch: Partial<Settings>) {
  const next = { ...settingsStore.get(), ...patch };
  if (!next.historyConsent) next.cloudSync = false;
  writeSettings(ls(), next);
  settingsStore.set(next);
}

export function saveHistory(item: Omit<HistoryItem, "id" | "createdAt">): HistoryItem | null {
  const s = settingsStore.get();
  const saved = addHistory(ls(), s.historyConsent, item);
  if (saved) {
    historyStore.reload();
    if (s.cloudSync) {
      void import("@/lib/supabase/client").then(({ syncHistoryItem }) => syncHistoryItem(saved));
    }
  }
  return saved;
}

export function deleteHistoryItem(id: string) {
  removeHistory(ls(), id);
  historyStore.reload();
}

export function deleteAllHistory() {
  clearHistory(ls());
  historyStore.reload();
}

/** Removes everything SIGN AI stored on this device. */
export function deleteAllLocalData() {
  const s = ls();
  if (s) for (const k of Object.keys(s)) if (k.startsWith("signai.")) s.removeItem(k);
  settingsStore.reload();
  historyStore.reload();
}

if (typeof window !== "undefined") {
  window.addEventListener("storage", (e) => {
    if (e.key?.startsWith("signai.settings")) settingsStore.reload();
    if (e.key?.startsWith("signai.history")) historyStore.reload();
  });
}
