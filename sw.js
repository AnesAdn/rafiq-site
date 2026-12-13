"use strict";

const CACHE_NAME = "rafiq-site-static-v5";
const CORE_FILES = [
  "./",
  "./index.html",
  "./offline.html",
  "./404.html",
  "./manifest.webmanifest",
  "./features.html",
  "./guide.html",
  "./screenshots.html",
  "./download.html",
  "./help.html",
  "./contact.html",
  "./privacy.html",
  "./terms.html",
  "./assets/site.css",
  "./assets/site.js",
  "./assets/logo.svg",
  "./assets/home.jpg",
  "./assets/quran.jpg",
  "./assets/screen-a.jpg",
  "./assets/screen-d.jpg",
  "./assets/tasbih.jpg",
  "./assets/pwa-icon-192.png",
  "./assets/pwa-icon-512.png"
];

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(CORE_FILES))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys.filter(key => key.startsWith("rafiq-site-") && key !== CACHE_NAME)
          .map(key => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  // Never cache the large promotional video.
  if (url.pathname.endsWith(".mp4")) return;

  if (request.mode === "navigate") {
    event.respondWith((async () => {
      try {
        const fresh = await fetch(request);
        if (fresh && fresh.ok) {
          const cache = await caches.open(CACHE_NAME);
          cache.put(request, fresh.clone());
        }
        return fresh;
      } catch (_) {
        const cached = await caches.match(request, { ignoreSearch: true });
        return cached || caches.match("./offline.html") || caches.match("./index.html");
      }
    })());
    return;
  }

  if (["style", "script", "image", "font"].includes(request.destination)) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      const cached = await cache.match(request);
      const network = fetch(request).then(response => {
        if (response && response.ok) cache.put(request, response.clone());
        return response;
      }).catch(() => cached);
      return cached || network;
    })());
  }
});
