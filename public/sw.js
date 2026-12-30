// Service worker for the installable admin app. It only runs on /admin pages. Kept deliberately small.
//
// It stores only files that never change once published: the hashed scripts, styles and fonts in
// /_next/static, and the app icons. Admin pages are never stored, so what they show is always live
// and nothing private is kept on the phone. If a page cannot load offline, a plain offline page is shown.
//
// Left completely alone: other sites (photos and videos on R2, Supabase), anything that is not a GET
// (saving, uploads, sign-in), and /api, /auth, /media and /videos.
//
// An earlier version ran on the whole shop. A copy of it still on a phone updates to this file
// and, seeing it is not limited to /admin, removes itself.
// Change VERSION to clear what older versions stored.

const VERSION = "v2";
const CACHE = `owalesman-${VERSION}`;
const OFFLINE = "/offline.html";
const PRECACHE = [OFFLINE, "/icons/icon-192.png", "/icons/icon-512.png", "/icons/maskable-512.png"];
const SKIP = ["/api", "/auth", "/media", "/videos"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(PRECACHE.map((url) => new Request(url, { cache: "reload" }))))
      .then(() => self.skipWaiting()),
  );
});

const STRAY = !new URL(self.registration.scope).pathname.startsWith("/admin");

self.addEventListener("activate", (event) => {
  if (STRAY) {
    event.waitUntil(caches.keys().then((keys) => Promise.all(keys.map((key) => caches.delete(key)))).then(() => self.registration.unregister()));
    return;
  }
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key.startsWith("owalesman-") && key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  if (STRAY) return;
  const request = event.request;
  if (request.method !== "GET" || request.headers.has("range")) return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (SKIP.some((path) => url.pathname === path || url.pathname.startsWith(`${path}/`))) return;

  // Full page loads: always from the network. The offline page only if the network fails.
  if (request.mode === "navigate") {
    event.respondWith(fetch(request).catch(() => caches.match(OFFLINE).then((page) => page || Response.error())));
    return;
  }

  // Hashed build files and icons: their content never changes at the same address.
  if (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/icons/")) {
    event.respondWith(fromCacheOrNetwork(request));
  }
  // Everything else (data for in-app navigation, photos, the manifest) goes to the network as normal.
});

async function fromCacheOrNetwork(request) {
  const cache = await caches.open(CACHE);
  const hit = await cache.match(request);
  if (hit) return hit;
  const response = await fetch(request);
  if (response.ok && response.type === "basic") cache.put(request, response.clone());
  return response;
}
