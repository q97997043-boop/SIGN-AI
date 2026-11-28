import { beforeEach, describe, expect, it } from "vitest";
import { addHistory, clearHistory, exportHistory, HISTORY_LIMIT, readHistory, removeHistory } from "./history";
import { DEFAULT_SETTINGS, parseSettings, readSettings, SETTINGS_KEY, writeSettings } from "./settings";

beforeEach(() => localStorage.clear());

describe("settings", () => {
  it("falls back to defaults for garbage", () => {
    expect(parseSettings(null)).toEqual(DEFAULT_SETTINGS);
    expect(parseSettings({ textSize: "huge", speechRate: "fast", confidenceThreshold: 9 })).toMatchObject({
      textSize: "normal",
      speechRate: DEFAULT_SETTINGS.speechRate,
      confidenceThreshold: 0.95,
    });
  });
  it("history consent and cloud sync are off by default", () => {
    expect(DEFAULT_SETTINGS.historyConsent).toBe(false);
    expect(DEFAULT_SETTINGS.cloudSync).toBe(false);
  });
  it("forces cloud sync off without history consent", () => {
    expect(parseSettings({ historyConsent: false, cloudSync: true }).cloudSync).toBe(false);
    expect(parseSettings({ historyConsent: true, cloudSync: true }).cloudSync).toBe(true);
  });
  it("round-trips through storage and survives corrupt JSON", () => {
    writeSettings(localStorage, { ...DEFAULT_SETTINGS, textSize: "xlarge" });
    expect(readSettings(localStorage).textSize).toBe("xlarge");
    localStorage.setItem(SETTINGS_KEY, "{not json");
    expect(readSettings(localStorage)).toEqual(DEFAULT_SETTINGS);
  });
});

describe("history", () => {
  const item = { kind: "sign-to-text" as const, input: "(kamera)", output: "Salom", engine: "demo-rules-v1" };
  it("does not save anything without consent", () => {
    expect(addHistory(localStorage, false, item)).toBeNull();
    expect(readHistory(localStorage)).toEqual([]);
  });
  it("saves with consent, newest first, and can delete", () => {
    const a = addHistory(localStorage, true, item)!;
    const b = addHistory(localStorage, true, { ...item, output: "Rahmat" })!;
    expect(readHistory(localStorage).map((h) => h.id)).toEqual([b.id, a.id]);
    removeHistory(localStorage, a.id);
    expect(readHistory(localStorage)).toHaveLength(1);
    clearHistory(localStorage);
    expect(readHistory(localStorage)).toEqual([]);
  });
  it("caps the number of items and skips empty entries", () => {
    for (let i = 0; i < HISTORY_LIMIT + 5; i++) addHistory(localStorage, true, item);
    expect(readHistory(localStorage)).toHaveLength(HISTORY_LIMIT);
    expect(addHistory(localStorage, true, { ...item, input: " ", output: "" })).toBeNull();
  });
  it("exports JSON", () => {
    const parsed = JSON.parse(exportHistory([]));
    expect(parsed).toMatchObject({ app: "SIGN AI", items: [] });
  });
});
