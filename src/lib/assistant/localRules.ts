import type { AssistantMode } from "./types";

/**
 * Deterministic, NON-AI fallback used when no language model is configured.
 * It only restructures text; it does not understand meaning.
 */
const GLOSSARY: [RegExp, string][] = [
  [/\bushbu\b/gi, "bu"],
  [/\bmazkur\b/gi, "bu"],
  [/\bamalga oshirish\b/gi, "qilish"],
  [/\bamalga oshirildi\b/gi, "qilindi"],
  [/\bamalga oshiriladi\b/gi, "qilinadi"],
  [/\bmuvofiq\b/gi, "koʻra"],
  [/\bbinoan\b/gi, "koʻra"],
  [/\bzarur\b/gi, "kerak"],
  [/\bimkoniyatiga ega\b/gi, "qila oladi"],
];

const SPLITTERS = /,\s*(?=(?:lekin|ammo|biroq|chunki|shuning uchun|va|keyin)\b)/gi;

export function splitSentences(text: string): string[] {
  return text
    .replace(/\s+/g, " ")
    .split(/(?<=[.!?…])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

export function simplifyText(text: string, maxWords = 14): string[] {
  const out: string[] = [];
  for (let s of splitSentences(text)) {
    for (const [re, rep] of GLOSSARY) s = s.replace(re, rep);
    const words = s.split(" ");
    if (words.length > maxWords) {
      for (const part of s.split(SPLITTERS)) {
        const p = part.trim().replace(/^[,;]\s*/, "");
        if (p) out.push(capitalize(p.replace(/[,;]$/, "")));
      }
    } else {
      out.push(capitalize(s));
    }
  }
  return out.map((s) => (/[.!?…]$/.test(s) ? s : `${s}.`));
}

function capitalize(s: string) {
  return s ? s[0]!.toLocaleUpperCase("uz") + s.slice(1) : s;
}

export function composeMessage(intent: string): string {
  const body = intent.trim().replace(/\s+/g, " ");
  const sentence = /[.!?]$/.test(body) ? body : `${body}.`;
  return [
    "Assalomu alaykum!",
    capitalize(sentence),
    "Iltimos, menga yozma ravishda yoki sekin va aniq javob bering.",
    "Rahmat!",
  ].join("\n");
}

export function localReply(mode: AssistantMode, text: string): string {
  if (mode === "simplify") {
    const lines = simplifyText(text);
    return lines.length ? lines.map((l) => `• ${l}`).join("\n") : "Soddalashtirish uchun matn kiriting.";
  }
  if (mode === "compose") return composeMessage(text);
  return "AI xizmati hozir ulanmagan, shuning uchun erkin savollarga javob bera olmayman. «Soddalashtirish» yoki «Xabar tuzish» rejimidan foydalaning — ular qoida asosida ishlaydi.";
}
