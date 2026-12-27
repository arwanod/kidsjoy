// Mode offline. Naikkan VERSION setiap kali ada file yang berubah,
// supaya iPad mengunduh satu set file baru yang lengkap dan cocok satu sama lain.
const VERSION = 'kidsjoy-5';
const MEDIA = 'kidsjoy-suara'; // paket suara dan musik: besar, jadi tidak diunduh ulang bila isinya sama
const GAMES = ['tracing', 'shapes', 'dots', 'coloring', 'maze', 'jigsaw', 'canvas', 'letters', 'counting', 'balloons', 'memory'];
const FILES = [
  './', 'index.html', 'manifest.webmanifest', 'assets/suara/index.json', 'assets/musik/index.json', 'assets/icon-180.png', 'assets/icon-192.png', 'assets/icon-512.png',
  ...['app.js', 'audio.js', 'config.js', 'dino.js', 'home.js', 'i18n.js', 'music.js', 'phrases.js', 'scenes.js', 'stage3d.js', 'store.js', 'style.css', 'trace.css', 'trace.js', 'ui.js', 'words.js',
    'vendor/three.module.min.js', 'vendor/three.core.min.js'].map((f) => `shared/${f}`),
  'games/registry.js', 'games/tracing/strokes.js', 'games/counting/fruit.js', 'games/shapes/shapes.js', 'games/dots/pictures.js', 'games/jigsaw/photos.js',
  ...GAMES.flatMap((g) => ['game.js', 'style.css', 'thumb.svg'].map((f) => `games/${g}/${f}`)),
];

async function mediaUrls() {
  const cache = await caches.open(VERSION);
  const lists = await Promise.all(['suara', 'musik'].map(async (dir) => {
    const res = await cache.match(`assets/${dir}/index.json`);
    return Object.values(await res.json()).map((p) => new URL(`assets/${dir}/${p.file}`, self.registration.scope).href);
  }));
  return lists.flat();
}
async function getMedia(url) {
  const cache = await caches.open(MEDIA);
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
    // Gagal mengunduh suara atau musik tidak membatalkan pemasangan: diunduh lagi saat dipakai.
    await Promise.allSettled((await mediaUrls()).map(getMedia));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k.startsWith('kidsjoy-') && k !== VERSION && k !== MEDIA).map((k) => caches.delete(k)));
    const current = await mediaUrls();
    const media = await caches.open(MEDIA);
    await Promise.all((await media.keys()).filter((r) => !current.includes(r.url)).map((r) => media.delete(r)));
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  if (/\.(bin|mp3)$/.test(url.pathname)) e.respondWith(getMedia(url.href));
  else e.respondWith(caches.open(VERSION).then((c) => c.match(e.request, { ignoreSearch: true })).then((hit) => hit || fetch(e.request)));
});
