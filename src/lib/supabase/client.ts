"use client";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { HistoryItem } from "@/lib/storage/history";

export function isSupabaseConfigured(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
}

let client: Promise<SupabaseClient> | null = null;

/** Returns null when Supabase is not configured — the app then works fully offline/local. */
export function getSupabase(): Promise<SupabaseClient> | null {
  if (!isSupabaseConfigured()) return null;
  client ??= import("@supabase/supabase-js").then(({ createClient }) =>
    createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
      auth: { persistSession: true },
    }),
  );
  return client;
}

/**
 * Sync one history item. Uses Supabase anonymous sign-in; Row Level Security
 * (supabase/schema.sql) restricts every row to its owner (auth.uid()).
 */
export async function syncHistoryItem(item: HistoryItem): Promise<{ ok: boolean; error?: string }> {
  const p = getSupabase();
  if (!p) return { ok: false, error: "Supabase sozlanmagan" };
  try {
    const sb = await p;
    const { data } = await sb.auth.getSession();
    if (!data.session) {
      const { error } = await sb.auth.signInAnonymously();
      if (error) return { ok: false, error: error.message };
    }
    const { error } = await sb.from("translation_history").insert({
      client_id: item.id,
      kind: item.kind,
      input: item.input,
      output: item.output,
      engine: item.engine,
      created_at: item.createdAt,
    });
    return error ? { ok: false, error: error.message } : { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) };
  }
}
