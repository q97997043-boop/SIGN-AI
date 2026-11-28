"use client";
/** Opt-in offline storage of verified, redistributable clips (Cache Storage). */
export const CLIP_CACHE = "signai-clips-v1";

export function clipCacheSupported() {
  return typeof window !== "undefined" && "caches" in window;
}

export async function isClipCached(url: string): Promise<boolean> {
  if (!clipCacheSupported()) return false;
  const c = await caches.open(CLIP_CACHE);
  return !!(await c.match(url));
}

export async function cacheClip(url: string): Promise<void> {
  const c = await caches.open(CLIP_CACHE);
  const r = await fetch(url, { mode: "cors" }).catch(() => fetch(url));
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  await c.put(url, r);
}

export async function clearClipCache(): Promise<void> {
  if (clipCacheSupported()) await caches.delete(CLIP_CACHE);
}
