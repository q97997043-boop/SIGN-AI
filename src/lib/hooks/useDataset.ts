"use client";
import { useEffect, useState } from "react";
import { loadStatic, mergeById, rowToEntry, type DataBundle, type EntryRow } from "@/lib/dictionary/repository";
import type { PhraseTemplate } from "@/lib/dictionary/types";
import { getSupabase } from "@/lib/supabase/client";

let cache: Promise<DataBundle> | null = null;

interface TemplateRow {
  id: string;
  patterns: string[];
  gloss_sequence: string[];
  phrase_entry_id: string | null;
  status: PhraseTemplate["status"];
  verified_by: string | null;
  verified_at: string | null;
  notes: string | null;
}

async function load(): Promise<DataBundle> {
  const base = await loadStatic((u) => fetch(u, { cache: "no-cache" }));
  const sb = getSupabase();
  if (!sb) return base;
  try {
    const client = await sb;
    const [e, t] = await Promise.all([
      client.from("dictionary_entries").select("*").eq("status", "verified"),
      client.from("phrase_templates").select("*").eq("status", "verified"),
    ]);
    if (e.error || t.error) throw e.error ?? t.error;
    const remoteEntries = ((e.data ?? []) as EntryRow[]).map(rowToEntry);
    const remoteTemplates: PhraseTemplate[] = ((t.data ?? []) as TemplateRow[]).map((r) => ({
      id: r.id,
      patterns: r.patterns,
      glossSequence: r.gloss_sequence,
      phraseEntryId: r.phrase_entry_id ?? undefined,
      status: r.status,
      verifiedBy: r.verified_by ?? undefined,
      verifiedAt: r.verified_at ?? undefined,
      notes: r.notes ?? undefined,
    }));
    return {
      ...base,
      entries: mergeById(base.entries, remoteEntries),
      templates: mergeById(base.templates, remoteTemplates),
      origin: "static+supabase",
    };
  } catch {
    return { ...base, notice: `${base.notice ?? ""} Supabase maʼlumotlarini yuklab boʻlmadi — faqat mahalliy maʼlumotlar.`.trim() };
  }
}

export function reloadDataset() {
  cache = null;
}

export function useDataset() {
  const [state, setState] = useState<{ data: DataBundle | null; error: string | null }>({ data: null, error: null });
  useEffect(() => {
    let alive = true;
    cache ??= load();
    cache.then(
      (data) => alive && setState({ data, error: null }),
      (e: Error) => {
        cache = null;
        if (alive) setState({ data: null, error: e.message });
      },
    );
    const onOnline = () => {
      reloadDataset();
      cache = load();
      cache.then((data) => alive && setState({ data, error: null })).catch(() => {});
    };
    window.addEventListener("online", onOnline);
    return () => {
      alive = false;
      window.removeEventListener("online", onOnline);
    };
  }, []);
  return state;
}
