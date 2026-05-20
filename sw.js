const CACHE_NAME = 'math-master-v1';
const ASSETS = [
    './',
    './index.html',
    './js/app.js',
    './css/reset.css',
    './css/variables.css',
    './css/header.css',
    './css/grid.css',
    './css/cards.css',
    './css/actions.css',
    './css/modals.css',
    './css/buttons.css',
    './css/customizer.css',
    './css/math-app.css',
    'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.0.0/css/all.min.css'
];

self.addEventListener('install', (e) => {
    e.waitUntil(
        caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS))
    );
});

self.addEventListener('fetch', (e) => {
    e.respondWith(
        caches.match(e.request).then((res) => res || fetch(e.request))
    );
});
