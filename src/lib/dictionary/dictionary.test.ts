import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { draftEntry, verifiedEntry } from "@/test/fixtures";
import { isVerifiedPublishable, sanitizeEntry, verificationProblems } from "./integrity";
import { cyrillicToLatin, normalizeUz, tokenize } from "./normalize";
import { entryToRow, loadStatic, mergeById, rowToEntry } from "./repository";
import type { PhraseTemplate, SignEntry, SourceRecord } from "./types";

const pub = (f: string) => JSON.parse(readFileSync(join(process.cwd(), "public", "data", f), "utf8"));

describe("normalizeUz", () => {
  it("unifies apostrophe variants", () => {
    for (const v of ["yo'q", "yoʻq", "yo’q", "yo`q", "YOʼQ"]) expect(normalizeUz(v)).toBe("yo'q");
  });
  it("strips punctuation", () => {
    expect(tokenize("Salom, dunyo.")).toEqual(["salom", "dunyo"]);
  });
  it("transliterates Uzbek Cyrillic", () => {
    expect(cyrillicToLatin("салом")).toBe("salom");
    expect(normalizeUz("Йўқ")).toBe("yo'q");
  });
});

describe("integrity", () => {
  it("accepts a fully documented entry", () => {
    expect(verificationProblems(verifiedEntry("a", "A"))).toEqual([]);
  });
  it.each<[string, Partial<SignEntry>]>([
    ["no video", { video: undefined }],
    ["no expert", { verifiedBy: "" }],
    ["no date", { verifiedAt: undefined }],
    ["no licence name", { license: { name: "", allowsRedistribution: true, allowsTraining: false } }],
    ["no redistribution right", { license: { name: "ARR", allowsRedistribution: false, allowsTraining: false } }],
    ["no attribution", { attribution: " " }],
    ["no signer consent", { signer: { name: "X", consent: false } }],
    ["no gloss", { gloss: null }],
  ])("rejects verified entry with %s", (_, patch) => {
    const e = verifiedEntry("a", "A", patch);
    expect(isVerifiedPublishable(e)).toBe(false);
    expect(sanitizeEntry(e).status).not.toBe("verified");
  });
  it("strips signer names without consent", () => {
    expect(sanitizeEntry(draftEntry("a", "A", { signer: { name: "Secret", consent: false } })).signer).toEqual({ consent: false });
  });
});

describe("shipped data", () => {
  const dict = pub("dictionary.json") as { entries: SignEntry[] };
  const phrases = pub("phrases.json") as { templates: PhraseTemplate[] };
  const sources = pub("sources.json") as { sources: SourceRecord[] };
  it("contains no verified entries, videos or glosses (nothing invented)", () => {
    expect(dict.entries.length).toBeGreaterThan(40);
    for (const e of dict.entries) {
      expect(e.status).toBe("draft");
      expect(e.video).toBeUndefined();
      expect(e.gloss).toBeNull();
      expect(e.license.allowsRedistribution).toBe(false);
    }
  });
  it("has unique ids and source metadata on every entry", () => {
    const ids = dict.entries.map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length);
    const srcIds = new Set(sources.sources.map((s) => s.id));
    for (const e of dict.entries) expect(srcIds.has(e.sourceId)).toBe(true);
  });
  it("ships phrase templates only as drafts with empty gloss sequences", () => {
    for (const t of phrases.templates) {
      expect(t.status).toBe("draft");
      expect(t.glossSequence).toEqual([]);
    }
  });
  it("records the licence finding for every researched external source", () => {
    for (const s of sources.sources.filter((x) => x.id !== "signai-worklist")) {
      expect(s.url).toMatch(/^https:\/\//);
      expect(s.reuseStatus).not.toBe("permitted");
      expect(s.licenseFinding.length).toBeGreaterThan(10);
    }
  });
});

describe("repository", () => {
  it("round-trips entries through the database row shape", () => {
    const e = verifiedEntry("a", "A", { signer: { name: "N", consent: true } });
    const back = rowToEntry({ ...entryToRow(e), created_at: "2026-01-01T00:00:00Z" });
    expect(back).toEqual({ ...e, context: undefined, sourceUrl: undefined, video: { url: e.video!.url, thumbnailUrl: undefined }, license: { ...e.license, url: undefined, permissionRef: undefined } });
  });
  it("merges by id with later lists winning", () => {
    expect(mergeById([{ id: "a", v: 1 }], [{ id: "a", v: 2 }, { id: "b", v: 3 }])).toEqual([{ id: "a", v: 2 }, { id: "b", v: 3 }]);
  });
  it("loads and sanitises the static bundle", async () => {
    const files: Record<string, unknown> = {
      "/data/dictionary.json": { entries: [verifiedEntry("x", "X", { video: undefined })], notice: "n" },
      "/data/phrases.json": { templates: [] },
      "/data/sources.json": { sources: [] },
    };
    const b = await loadStatic(async (u) => ({ ok: true, status: 200, json: async () => files[u] }));
    expect(b.entries[0]!.status).toBe("pending");
    expect(b.origin).toBe("static");
    await expect(loadStatic(async () => ({ ok: false, status: 404, json: async () => ({}) }))).rejects.toThrow(/404/);
  });
});
