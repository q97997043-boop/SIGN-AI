import { sanitizeEntry } from "./integrity";
import type { PhraseTemplate, SignEntry, SourceRecord } from "./types";

export interface DataBundle {
  entries: SignEntry[];
  templates: PhraseTemplate[];
  sources: SourceRecord[];
  /** Where verified content came from: static files only, or static + Supabase. */
  origin: "static" | "static+supabase";
  notice?: string;
}

type Fetch = (url: string) => Promise<{ ok: boolean; status: number; json(): Promise<unknown> }>;

/** Row shape of public.dictionary_entries (see supabase/schema.sql). */
export interface EntryRow {
  id: string;
  phrase: string;
  aliases: string[] | null;
  gloss: string | null;
  meaning: string;
  context: string | null;
  category: string;
  kind: SignEntry["kind"];
  video_url: string | null;
  thumbnail_url: string | null;
  signer_name: string | null;
  signer_consent: boolean | null;
  source_id: string;
  source_url: string | null;
  license_name: string;
  license_url: string | null;
  allows_redistribution: boolean;
  allows_training: boolean;
  permission_ref: string | null;
  attribution: string;
  status: SignEntry["status"];
  verified_by: string | null;
  verified_at: string | null;
  created_at: string;
  variants: SignEntry["variants"] | null;
}

export function rowToEntry(r: EntryRow): SignEntry {
  return sanitizeEntry({
    id: r.id,
    phrase: r.phrase,
    aliases: r.aliases ?? [],
    gloss: r.gloss,
    meaning: r.meaning,
    context: r.context ?? undefined,
    category: r.category,
    kind: r.kind,
    video: r.video_url ? { url: r.video_url, thumbnailUrl: r.thumbnail_url ?? undefined } : undefined,
    signer: r.signer_consent == null ? undefined : { name: r.signer_name ?? undefined, consent: r.signer_consent },
    sourceId: r.source_id,
    sourceUrl: r.source_url ?? undefined,
    license: {
      name: r.license_name,
      url: r.license_url ?? undefined,
      allowsRedistribution: r.allows_redistribution,
      allowsTraining: r.allows_training,
      permissionRef: r.permission_ref ?? undefined,
    },
    attribution: r.attribution,
    status: r.status,
    verifiedBy: r.verified_by ?? undefined,
    verifiedAt: r.verified_at ?? undefined,
    dateAdded: r.created_at?.slice(0, 10) ?? "",
    variants: r.variants ?? [],
  });
}

export function entryToRow(e: SignEntry): Omit<EntryRow, "created_at"> {
  return {
    id: e.id,
    phrase: e.phrase,
    aliases: e.aliases,
    gloss: e.gloss,
    meaning: e.meaning,
    context: e.context ?? null,
    category: e.category,
    kind: e.kind,
    video_url: e.video?.url ?? null,
    thumbnail_url: e.video?.thumbnailUrl ?? null,
    signer_name: e.signer?.consent ? e.signer.name ?? null : null,
    signer_consent: e.signer ? e.signer.consent : null,
    source_id: e.sourceId,
    source_url: e.sourceUrl ?? null,
    license_name: e.license.name,
    license_url: e.license.url ?? null,
    allows_redistribution: e.license.allowsRedistribution,
    allows_training: e.license.allowsTraining,
    permission_ref: e.license.permissionRef ?? null,
    attribution: e.attribution,
    status: e.status,
    verified_by: e.verifiedBy ?? null,
    verified_at: e.verifiedAt ?? null,
    variants: e.variants,
  };
}

/** Merges by id; later lists win. */
export function mergeById<T extends { id: string }>(...lists: T[][]): T[] {
  const m = new Map<string, T>();
  for (const l of lists) for (const x of l) m.set(x.id, x);
  return [...m.values()];
}

export async function loadStatic(fetchFn: Fetch, base = ""): Promise<DataBundle> {
  const get = async (p: string) => {
    const r = await fetchFn(`${base}${p}`);
    if (!r.ok) throw new Error(`${p}: HTTP ${r.status}`);
    return r.json();
  };
  const [d, p, s] = (await Promise.all([get("/data/dictionary.json"), get("/data/phrases.json"), get("/data/sources.json")])) as [
    { entries: SignEntry[]; notice?: string },
    { templates: PhraseTemplate[] },
    { sources: SourceRecord[] },
  ];
  return {
    entries: (d.entries ?? []).map(sanitizeEntry),
    templates: p.templates ?? [],
    sources: s.sources ?? [],
    origin: "static",
    notice: d.notice,
  };
}
