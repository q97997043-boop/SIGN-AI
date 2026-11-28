import { isVerifiedPublishable, sanitizeEntry, sanitizeTemplate } from "@/lib/dictionary/integrity";
import { normalizeUz, tokenize } from "@/lib/dictionary/normalize";
import type { PhraseTemplate, SignEntry } from "@/lib/dictionary/types";
import { analyzeSentence, splitSentences, type SentenceType } from "./analyze";
import { cleanTranscript, type Correction } from "./cleanTranscript";
import { splitLetters } from "./dactyl";

/**
 * Fallback hierarchy (lower number = better):
 * 1 exact verified phrase video · 2 verified sign sequence (expert gloss order) ·
 * 3 verified individual sign clips (word-by-word) · 4 fingerspelling of names ·
 * 5 translation not available.
 */
export type StepLevel = 1 | 2 | 3 | 4 | 5;
export type StepKind = "phrase" | "sequence" | "word" | "fingerspell" | "unavailable";

export const STEP_LABELS: Record<StepKind, string> = {
  phrase: "Iborali video",
  sequence: "Tasdiqlangan ketma-ketlik",
  word: "Alohida belgi",
  fingerspell: "Daktil (harflab)",
  unavailable: "Tarjima mavjud emas",
};

export interface Clip {
  entryId: string;
  label: string;
  gloss: string | null;
  videoUrl: string;
  posterUrl?: string;
  attribution: string;
}

export interface Step {
  kind: StepKind;
  level: StepLevel;
  /** The Uzbek text this step covers. */
  text: string;
  clips: Clip[];
  note?: string;
}

export interface SentencePlan {
  text: string;
  type: SentenceType;
  steps: Step[];
  warnings: string[];
}

export interface TranslationPlan {
  input: string;
  cleaned: string;
  corrections: Correction[];
  sentences: SentencePlan[];
  coverage: { tokens: number; covered: number; ratio: number };
  clips: Clip[];
  hasAnySign: boolean;
}

export interface Dataset {
  entries: SignEntry[];
  templates: PhraseTemplate[];
}

const MAX_SPAN = 6;

function toClip(e: SignEntry): Clip {
  return {
    entryId: e.id,
    label: e.phrase,
    gloss: e.gloss,
    videoUrl: e.video!.url,
    posterUrl: e.video?.thumbnailUrl,
    attribution: e.attribution,
  };
}

export function buildIndex(data: Dataset) {
  const entries = data.entries.map(sanitizeEntry);
  const byId = new Map(entries.map((e) => [e.id, e]));
  const templates = data.templates.map((t) => sanitizeTemplate(t, byId));
  const verifiedByText = new Map<string, SignEntry>();
  const knownText = new Set<string>();
  const dactyl = new Map<string, SignEntry>();
  for (const e of entries) {
    for (const k of [e.phrase, ...e.aliases]) {
      const key = normalizeUz(k);
      if (!key) continue;
      knownText.add(key);
      if (isVerifiedPublishable(e)) {
        if (e.kind === "dactyl") dactyl.set(key, e);
        else verifiedByText.set(key, e);
      }
    }
  }
  const templateByPattern = new Map<string, PhraseTemplate>();
  for (const t of templates) for (const p of t.patterns) templateByPattern.set(normalizeUz(p), t);
  return { byId, templates, verifiedByText, knownText, dactyl, templateByPattern };
}

export type Index = ReturnType<typeof buildIndex>;

function templateStep(t: PhraseTemplate, text: string, idx: Index): Step | null {
  if (t.status !== "verified") return null;
  const phrase = t.phraseEntryId ? idx.byId.get(t.phraseEntryId) : undefined;
  if (phrase && isVerifiedPublishable(phrase)) {
    return { kind: "phrase", level: 1, text, clips: [toClip(phrase)] };
  }
  const seq = t.glossSequence.map((id) => idx.byId.get(id));
  if (seq.length && seq.every((e) => e && isVerifiedPublishable(e))) {
    return {
      kind: "sequence",
      level: 2,
      text,
      clips: (seq as SignEntry[]).map(toClip),
      note: "Gloss tartibi ekspert tomonidan tasdiqlangan.",
    };
  }
  return null;
}

