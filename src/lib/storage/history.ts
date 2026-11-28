export type HistoryKind = "sign-to-text" | "speech-to-sign" | "assistant";

export interface HistoryItem {
  id: string;
  kind: HistoryKind;
  input: string;
  output: string;
  createdAt: string;
  /** e.g. "demo-rules-v1" — so demo results are never mistaken for real ones later. */
  engine: string;
}

export const HISTORY_KEY = "signai.history.v1";
export const HISTORY_LIMIT = 200;

type Store = Pick<Storage, "getItem" | "setItem" | "removeItem">;

export function readHistory(storage: Store | undefined): HistoryItem[] {
  try {
    const raw = storage?.getItem(HISTORY_KEY);
    const arr = raw ? (JSON.parse(raw) as unknown) : [];
    if (!Array.isArray(arr)) return [];
    return arr.filter(
      (x): x is HistoryItem =>
        !!x && typeof x.id === "string" && typeof x.input === "string" && typeof x.output === "string",
    );
  } catch {
    return [];
  }
}

function newId() {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

/**
 * Adds an item ONLY when the user has given consent. Returns the saved item or null.
 */
export function addHistory(
  storage: Store | undefined,
  consent: boolean,
  item: Omit<HistoryItem, "id" | "createdAt">,
  now = new Date(),
): HistoryItem | null {
  if (!consent || !storage) return null;
  if (!item.input.trim() && !item.output.trim()) return null;
  const full: HistoryItem = { ...item, id: newId(), createdAt: now.toISOString() };
  const next = [full, ...readHistory(storage)].slice(0, HISTORY_LIMIT);
  try {
    storage.setItem(HISTORY_KEY, JSON.stringify(next));
    return full;
  } catch {
    return null;
  }
}

export function removeHistory(storage: Store | undefined, id: string) {
  if (!storage) return;
  storage.setItem(HISTORY_KEY, JSON.stringify(readHistory(storage).filter((h) => h.id !== id)));
}

export function clearHistory(storage: Store | undefined) {
  storage?.removeItem(HISTORY_KEY);
}

export function exportHistory(items: HistoryItem[]): string {
  return JSON.stringify({ exportedAt: new Date().toISOString(), app: "SIGN AI", items }, null, 2);
}
