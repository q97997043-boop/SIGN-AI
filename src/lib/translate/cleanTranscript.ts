/**
 * Fixes frequent speech-recognition slips and punctuation in Uzbek transcripts.
 * Rules are explicit and reported back so the user sees every change.
 */
export interface Correction {
  from: string;
  to: string;
}

const RULES: [RegExp, string][] = [
  [/\bassalom(?:u)?\s+aley?kum\b/gi, "assalomu alaykum"],
  [/\bassalomu\s+alekum\b/gi, "assalomu alaykum"],
  [/\brahmad\b/gi, "rahmat"],
  [/\byaxshimsiz\b/gi, "yaxshimisiz"],
  [/\bqalesiz\b/gi, "qalaysiz"],
  [/\bbera\s+olamanmi\b/gi, "bera olamanmi"],
  [/\bo\s+[`'’ʻ]\s*/gi, "oʻ"],
];

const QUESTION_WORDS = ["nima", "qanday", "qayerda", "qayerga", "qayerdan", "qachon", "kim", "nega", "nimaga", "qancha", "necha", "qaysi", "qalaysiz"];

export function looksLikeQuestion(sentence: string): boolean {
  const s = sentence.toLowerCase().replace(/[.!?…]+$/, "");
  const words = s.split(/\s+/);
  return (
    /\?$/.test(sentence.trim()) ||
    words.some((w) => QUESTION_WORDS.includes(w.replace(/[^\p{L}'ʻ]/gu, ""))) ||
    words.some((w) => /(mi|mi?siz|misiz|misan|mikan)$/u.test(w) && w.length > 4)
  );
}

function capitalizeFirst(s: string) {
  return s ? s[0]!.toLocaleUpperCase("uz") + s.slice(1) : s;
}

export function cleanTranscript(raw: string): { text: string; corrections: Correction[] } {
  const corrections: Correction[] = [];
  let text = raw.replace(/\s+/g, " ").trim();
  for (const [re, rep] of RULES) {
    text = text.replace(re, (m) => {
      if (m.toLowerCase() !== rep.toLowerCase()) corrections.push({ from: m, to: rep });
      return rep;
    });
  }
  // Sentence-level punctuation and capitalisation.
  const parts = text.split(/(?<=[.!?…])\s+/).filter(Boolean);
  text = parts
    .map((p) => {
      let s = capitalizeFirst(p.trim());
      if (!/[.!?…]$/.test(s)) s += looksLikeQuestion(s) ? "?" : ".";
      return s;
    })
    .join(" ");
  return { text, corrections };
}