function planSentence(sentence: string, idx: Index): SentencePlan {
  const warnings: string[] = [];
  const norm = normalizeUz(sentence);
  const { type, nameCandidates } = analyzeSentence(sentence, (w) => idx.knownText.has(w));

  // Level 1/2 for the whole sentence.
  const whole = idx.templateByPattern.get(norm);
  if (whole) {
    const s = templateStep(whole, sentence, idx);
    if (s) return { text: sentence, type, steps: [s], warnings };
    warnings.push("Bu ibora uchun shablon bor, lekin u hali ekspert tasdigʻidan oʻtmagan.");
  }

  const tokens = tokenize(sentence);
  const steps: Step[] = [];
  let i = 0;
  let usedWordLevel = false;
  const pushUnavailable = (text: string, note?: string) => {
    const last = steps[steps.length - 1];
    if (last?.kind === "unavailable" && !note && !last.note) last.text += ` ${text}`;
    else steps.push({ kind: "unavailable", level: 5, text, clips: [], note });
  };

  while (i < tokens.length) {
    let step: Step | null = null;
    for (let len = Math.min(MAX_SPAN, tokens.length - i); len >= 1 && !step; len--) {
      const span = tokens.slice(i, i + len).join(" ");
      const t = idx.templateByPattern.get(span);
      if (t) step = templateStep(t, span, idx);
      if (!step) {
        const e = idx.verifiedByText.get(span);
        if (e) {
          step = e.kind === "phrase"
            ? { kind: "phrase", level: 1, text: span, clips: [toClip(e)] }
            : { kind: "word", level: 3, text: span, clips: [toClip(e)] };
        }
      }
      if (step) i += len;
    }
    if (step) {
      if (step.kind === "word") usedWordLevel = true;
      steps.push(step);
      continue;
    }

    const token = tokens[i]!;
    i += 1;
    if (nameCandidates.has(token)) {
      const letters = splitLetters(token);
      const clips = letters.map((l) => idx.dactyl.get(l));
      if (letters.length && clips.every(Boolean)) {
        steps.push({
          kind: "fingerspell",
          level: 4,
          text: token,
          clips: (clips as SignEntry[]).map(toClip),
          note: "Ism yoki maxsus soʻz boʻlgani uchun harfma-harf (daktil) koʻrsatilmoqda — bu toʻliq imo-ishora tarjimasi emas.",
        });
      } else {
        pushUnavailable(token, "Ism: daktil alifbosining tasdiqlangan videolari hali yetarli emas.");
      }
      continue;
    }
    pushUnavailable(token);
  }

  if (usedWordLevel) {
    warnings.push(
      "Ayrim qismlar soʻzma-soʻz koʻrsatildi: tasdiqlangan ibora shabloni yoʻq, shuning uchun Oʻzbek imo-ishora tili grammatikasi toʻliq hisobga olinmagan.",
    );
  }
  return { text: sentence, type, steps, warnings };
}

export function planTranslation(input: string, data: Dataset | Index): TranslationPlan {
  const idx = "byId" in data ? data : buildIndex(data);
  const { text: cleaned, corrections } = cleanTranscript(input);
  const sentences = splitSentences(cleaned).map((s) => planSentence(s, idx));
  let tokens = 0;
  let covered = 0;
  for (const s of sentences) {
    for (const st of s.steps) {
      const n = st.text.split(/\s+/).filter(Boolean).length;
      tokens += n;
      if (st.kind !== "unavailable") covered += n;
    }
  }
  const clips = sentences.flatMap((s) => s.steps.flatMap((st) => st.clips));
  return {
    input,
    cleaned,
    corrections,
    sentences,
    coverage: { tokens, covered, ratio: tokens ? covered / tokens : 0 },
    clips,
    hasAnySign: clips.length > 0,
  };
}
