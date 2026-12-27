// Без интернета: всё своё лежит в кэше. Карты и погода идут из сети.
const C = 'tutin-16';
const SHELL = ['app.html', 'base.css', 'app.css', 'app.js', 'words.js', 'brain.js', 'brain-worker.js', 'judge.js', 'plume.js', 'exif.js', 'kit.css', 'words2.js', 'words3.js', 'words4.js', 'airview.js', 'door.js', 'dots.js', 'depth.js', 'img/c4.webp', 'img/c3.webp', 'paper.js', 'scan.js', 'wind.js', 'case.js', 'img/pan.webp', 'examples/3d8add9759.webp', 'cloud.js', 'eyes.js', 'slash.js', 'live.js', 'deck.js', 'story.js', 'cities.js', 'img/paper.webp', 'examples/game.json', 'air.js', 'store.js', 'icon.svg', 'vendor/leaflet.css', 'vendor/leaflet-src.esm.js', 'img/s1.webp', 'img/s2.webp', 'img/s4.webp', 'examples/list.json', ...['onest', 'flex'].flatMap((f) => ['latin', 'cyrillic', 'cyrillic-ext'].map((x) => `vendor/fonts/${f === 'onest' ? 'onest' : 'roboto-flex'}-${x}-${f === 'onest' ? 'wght' : 'wdth'}-normal.woff2`))];
self.addEventListener('install', (e) => e.waitUntil((async () => {
  const k = await caches.open(C), all = (l) => Promise.all(l.map((u) => k.add(u).catch(() => {})));
  await all(SHELL); const ex = await fetch('examples/list.json').then((r) => r.json()).catch(() => []); await all(ex.map((x) => `examples/${x.id}.webp`)); return self.skipWaiting();
})()));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x.startsWith('tutin-') && x !== C).map((x) => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/api/')) return;
  if (e.request.headers.has('range')) return;
  const big = /\.(onnx|wasm|woff2|webp)$/.test(u.pathname), net = () => fetch(e.request).then((r) => { if (r.ok) { const c = r.clone(); e.waitUntil(caches.open(C).then((k) => k.put(e.request, c))); } return r; });
  e.respondWith(big ? caches.match(e.request).then((r) => r || net()) : net().catch(() => caches.match(e.request, { ignoreSearch: true }).then((r) => r || Response.error())));
});
