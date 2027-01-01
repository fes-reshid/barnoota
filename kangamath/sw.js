// Keeps KangaMath working with no internet: newest files when online, saved copies when not.
const CACHE = 'kangamath-v6';
const FILES = ['./', 'style.css', 'manifest.webmanifest', 'fonts/baloo-2.woff2', 'icons/icon-192.png', 'icons/icon-180.png', 'icons/icon-512.png',
  ...['rest', 'cheer', 'wave-body', 'wave-arm', 'sit', 'leap', 'bushhat', 'cap', 'crown', 'round', 'star', 'bandana', 'scarf', 'boots', 'cape', 'cape-wave', 'cape-cheer', 'joey', 'joey-wave', 'joey-cheer', 'kid-leap', 'kid-sit', 'kid-up', 'kid-side'].map(f => `img/${f}.webp`),
  ...['art', 'say', 'sound', 'splash', 'figs', 'topics', 'naplan', 'reader-weights', 'reader', 'pad', 'map', 'app'].map(f => `js/${f}.js`)];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('kangamath-') && k !== CACHE && k !== 'kangamath-sound').map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET' || !r.url.startsWith(self.registration.scope) || r.url.includes('/sound/')) return;      // sound.js keeps the recordings itself
  e.respondWith(fetch(r).then(res => { if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(r, copy)); } return res; })
    .catch(async () => await caches.match(r, { ignoreSearch:true }) || (r.mode === 'navigate' ? caches.match('./') : Response.error())));
});
