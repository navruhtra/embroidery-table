// The Embroidery Table offline: a small service worker scoped to the page's own folder (/embroidery-table/ on the
// site; /embroidery-table/src/ when served from the source). Network first, so an online page is always the
// latest; every file fetched is kept, and offline the kept copy is served (the page itself for any navigation).
// The page's core is fetched at install; once the worker runs, the page sends it every file it has loaded
// (the engine modules, the stylesheet, the sample), so the list here never goes stale as files are added.
const CACHE = "embtable-v1";
const CORE = ["./", "./index.html", "./page.js", "./page.css", "./worker.js", "./art.js", "./theme.js", "./project.js", "./manifest.webmanifest", "./assets/brand/favicon.svg", "./samples/logo.svg"];

self.addEventListener("install", (e) => {
  // a core file that can't be fetched now is left for the page to send later; install still succeeds
  e.waitUntil(caches.open(CACHE).then((c) => Promise.all(CORE.map((u) => c.add(u).catch(() => null)))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith("embtable-") && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

const sameOrigin = (u) => { try { return new URL(u, self.location.href).origin === self.location.origin; } catch { return false; } };
/** The files the page has loaded, kept (same origin only). */
self.addEventListener("message", (e) => {
  const urls = Array.isArray(e.data?.cache) ? e.data.cache.filter((u) => typeof u === "string" && sameOrigin(u)) : [];
  if (urls.length) e.waitUntil(caches.open(CACHE).then((c) => Promise.all(urls.map((u) => c.add(u).catch(() => null)))));
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET" || !sameOrigin(req.url)) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const res = await fetch(req);
      if (res.ok && res.type === "basic") cache.put(req, res.clone()).catch(() => null);
      return res;
    } catch (err) {
      const hit = await cache.match(req, { ignoreSearch: true });
      if (hit) return hit;
      if (req.mode === "navigate") { const page = (await cache.match("./index.html")) ?? (await cache.match("./")); if (page) return page; }
      throw err;
    }
  })());
});
