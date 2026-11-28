import { describe, expect, it } from "vitest";
import { DACTYL, draftEntry, template, verifiedEntry } from "@/test/fixtures";
import { analyzeSentence, splitSentences } from "./analyze";
import { cleanTranscript, looksLikeQuestion } from "./cleanTranscript";
import { splitLetters } from "./dactyl";
import { planTranslation } from "./plan";

describe("cleanTranscript", () => {
  it("fixes common STT slips and reports each correction", () => {
    const r = cleanTranscript("assalomu aleykum rahmad");
    expect(r.text).toBe("Assalomu alaykum rahmat.");
    expect(r.corrections).toEqual([
      { from: "assalomu aleykum", to: "assalomu alaykum" },
      { from: "rahmad", to: "rahmat" },
    ]);
  });
  it("adds question marks to questions and capitalises sentences", () => {
    expect(cleanTranscript("ismingiz nima").text).toBe("Ismingiz nima?");
    expect(cleanTranscript("yaxshimisiz").text).toBe("Yaxshimisiz?");
    expect(cleanTranscript("salom. men keldim").text).toBe("Salom. Men keldim.");
  });
  it("detects question forms", () => {
    expect(looksLikeQuestion("Qayerda yashaysiz")).toBe(true);
    expect(looksLikeQuestion("Men uydaman")).toBe(false);
  });
});

describe("analysis", () => {
  it("splits sentences on punctuation and newlines", () => {
    expect(splitSentences("Assalomu alaykum. Ismingiz nima? Sizga qanday yordam bera olaman?")).toHaveLength(3);
    expect(splitSentences("bir\nikki")).toEqual(["bir", "ikki"]);
  });
  it("classifies sentence types and finds name candidates", () => {
    const known = (w: string) => ["men", "ismim"].includes(w);
    expect(analyzeSentence("Assalomu alaykum.", known).type).toBe("greeting");
    expect(analyzeSentence("Ismingiz nima?", known).type).toBe("question");
    expect(analyzeSentence("Iltimos, kuting.", known).type).toBe("request");
    const a = analyzeSentence("Mening ismim Alisher.", known);
    expect(a.type).toBe("statement");
    expect([...a.nameCandidates]).toEqual(["alisher"]);
  });
  it("splits Uzbek digraphs for fingerspelling", () => {
    expect(splitLetters("Shoxrux")).toEqual(["sh", "o", "x", "r", "u", "x"]);
    expect(splitLetters("Gʻulom")).toEqual(["g'", "u", "l", "o", "m"]);
    expect(splitLetters("Changi")).toEqual(["ch", "a", "ng", "i"]);
  });
});

describe("planTranslation — fallback hierarchy", () => {
  const salom = verifiedEntry("salom", "Salom", { aliases: ["assalomu alaykum"] });
  const ism = verifiedEntry("ism", "Ism", { aliases: ["ismingiz"] });
  const nima = verifiedEntry("nima", "Nima");
  const yordamPhrase = verifiedEntry("yordam-phrase", "Sizga qanday yordam bera olaman", { kind: "phrase" });

  it("level 1: prefers a verified whole-phrase video", () => {
    const p = planTranslation("Sizga qanday yordam bera olaman?", {
      entries: [yordamPhrase, ism],
      templates: [template("t1", ["sizga qanday yordam bera olaman"], ["ism"], { phraseEntryId: "yordam-phrase" })],
    });
    expect(p.sentences[0]!.steps).toHaveLength(1);
    expect(p.sentences[0]!.steps[0]).toMatchObject({ kind: "phrase", level: 1 });
    expect(p.clips.map((c) => c.entryId)).toEqual(["yordam-phrase"]);
  });

  it("level 2: uses the expert gloss order, not Uzbek word order", () => {
    const p = planTranslation("Ismingiz nima?", {
      entries: [ism, nima],
      templates: [template("t2", ["ismingiz nima"], ["nima", "ism"])],
    });
    const st = p.sentences[0]!.steps[0]!;
    expect(st).toMatchObject({ kind: "sequence", level: 2 });
    expect(st.clips.map((c) => c.entryId)).toEqual(["nima", "ism"]);
    expect(p.sentences[0]!.warnings).toEqual([]);
  });

  it("level 3: word-by-word with an explicit grammar warning", () => {
    const p = planTranslation("Ismingiz nima?", { entries: [ism, nima], templates: [] });
    expect(p.sentences[0]!.steps.map((s) => s.kind)).toEqual(["word", "word"]);
    expect(p.sentences[0]!.warnings.join(" ")).toMatch(/soʻzma-soʻz/);
  });

  it("level 4: fingerspells names only when every letter has a verified clip", () => {
    const p = planTranslation("Mening ismim Alisher.", { entries: [...DACTYL], templates: [] });
    const fs = p.sentences[0]!.steps.find((s) => s.kind === "fingerspell")!;
    expect(fs.text).toBe("alisher");
    expect(fs.clips.map((c) => c.label)).toEqual(["a", "l", "i", "sh", "e", "r"]);
    expect(fs.note).toMatch(/daktil/);
    const q = planTranslation("Mening ismim Botir.", { entries: [...DACTYL], templates: [] });
    expect(q.sentences[0]!.steps.some((s) => s.kind === "fingerspell")).toBe(false);
  });

  it("level 5: says 'not available' instead of substituting anything", () => {
    const p = planTranslation("Ertaga yomgʻir yogʻadi.", { entries: [salom], templates: [] });
    expect(p.hasAnySign).toBe(false);
    expect(p.sentences[0]!.steps).toEqual([{ kind: "unavailable", level: 5, text: "ertaga yomg'ir yog'adi", clips: [] }]);
    expect(p.coverage.ratio).toBe(0);
  });

  it("never uses draft entries or unverified templates", () => {
    const p = planTranslation("Assalomu alaykum. Ismingiz nima?", {
      entries: [draftEntry("salom", "Salom", { aliases: ["assalomu alaykum"] }), ism, nima],
      templates: [template("t2", ["ismingiz nima"], ["nima", "ism"], { status: "draft" })],
    });
    expect(p.sentences[0]!.steps[0]!.kind).toBe("unavailable");
    expect(p.sentences[1]!.warnings[0]).toMatch(/ekspert tasdigʻidan oʻtmagan/);
    expect(p.sentences[1]!.steps.map((s) => s.kind)).toEqual(["word", "word"]);
  });

  it("downgrades a 'verified' template whose glosses are not all verified", () => {
    const p = planTranslation("Ismingiz nima?", {
      entries: [ism, draftEntry("nima", "Nima")],
      templates: [template("t2", ["ismingiz nima"], ["nima", "ism"])],
    });
    expect(p.sentences[0]!.steps.map((s) => s.kind)).toEqual(["word", "unavailable"]);
  });

  it("downgrades entries whose licence forbids redistribution", () => {
    const blocked = verifiedEntry("salom", "Salom", { license: { name: "All rights reserved", allowsRedistribution: false, allowsTraining: false } });
    expect(planTranslation("Salom", { entries: [blocked], templates: [] }).hasAnySign).toBe(false);
  });

  it("handles the multi-sentence example from the brief with the shipped (draft) data shape", () => {
    const p = planTranslation("Assalomu alaykum. Ismingiz nima? Sizga qanday yordam bera olaman?", { entries: [], templates: [] });
    expect(p.sentences.map((s) => s.type)).toEqual(["greeting", "question", "question"]);
    expect(p.hasAnySign).toBe(false);
    expect(p.coverage.tokens).toBe(9);
  });
});
