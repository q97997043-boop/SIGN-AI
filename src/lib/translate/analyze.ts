import { looksLikeQuestion } from "./cleanTranscript";

export type SentenceType = "greeting" | "question" | "request" | "statement";

export const SENTENCE_TYPE_LABELS: Record<SentenceType, string> = {
  greeting: "Salomlashish",
  question: "Savol",
  request: "Iltimos / buyruq",
  statement: "Xabar",
};

export function splitSentences(text: string): string[] {
  return text
    .split(/(?<=[.!?…])\s+|\n+/)
    .map((s) => s.trim())
    .filter((s) => /[\p{L}\p{N}]/u.test(s));
}

const GREETINGS = /^(assalomu alaykum|salom|xayrli (tong|kun|kech)|xayr)\b/i;
const REQUEST = /\b(iltimos|bering|keling|ayting|kuting|yozing|koʻrsating|ko'rsating)\b/i;

/**
 * Rule-based sentence analysis (not AI). Identifies sentence type and proper-name
 * candidates that may need fingerspelling.
 */
export function analyzeSentence(sentence: string, isKnownWord: (normalized: string) => boolean) {
  const trimmed = sentence.trim();
  let type: SentenceType = "statement";
  if (GREETINGS.test(trimmed)) type = "greeting";
  else if (looksLikeQuestion(trimmed)) type = "question";
  else if (REQUEST.test(trimmed)) type = "request";

  const raw = trimmed.replace(/[.!?…,;:]/g, " ").split(/\s+/).filter(Boolean);
  const nameCandidates = new Set<string>();
  raw.forEach((w, i) => {
    const lower = w.toLowerCase();
    const prev = raw[i - 1]?.toLowerCase() ?? "";
    const capitalisedMidSentence = i > 0 && /^\p{Lu}/u.test(w);
    const afterNameCue = /^(ismim|mening ismim|ismi|familiyam)$/.test(prev);
    if ((capitalisedMidSentence || afterNameCue) && !isKnownWord(lower)) nameCandidates.add(lower);
  });
  return { type, nameCandidates };
}
