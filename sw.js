// Keeps the whole game on the phone. `npm run build` rewrites the version line,
// which is what makes installed copies fetch an update.
const VERSION = '02922612c0';
const FILES = ['./', 'index.html', 'style.css', 'manifest.webmanifest', 'fonts/gabarito.woff2',
  'js/main.js', 'js/data.js', 'js/engine.js', 'js/art.js', 'js/view.js', 'js/audio.js', 'js/update.js', 'js/version.js',
  'img/rooms.webp', 'img/turrets.webp', 'img/hull.webp', 'img/boom.webp', 'img/dock.webp', 'img/sky0.webp', 'img/sky1.webp', 'img/sky2.webp', 'img/sky3.webp', 'img/dust.webp', 'img/moss.webp', 'img/ice.webp', 'img/ember.webp', 'img/violet.webp', 'img/home.webp', 'img/station.webp', 'img/hulk.webp', 'img/gate.webp',
  'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png'];
const PREFIX = 'starship-captain-', CACHE = PREFIX + VERSION;

self.addEventListener('install', e => e.waitUntil(
  caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith(PREFIX) && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(c => c.match(e.request, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
