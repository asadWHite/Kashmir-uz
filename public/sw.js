/* KASHMIR DECOR service worker.
 * Network-first for public pages (so content is always fresh), cache-first for
 * static assets (images/fonts/styles) for fast, offline-friendly loads.
 */
const CACHE = "kashmir-v4";

self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)));
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;

  const url = new URL(req.url);

  // Never cache admin pages or API routes.
  if (url.pathname === "/concierge" || url.pathname.startsWith("/admin") || url.pathname.startsWith("/api")) {
    return;
  }

  // SEO endpoints must always reflect the current deployment/content.
  if (url.pathname === "/sitemap.xml" || url.pathname === "/robots.txt") {
    event.respondWith(fetch(req, { cache: "no-store" }));
    return;
  }

  // Navigation requests: always try the network first, fall back to cache.
  if (req.mode === "navigate") {
    event.respondWith(
      (async () => {
        try {
          const res = await fetch(req);
          const cache = await caches.open(CACHE);
          cache.put(req, res.clone());
          return res;
        } catch {
          const cached = await caches.match(req);
          return cached || (await caches.match("/")) || Response.error();
        }
      })(),
    );
    return;
  }

  // Same-origin static assets: cache-first.
  if (
    url.origin === self.location.origin &&
    /\.(png|jpe?g|webp|svg|ico|woff2?|css|js)$/.test(url.pathname)
  ) {
    event.respondWith(
      (async () => {
        const cached = await caches.match(req);
        if (cached) return cached;
        try {
          const res = await fetch(req);
          const cache = await caches.open(CACHE);
          cache.put(req, res.clone());
          return res;
        } catch {
          return cached || Response.error();
        }
      })(),
    );
  }
});
