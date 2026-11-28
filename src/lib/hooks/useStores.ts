"use client";
import { useSyncExternalStore } from "react";
import { historyStore, settingsStore } from "@/lib/storage/stores";

export function useSettings() {
  return useSyncExternalStore(settingsStore.subscribe, settingsStore.get, settingsStore.server);
}

export function useHistory() {
  return useSyncExternalStore(historyStore.subscribe, historyStore.get, historyStore.server);
}

const noop = () => () => {};
/** true after hydration on the client. */
export function useHydrated() {
  return useSyncExternalStore(noop, () => true, () => false);
}
