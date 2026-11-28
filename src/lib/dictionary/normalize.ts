/** All apostrophe-like characters people type for oʻ, gʻ and tutuq belgisi. */
const APOSTROPHES = /['`´‘’ʻʼʹʽ]/g;

const CYR: Record<string, string> = {
  а: "a", б: "b", в: "v", г: "g", д: "d", ж: "j", з: "z", и: "i", й: "y", к: "k", л: "l", м: "m",
  н: "n", о: "o", п: "p", р: "r", с: "s", т: "t", у: "u", ф: "f", х: "x", ц: "s", ч: "ch", ш: "sh",
  ъ: "'", ь: "", э: "e", ю: "yu", я: "ya", ё: "yo", ў: "o'", қ: "q", ғ: "g'", ҳ: "h", ы: "i", щ: "sh",
};

/** Basic Uzbek Cyrillic → Latin transliteration (speech engines sometimes return Cyrillic). */
export function cyrillicToLatin(input: string): string {
  let out = "";
  const s = input.toLowerCase();
  for (let i = 0; i < s.length; i++) {
    const ch = s[i]!;
    if (ch === "е") {
      const prev = i === 0 ? " " : s[i - 1]!;
      out += /[\s\p{P}аоуэиеёюяўъь]/u.test(prev) ? "ye" : "e";
    } else {
      out += CYR[ch] ?? ch;
    }
  }
  return out;
}

/** Canonical form for matching: lower-case Latin, unified apostrophes, no punctuation. */
export function normalizeUz(input: string): string {
  return cyrillicToLatin(input)
    .normalize("NFC")
    .toLowerCase()
    .replace(APOSTROPHES, "'")
    .replace(/[^\p{L}\p{N}'\s-]/gu, " ")
    .replace(/(^|\s)'+|'+(?=\s|$)/g, "$1")
    .replace(/\s+/g, " ")
    .trim();
}

export function tokenize(input: string): string[] {
  const n = normalizeUz(input);
  return n ? n.split(" ") : [];
}
