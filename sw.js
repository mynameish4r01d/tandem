// Tandem service worker: precache the app shell so the demo works offline.
// Bump CACHE when changing the precached file list.
const CACHE = 'tandem-v8';
const FILES = [
    './',
    'index.html',
    'tandem-mascot.js',
    'app.js',
    'auth.js',
    'styles.css',
    'manifest.json',
    'icon.svg',
    'favicon.svg',
];

self.addEventListener('install', e => {
    e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)));
    self.skipWaiting();
});

self.addEventListener('activate', e => {
    e.waitUntil(
        caches
            .keys()
            .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
            .then(() => self.clients.claim()),
    );
});

self.addEventListener('fetch', e => {
    const req = e.request;
    const url = new URL(req.url);
    if (req.method !== 'GET' || url.origin !== location.origin) return;

    // Media: cache-first (video requests are often Range requests, which can't be cached).
    if (url.pathname.includes('/assets/')) {
        e.respondWith(
            caches.match(req, { ignoreSearch: true }).then(hit => hit || fetch(req)),
        );
        return;
    }

    // App files: network-first, fall back to cache when offline.
    e.respondWith(
        fetch(req)
            .then(res => {
                if (res.ok && res.status === 200) {
                    const copy = res.clone();
                    caches.open(CACHE).then(c => c.put(req, copy));
                }
                return res;
            })
            .catch(() =>
                caches.match(req).then(hit => hit || (req.mode === 'navigate' ? caches.match('index.html') : Response.error())),
            ),
    );
});
