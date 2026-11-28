import type { PhraseTemplate, SignEntry } from "./types";

/** Reasons an entry cannot be shown as a confirmed translation (empty = OK). */
export function verificationProblems(e: SignEntry): string[] {
  const p: string[] = [];
  if (e.status !== "verified") p.push("Holati «tasdiqlangan» emas");
  if (!e.video?.url) p.push("Video yoʻq");
  if (!e.verifiedBy?.trim()) p.push("Tasdiqlagan ekspert koʻrsatilmagan");
  if (!e.verifiedAt?.trim()) p.push("Tasdiqlash sanasi yoʻq");
  if (!e.sourceId?.trim()) p.push("Manba koʻrsatilmagan");
  if (!e.license?.name?.trim()) p.push("Litsenziya koʻrsatilmagan");
  if (e.license && !e.license.allowsRedistribution) p.push("Litsenziya videoni koʻrsatishga ruxsat bermaydi");
  if (!e.attribution?.trim()) p.push("Atributsiya matni yoʻq");
  if (e.signer && !e.signer.consent) p.push("Imzolovchining roziligi yoʻq");
  if (e.kind !== "dactyl" && !e.gloss?.trim()) p.push("Gloss yoʻq");
  return p;
}

export function isVerifiedPublishable(e: SignEntry): boolean {
  return verificationProblems(e).length === 0;
}

/** Downgrades anything claiming "verified" without full evidence. */
export function sanitizeEntry(e: SignEntry): SignEntry {
  if (e.status === "verified" && !isVerifiedPublishable(e)) return { ...e, status: "pending" };
  if (e.signer && !e.signer.consent) return { ...e, signer: { consent: false } };
  return e;
}

export function sanitizeTemplate(t: PhraseTemplate, entries: Map<string, SignEntry>): PhraseTemplate {
  const seqOk = t.glossSequence.length > 0 && t.glossSequence.every((id) => {
    const e = entries.get(id);
    return !!e && isVerifiedPublishable(e);
  });
  const phraseOk = !!t.phraseEntryId && !!entries.get(t.phraseEntryId) && isVerifiedPublishable(entries.get(t.phraseEntryId)!);
  const ok = t.status === "verified" && !!t.verifiedBy?.trim() && !!t.verifiedAt?.trim() && (seqOk || phraseOk);
  return ok || t.status !== "verified" ? t : { ...t, status: "pending" };
}
