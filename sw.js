// Scoped to the game directory. Leave caches of other sites on this origin alone.
const prefix = 'pass-the-sky:' + self.registration.scope + ':';
const version = prefix + "a49eda1204dd91";
const paths = ["./index.html","./public/mark.svg","./public/fonts/Barlow-OFL.txt","./public/fonts/Jakarta-OFL.txt","./public/fonts/deck.woff2","./public/fonts/flight.woff2","./src/art.js","./src/course.js","./src/flight.js","./src/scene.js","./src/clip.js","./src/main.css","./src/main.js","./LICENSE"];
const known = new Set(paths.map(p => new URL(p, self.registration.scope).href));
self.addEventListener('install', event => {
  event.waitUntil(caches.open(version).then(cache => cache.addAll(paths)));
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const name of await caches.keys()) if (name.startsWith(prefix) && name !== version) await caches.delete(name);
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;
  url.search = '';
  if (url.href === self.registration.scope) url.pathname += 'index.html';
  if (!known.has(url.href)) return;
  event.respondWith(caches.open(version).then(cache => cache.match(url.href)).then(found => found || fetch(event.request)));
});
