const CACHE_NAME = "satyanands-v2";

const ASSETS_TO_CACHE = [
  "./",
  "./index.html",
  "./manifest.json",
  "./product.js",
  "./logo.png",
  "./images/raksha-thread.png",
  "./images/milk-barfi.jpg",
  "./images/ladoo.jpg",
  "./images/gulab-jamun.jpg"
];

// Install service worker and cache website files
self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(async cache => {
      await Promise.all(
        ASSETS_TO_CACHE.map(async asset => {
          try {
            await cache.add(asset);
          } catch (error) {
            console.warn("Could not cache:", asset);
          }
        })
      );
    })
  );

  self.skipWaiting();
});

// Remove old caches
self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys().then(cacheNames => {
      return Promise.all(
        cacheNames
          .filter(name => name.startsWith("satyanands-") && name !== CACHE_NAME)
          .map(name => caches.delete(name))
      );
    })
  );

  self.clients.claim();
});

// Handle website requests
self.addEventListener("fetch", event => {
  const request = event.request;

  // Only handle GET requests
  if (request.method !== "GET") return;

  const url = new URL(request.url);

  // Never cache Firebase or external requests
  if (
    url.origin !== self.location.origin ||
    url.pathname.includes("/firestore/") ||
    url.pathname.includes("/identitytoolkit/") ||
    url.pathname.includes("/securetoken/")
  ) {
    return;
  }

  // Cache-first for website files
  event.respondWith(
    caches.match(request).then(cachedResponse => {
      if (cachedResponse) {
        return cachedResponse;
      }

      return fetch(request)
        .then(networkResponse => {
          if (
            networkResponse &&
            networkResponse.status === 200 &&
            networkResponse.type === "basic"
          ) {
            const responseCopy = networkResponse.clone();

            caches.open(CACHE_NAME).then(cache => {
              cache.put(request, responseCopy);
            });
          }

          return networkResponse;
        })
        .catch(() => {
          // Show saved homepage if navigation fails
          if (request.mode === "navigate") {
            return caches.match("./index.html");
          }

          return new Response("You are offline. Please reconnect to the internet.", {
            status: 503,
            headers: { "Content-Type": "text/plain" }
          });
        });
    })
  );

});
