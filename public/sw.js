/* SIGN AI service worker — app shell + dictionary metadata offline.
 * Never caches: /api/*, non-GET requests, camera/microphone data, or media
 * (except clips the user explicitly saved into "signai-clips-v1"). */
const VERSION = "v2.0.0";
const SHELL = `signai-shell-${VERSION}`;
const STATIC = `signai-static-${VERSION}`;
const DATA = `signai-data-${VERSION}`;
const CLIPS = "signai-clips-v1";
const SHELL_URLS = ["/", "/speech-to-sign", "/sign-to-text", "/dictionary", "/learn", "/offline", "/manifest.webmanifest", "/icons/icon-192.png"];
const DATA_URLS = ["/data/dictionary.json", "/data/phrases.json", "/data/sources.json", "/data/lessons.json"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const shell = await caches.open(SHELL);
      await Promise.all(SHELL_URLS.map((u) => shell.add(new Request(u, { cache: "reload" })).catch(() => {})));
      const data = await caches.open(DATA);
      await Promise.all(DATA_URLS.map((u) => data.add(new Request(u, { cache: "reload" })).catch(() => {})));
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keep = new Set([SHELL, STATIC, DATA, CLIPS]);
      for (const k of await caches.keys()) if (k.startsWith("signai-") && !keep.has(k)) await caches.delete(k);
      await self.clients.claim();
    })(),
  );
});

async function networkFirst(req, cacheName, fallbackUrl) {
  const cache = await caches.open(cacheName);
  try {
    const res = await fetch(req);
    if (res.ok && res.type === "basic") cache.put(req, res.clone());
    return res;
  } catch {
    const hit = (await cache.match(req, { ignoreSearch: true })) || (await caches.match(req, { ignoreSearch: true }));
    if (hit) return hit;
    if (fallbackUrl) return (await caches.match(fallbackUrl)) || Response.error();
    return Response.error();
  }
}

async function cacheFirst(req) {
  const hit = await caches.match(req);
  if (hit) return hit;
  const res = await fetch(req);
  if (res.ok) (await caches.open(STATIC)).put(req, res.clone());
  return res;
}

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/api/")) return;

  // Explicitly saved verified clips only.
  if (req.destination === "video" || /\.(mp4|webm|mov)$/i.test(url.pathname)) {
    event.respondWith(
      caches.open(CLIPS).then((c) => c.match(req.url)).then((hit) => hit || fetch(req)),
    );
    return;
  }
  if (req.mode === "navigate") {
    event.respondWith(networkFirst(req, SHELL, "/offline"));
    return;
  }
  if (url.pathname.startsWith("/data/")) {
    event.respondWith(networkFirst(req, DATA));
    return;
  }
  if (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/icons/") || url.pathname.startsWith("/mediapipe/")) {
    event.respondWith(cacheFirst(req));
    return;
  }
  if (url.pathname.startsWith("/_next/")) {
    event.respondWith(networkFirst(req, STATIC));
  }
});
