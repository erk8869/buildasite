/* Local Edition — offline app-shell service worker.
 * Bump CACHE_NAME when any precached app file changes.
 */
const CACHE_PREFIX = "local-edition-shell-";
const CACHE_NAME = `${CACHE_PREFIX}v4`;
const PRECACHE_PATHS = [
  "./index.html",
  "./manifest.webmanifest",
  "./styles/app.css",
  "./styles/themes.css",
  "./styles/preview.css",
  "./js/app.js",
  "./js/state.js",
  "./js/storage.js",
  "./business/validation.js",
  "./business/archetypes.js",
  "./business/categories.js",
  "./engine/story-engine.js",
  "./engine/theme-engine.js",
  "./engine/content-engine.js",
  "./engine/project-engine.js",
  "./templates/industrial.js",
  "./templates/minimal.js",
  "./templates/comfort.js",
  "./export/html-export.js",
  "./export/zip-export.js",
  "./export/project-export.js",
  "./ui/editor.js",
  "./ui/preview.js",
  "./ui/forms.js",
  "./ui/modal.js",
  "./vendor/jszip.min.js",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-maskable-512.png",
  "./icons/apple-touch-icon.png",
];

function scopeUrl(path) {
  return new URL(path, self.registration.scope).href;
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      const requests = PRECACHE_PATHS.map((path) => new Request(scopeUrl(path), { cache: "reload" }));
      await cache.addAll(requests);
      await self.skipWaiting();
    })()
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      );
      await self.clients.claim();
    })()
  );
});

async function handleNavigation(request) {
  try {
    return await fetch(request);
  } catch {
    const cache = await caches.open(CACHE_NAME);
    const cached = await cache.match(scopeUrl("./index.html"));
    return cached || Response.error();
  }
}

async function handleAsset(request) {
  const cache = await caches.open(CACHE_NAME);
  const cached = await cache.match(request, { ignoreSearch: true });
  if (cached) return cached;
  const response = await fetch(request);
  if (response && response.ok && response.type === "basic") {
    cache.put(request, response.clone());
  }
  return response;
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.endsWith("/sw.js")) return;

  if (request.mode === "navigate") {
    event.respondWith(handleNavigation(request));
    return;
  }
  event.respondWith(handleAsset(request));
});
