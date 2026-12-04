/* Service worker template. The build replaces the two placeholders (see vite.config.js). */
"use strict";

importScripts("/offline-core.js");

const CACHE_NAME = "eurogrip-static-__VERSION__";
const PRECACHE = __PRECACHE__;
const THREE_CDN_URL = "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.min.js";
const THREE_CACHE_NAME = "eurogrip-three-r160";

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE_NAME)
    .then((cache) => cache.addAll(PRECACHE))
    .then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys
      .filter((key) => key.startsWith("eurogrip-static-") && key !== CACHE_NAME)
      .map((key) => caches.delete(key))))
    .then(() => self.clients.claim()));
});

async function cacheFirst(request, cacheName) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request, { ignoreVary: true });
  if (cached) return cached;
  const response = await fetch(request);
  if (response.ok) await cache.put(request, response.clone());
  return response;
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.href === THREE_CDN_URL) {
    event.respondWith(cacheFirst(request, THREE_CACHE_NAME));
    return;
  }
  // API responses hold private shop data and are never cached.
  if (url.origin !== self.location.origin || url.pathname.startsWith("/api/")) return;
  if (request.mode === "navigate") {
    event.respondWith(fetch(request).catch(() => caches.match("/index.html")));
    return;
  }
  if (PRECACHE.includes(url.pathname)) event.respondWith(cacheFirst(request, CACHE_NAME));
});

async function syncOutbox() {
  const outcome = await self.EurogripOffline.sync();
  const clients = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
  clients.forEach((client) => client.postMessage({ type: "OUTBOX_UPDATED", sent: outcome.sent, signedOut: outcome.signedOut }));
  if (outcome.retry) throw new Error("Offline requests will be retried when the server is reachable.");
}

self.addEventListener("sync", (event) => {
  if (event.tag === "eurogrip-outbox") event.waitUntil(syncOutbox());
});
