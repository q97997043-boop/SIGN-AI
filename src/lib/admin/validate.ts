import { verificationProblems } from "@/lib/dictionary/integrity";
import { normalizeUz } from "@/lib/dictionary/normalize";
import type { PhraseTemplate, SignEntry } from "@/lib/dictionary/types";

export type Role = "user" | "contributor" | "editor" | "admin";

export const ROLE_LABELS: Record<Role, string> = {
  user: "Foydalanuvchi",
  contributor: "Hissa qoʻshuvchi",
  editor: "Muharrir",
  admin: "Administrator",
};

/** Only administrators may publish (set status = verified). Mirrors the DB trigger. */
export function canPublish(role: Role) {
  return role === "admin";
}
export function canEdit(role: Role) {
  return role === "admin" || role === "editor";
}

export function slugify(s: string): string {
  return normalizeUz(s)
    .replace(/'/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60);
}

export function parseLines(s: string): string[] {
  return s
    .split(/\n|,/)
    .map((x) => x.trim())
    .filter(Boolean);
}

export function validateEntry(e: SignEntry, role: Role): string[] {
  const errs: string[] = [];
  if (!/^[a-z0-9-]{1,60}$/.test(e.id)) errs.push("ID: faqat kichik lotin harflari, raqamlar va «-»");
  if (!e.phrase.trim()) errs.push("Soʻz yoki ibora kiritilmagan");
  if (!e.meaning.trim()) errs.push("Maʼno kiritilmagan");
  if (!e.sourceId.trim()) errs.push("Manba tanlanmagan");
  if (!e.license.name.trim()) errs.push("Litsenziya nomi kiritilmagan");
  if (e.signer?.name && !e.signer.consent) errs.push("Imzolovchi ismini faqat uning roziligi bilan saqlash mumkin");
  if (e.status === "verified") {
    if (!canPublish(role)) errs.push("Faqat administrator «tasdiqlangan» holatini bera oladi");
    errs.push(...verificationProblems(e).filter((p) => p !== "Holati «tasdiqlangan» emas"));
  }
  return errs;
}

export function validateTemplate(t: PhraseTemplate, entries: Map<string, SignEntry>, role: Role): string[] {
  const errs: string[] = [];
  if (!t.patterns.length) errs.push("Kamida bitta oʻzbekcha ibora kiriting");
  const missing = t.glossSequence.filter((id) => !entries.has(id));
  if (missing.length) errs.push(`Lugʻatda yoʻq ID: ${missing.join(", ")}`);
  if (t.phraseEntryId && !entries.has(t.phraseEntryId)) errs.push("Iborali video yozuvi topilmadi");
  if (t.status === "verified") {
    if (!canPublish(role)) errs.push("Faqat administrator shablonni tasdiqlay oladi");
    if (!t.verifiedBy?.trim() || !t.verifiedAt?.trim()) errs.push("Tasdiqlagan ekspert va sana kerak");
    const seqVerified = t.glossSequence.length > 0 && t.glossSequence.every((id) => entries.get(id)?.status === "verified");
    const phraseVerified = !!t.phraseEntryId && entries.get(t.phraseEntryId)?.status === "verified";
    if (!seqVerified && !phraseVerified) errs.push("Gloss ketma-ketligidagi barcha yozuvlar (yoki iborali video) tasdiqlangan boʻlishi kerak");
  }
  return errs;
}

export interface DatasetStats {
  total: number;
  byStatus: Record<string, number>;
  verifiedWithVideo: number;
  dactylVerified: number;
  templatesVerified: number;
  trainingAllowed: number;
}

export function computeStats(entries: SignEntry[], templates: PhraseTemplate[]): DatasetStats {
  const byStatus: Record<string, number> = { draft: 0, pending: 0, verified: 0, rejected: 0 };
  for (const e of entries) byStatus[e.status] = (byStatus[e.status] ?? 0) + 1;
  return {
    total: entries.length,
    byStatus,
    verifiedWithVideo: entries.filter((e) => e.status === "verified" && e.video?.url).length,
    dactylVerified: entries.filter((e) => e.kind === "dactyl" && e.status === "verified").length,
    templatesVerified: templates.filter((t) => t.status === "verified").length,
    trainingAllowed: entries.filter((e) => e.license.allowsTraining).length,
  };
}
