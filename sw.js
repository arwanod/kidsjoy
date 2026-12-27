// Mode offline. Naikkan VERSION setiap kali ada file yang berubah,
// supaya iPad mengunduh satu set file baru yang lengkap dan cocok satu sama lain.
const VERSION = 'kidsjoy-4';
const VOICE = 'kidsjoy-suara'; // paket suara besar: tidak diunduh ulang bila isinya sama
const GAMES = ['tracing', 'shapes', 'dots', 'coloring', 'maze', 'jigsaw', 'canvas', 'letters', 'counting', 'balloons', 'memory'];
const FILES = [
  './', 'index.html', 'manifest.webmanifest', 'assets/suara/index.json', 'assets/icon-180.png', 'assets/icon-192.png', 'assets/icon-512.png',
  ...['app.js', 'audio.js', 'config.js', 'dino.js', 'home.js', 'i18n.js', 'phrases.js', 'scenes.js', 'stage3d.js', 'store.js', 'style.css', 'trace.css', 'trace.js', 'ui.js', 'words.js',
    'vendor/three.module.min.js', 'vendor/three.core.min.js'].map((f) => `shared/${f}`),
  'games/registry.js', 'games/tracing/strokes.js', 'games/counting/fruit.js', 'games/shapes/shapes.js', 'games/dots/pictures.js', 'games/jigsaw/photos.js',
  ...GAMES.flatMap((g) => ['game.js', 'style.css', 'thumb.svg'].map((f) => `games/${g}/${f}`)),
];

async function voiceUrls() {
  const res = await (await caches.open(VERSION)).match('assets/suara/index.json');
  return Object.values(await res.json()).map((p) => new URL(`assets/suara/${p.file}`, self.registration.scope).href);
}
async function getVoice(url) {
  const cache = await caches.open(VOICE);
  const hit = await cache.match(url);
  if (hit) return hit;
  const res = await fetch(url);
  if (res.ok) await cache.put(url, res.clone());
  return res;
}

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const cache = await caches.open(VERSION);
    await cache.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })));
    // Gagal mengunduh suara tidak membatalkan pemasangan: suara bawaan jadi cadangan.
    await Promise.all((await voiceUrls()).map(getVoice)).catch(() => {});
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k.startsWith('kidsjoy-') && k !== VERSION && k !== VOICE).map((k) => caches.delete(k)));
    const current = await voiceUrls();
    const voice = await caches.open(VOICE);
    await Promise.all((await voice.keys()).filter((r) => !current.includes(r.url)).map((r) => voice.delete(r)));
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  if (url.pathname.endsWith('.bin')) e.respondWith(getVoice(url.href));
  else e.respondWith(caches.open(VERSION).then((c) => c.match(e.request, { ignoreSearch: true })).then((hit) => hit || fetch(e.request)));
});
