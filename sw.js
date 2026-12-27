// Mode offline. Naikkan VERSION setiap kali ada file yang berubah,
// supaya iPad mengunduh satu set file baru yang lengkap dan cocok satu sama lain.
const VERSION = 'kidsjoy-1';
const GAMES = ['tracing', 'letters', 'canvas', 'counting', 'memory', 'balloons'];
const FILES = [
  './', 'index.html', 'manifest.webmanifest', 'assets/icon-180.png', 'assets/icon-192.png', 'assets/icon-512.png',
  ...['app.js', 'audio.js', 'config.js', 'dino.js', 'home.js', 'i18n.js', 'stage3d.js', 'store.js', 'style.css', 'ui.js', 'words.js',
    'vendor/three.module.min.js', 'vendor/three.core.min.js'].map((f) => `shared/${f}`),
  'games/registry.js', 'games/tracing/strokes.js', 'games/counting/fruit.js',
  ...GAMES.flatMap((g) => ['game.js', 'style.css', 'thumb.svg'].map((f) => `games/${g}/${f}`)),
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION)
    .then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' }))))
    .then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k.startsWith('kidsjoy-') && k !== VERSION).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then((hit) => hit || fetch(e.request)));
});
