import type { PhraseTemplate, SignEntry } from "@/lib/dictionary/types";

/**
 * TEST-ONLY fixtures. Glosses like "TEST_A" are placeholders, not real UzSL glosses.
 */
export function verifiedEntry(id: string, phrase: string, extra: Partial<SignEntry> = {}): SignEntry {
  return {
    id,
    phrase,
    aliases: [],
    gloss: `TEST_${id.toUpperCase()}`,
    meaning: "test",
    category: "asosiy",
    kind: "word",
    video: { url: `/test/${id}.mp4` },
    sourceId: "test-source",
    license: { name: "Test licence", allowsRedistribution: true, allowsTraining: false },
    attribution: "Test fixture",
    status: "verified",
    verifiedBy: "Test Expert",
    verifiedAt: "2026-01-01",
    dateAdded: "2026-01-01",
    variants: [],
    ...extra,
  };
}

export function draftEntry(id: string, phrase: string, extra: Partial<SignEntry> = {}): SignEntry {
  return {
    ...verifiedEntry(id, phrase),
    video: undefined,
    gloss: null,
    status: "draft",
    verifiedBy: undefined,
    verifiedAt: undefined,
    ...extra,
  };
}

export function template(id: string, patterns: string[], seq: string[], extra: Partial<PhraseTemplate> = {}): PhraseTemplate {
  return { id, patterns, glossSequence: seq, status: "verified", verifiedBy: "Test Expert", verifiedAt: "2026-01-01", ...extra };
}

export const DACTYL = ["a", "l", "i", "sh", "e", "r"].map((l) =>
  verifiedEntry(`d-${l}`, l, { kind: "dactyl", gloss: null, category: "daktil" }),
);
