// the service worker lets the app open like a normal app and still show something with no internet
// change the number when this file changes so phones drop the old saved files
const CACHE = 'cashcrumb-v1';
const START_FILES = ['/', '/offline.html', '/icon-192.png', '/favicon.png'];

self.addEventListener('install', (event) => {
    event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(START_FILES)));
    self.skipWaiting();
});

// clears out saved files from older versions
self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys()
            .then((names) => Promise.all(names.filter((name) => name !== CACHE).map((name) => caches.delete(name))))
            .then(() => self.clients.claim())
    );
});

self.addEventListener('fetch', (event) => {
    const request = event.request;
    if (request.method !== 'GET') return;
    const url = new URL(request.url);

    // api calls always go to the server, food and waste data is never saved on the phone
    if (url.origin === location.origin && url.pathname.startsWith('/api/')) return;

    // opening a page, try the internet first so a new version shows straight away
    // with no internet use the saved app, and if that is missing the offline page
    if (request.mode === 'navigate') {
        event.respondWith(
            fetch(request)
                .then((response) => {
                    if (response.ok) {
                        const copy = response.clone();
                        caches.open(CACHE).then((cache) => cache.put('/', copy));
                    }
                    return response;
                })
                .catch(() => caches.match('/').then((saved) => saved || caches.match('/offline.html')))
        );
        return;
    }

    // the built js and css have a new name every build, so a saved copy is always right
    // the font from google is saved the same way so the app looks the same offline
    const isBuilt = url.origin === location.origin && (url.pathname.startsWith('/assets/') || url.pathname.endsWith('.png'));
    const isFont = url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com';
    if (isBuilt || isFont) {
        event.respondWith(
            caches.match(request).then((saved) => saved || fetch(request).then((response) => {
                if (response.ok || response.type === 'opaque') {
                    const copy = response.clone();
                    caches.open(CACHE).then((cache) => cache.put(request, copy));
                }
                return response;
            }))
        );
    }
});
