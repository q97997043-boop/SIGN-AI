import { normalizeUz } from "@/lib/dictionary/normalize";

const DIGRAPHS = ["o'", "g'", "sh", "ch", "ng"];

/** Splits a word into Uzbek Latin alphabet letters (digraphs kept together). */
export function splitLetters(word: string): string[] {
  const w = normalizeUz(word).replace(/[^a-z']/g, "");
  const out: string[] = [];
  let i = 0;
  while (i < w.length) {
    const two = w.slice(i, i + 2);
    if (DIGRAPHS.includes(two)) {
      out.push(two);
      i += 2;
    } else if (w[i] === "'") {
      i += 1; // tutuq belgisi has no dactyl letter of its own
    } else {
      out.push(w[i]!);
      i += 1;
    }
  }
  return out;
}
