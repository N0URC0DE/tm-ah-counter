// Offline support. The app shell is cached on install; after that every
// request tries the network first, so a deploy shows up on the next visit,
// and falls back to the cache when offline or when the network is too slow
// (meeting-room Wi-Fi), refreshing the cache in the background.
const CACHE = 'ah-counter-v1';
const SHELL = [
    './',
    'index.html',
    'styles.css',
    'app.js',
    'i18n.js',
    'theme.js',
    'tour.js',
    'briefing.js',
    'manifest.webmanifest',
    'icons/icon-192.png',
    'icons/icon-512.png',
    'icons/icon-maskable-512.png',
    'icons/apple-touch-icon.png',
];
const NETWORK_TIMEOUT_MS = 3000;

self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE)
            .then((cache) => cache.addAll(SHELL))
            .then(() => self.skipWaiting())
    );
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys()
            .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
            .then(() => self.clients.claim())
    );
});

// One cache entry per file: the ?v= cache-busting query is not part of the key
function cacheKey(url) {
    const key = new URL(url, self.location.href);
    key.search = '';
    return key.href;
}

function fetchAndCache(request) {
    return fetch(request).then(async (response) => {
        if (response.ok) {
            const cache = await caches.open(CACHE);
            await cache.put(cacheKey(request.url), response.clone());
        }
        return response;
    });
}

async function respond(request, network) {
    const timeout = new Promise((resolve) => setTimeout(resolve, NETWORK_TIMEOUT_MS));
    try {
        const response = await Promise.race([network, timeout]);
        if (response) return response;
    } catch (error) {
        // Offline: fall through to the cache
    }

    const cache = await caches.open(CACHE);
    const cached = await cache.match(cacheKey(request.url))
        || (request.mode === 'navigate' && await cache.match(cacheKey(self.registration.scope)));
    // Nothing cached yet: keep waiting on the network after all
    return cached || network;
}

self.addEventListener('fetch', (event) => {
    const { request } = event;
    if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;

    const network = fetchAndCache(request);
    // Keep the worker alive so a slow response still refreshes the cache
    event.waitUntil(network.catch(() => {}));
    event.respondWith(respond(request, network));
});
