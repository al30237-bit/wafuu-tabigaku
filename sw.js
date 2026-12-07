// ============================================================================
// 和風旅學｜sw.js（Cache-First 離線快取策略，支援 GitHub Pages 子路徑）
// ============================================================================

const CACHE_NAME = "wafuu-tabigaku-v4.1.0";

const PRECACHE_ASSETS = [
  "./",
  "./index.html",
  "./manifest.json",
  "./styles/washi-theme.css",
  "./data/japan-spots.js",
  "./data/kana-travel.js",
  "./data/daily-life.js",
  "./js/ruby-utils.js",
  "./js/learning-history.js",
  "./js/speech-engine.js",
  "./js/games-review.js",
  "./js/globe-3d.js",
  "./js/cesium-globe.js",
  "./js/diorama-3d.js",
  "./js/kana-travel.js",
  "./js/app.js",
  "./icons/icon.svg",
  "./icons/icon-192.png",
  "./icons/icon-512.png"
];

const EXTERNAL_CACHE_ALLOWLIST = [
  "cdnjs.cloudflare.com",
  "cdn.jsdelivr.net",
  "fonts.googleapis.com",
  "fonts.gstatic.com"
];

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(PRECACHE_ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(
        keys
          .filter(key => key !== CACHE_NAME)
          .map(key => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", event => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  const isSameOrigin = url.origin === self.location.origin;
  const isAllowedExternal = EXTERNAL_CACHE_ALLOWLIST.some(host => url.hostname.endsWith(host));

  if (!isSameOrigin && !isAllowedExternal) return;

  // Cache-First 策略：優先讀取離線快取，無快取才走網路並寫入快取
  event.respondWith(
    caches.match(request).then(cachedResponse => {
      if (cachedResponse) {
        return cachedResponse;
      }

      return fetch(request)
        .then(networkResponse => {
          if (
            networkResponse &&
            (networkResponse.status === 200 || networkResponse.type === "opaque")
          ) {
            const responseClone = networkResponse.clone();
            caches
              .open(CACHE_NAME)
              .then(cache => cache.put(request, responseClone))
              .catch(() => {});
          }
          return networkResponse;
        })
        .catch(() => {
          // 離線導航時回退至快取的主頁
          if (request.mode === "navigate") {
            return caches.match("./index.html");
          }
          return new Response("", { status: 503, statusText: "Offline" });
        });
    })
  );
});
