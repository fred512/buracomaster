// ===================================
//  Buraco Master — Service Worker
//  Permite funcionamento offline
// ===================================

const CACHE_NAME = 'buraco-master-v1';
const ASSETS = [
    '/',
    '/index.html',
    '/style.css',
    '/app.js',
    '/manifest.json',
    '/icons/icon-192.png',
    '/icons/icon-512.png',
    '/avatares/vovao.png',
    '/avatares/rainha.png',
    '/avatares/jovem.png',
    '/avatares/garota.png',
    '/avatares/vovo.png',
    '/avatares/malandro.png',
    '/avatares/heroi.png',
    '/avatares/heroina.png',
    '/avatares/curinga.png',
    '/avatares/rei.png',
    '/avatares/rainha_cop.png',
    '/avatares/valete.png',
    'https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;600;700;900&display=swap',
];

// Instalar: cachear todos os assets
self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME).then((cache) => {
            return cache.addAll(ASSETS.filter(url => !url.startsWith('http')));
        })
    );
    self.skipWaiting();
});

// Ativar: limpar caches antigos
self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys().then((keys) =>
            Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))
        )
    );
    self.clients.claim();
});

// Fetch: Cache First (offline primeiro)
self.addEventListener('fetch', (event) => {
    if (event.request.method !== 'GET') return;
    event.respondWith(
        caches.match(event.request).then((cached) => {
            return cached || fetch(event.request).then((response) => {
                // Cachear novas respostas dinamicamente
                if (response && response.status === 200 && response.type === 'basic') {
                    const clone = response.clone();
                    caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
                }
                return response;
            });
        }).catch(() => {
            // Fallback offline: retornar index.html
            return caches.match('/index.html');
        })
    );
});
