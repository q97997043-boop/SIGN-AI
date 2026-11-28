/**
 * SIGN AI 2.0 dictionary model. Every entry carries source + licence metadata;
 * only entries passing `isVerifiedPublishable` may be used as translation results.
 */
export type EntryStatus = "draft" | "pending" | "verified" | "rejected";
export type EntryKind = "word" | "phrase" | "dactyl";

export interface LicenseInfo {
  /** e.g. "CC BY 4.0", "Written permission", "Own recording (consented)". */
  name: string;
  url?: string;
  /** May SIGN AI host and show this media? */
  allowsRedistribution: boolean;
  /** May this media be used to train recognition models? */
  allowsTraining: boolean;
  /** Reference to a permission letter / agreement, when not an open licence. */
  permissionRef?: string;
}

export interface SignerInfo {
  /** Only stored when the signer consented to being named. */
  name?: string;
  consent: boolean;
  consentRef?: string;
}

export interface SignVideo {
  url: string;
  thumbnailUrl?: string;
  mimeType?: string;
  durationMs?: number;
}

export interface Variant {
  region: string;
  note: string;
  video?: SignVideo;
}

export interface SignEntry {
  id: string;
  /** Uzbek word or phrase (Latin). */
  phrase: string;
  aliases: string[];
  /** UzSL gloss written by an expert, e.g. "SALOM". Never auto-generated. */
  gloss: string | null;
  meaning: string;
  context?: string;
  category: string;
  kind: EntryKind;
  video?: SignVideo;
  signer?: SignerInfo;
  sourceId: string;
  sourceUrl?: string;
  license: LicenseInfo;
  attribution: string;
  status: EntryStatus;
  verifiedBy?: string;
  verifiedAt?: string;
  dateAdded: string;
  variants: Variant[];
}

/**
 * A curated phrase → gloss mapping. Glosses reference entry ids and must be
 * written and approved by a UzSL expert / qualified Deaf contributor.
 */
export interface PhraseTemplate {
  id: string;
  /** Normalised Uzbek phrasings that map to this template. */
  patterns: string[];
  /** Ordered entry ids forming the UzSL sentence (may differ from Uzbek word order). */
  glossSequence: string[];
  /** Optional single verified video of the whole phrase (preferred when present). */
  phraseEntryId?: string;
  status: EntryStatus;
  verifiedBy?: string;
  verifiedAt?: string;
  notes?: string;
}

export interface SourceRecord {
  id: string;
  name: string;
  url?: string;
  operator?: string;
  /** What we found when checking the source (date in checkedAt). */
  licenseFinding: string;
  reuseStatus: "permitted" | "permission-required" | "not-permitted" | "unknown";
  checkedAt: string;
  notes?: string;
}

export const CATEGORY_LABELS: Record<string, string> = {
  salomlashish: "Salomlashish",
  asosiy: "Asosiy soʻzlar",
  savollar: "Savollar",
  ehtiyojlar: "Ehtiyojlar",
  oila: "Oila",
  joylar: "Joylar",
  vaqt: "Vaqt",
  olmoshlar: "Olmoshlar",
  daktil: "Daktil alifbosi",
};

export const STATUS_LABELS: Record<EntryStatus, string> = {
  draft: "Qoralama",
  pending: "Tekshiruvda",
  verified: "Tasdiqlangan",
  rejected: "Rad etilgan",
};
