// Offline-Modus: Die Seite kommt bei Verbindung frisch aus dem Netz, sonst aus dem Speicher.
// VERSION erhöhen, wenn sich Schrift oder Symbole ändern.
const VERSION = 'lernlandkarte-v1';
const FILES = ['./', 'manifest.webmanifest', 'fonts/figtree.woff2', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('lernlandkarte-') && k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

async function page(event) {
  const cache = await caches.open(VERSION);
  const saved = await cache.match('./');
  const fresh = fetch(event.request).then(async r => {
    if (r.ok) await cache.put('./', r.clone());
    return r;
  });
  event.waitUntil(fresh.catch(() => {}));
  if (!saved) return fresh;
  // Bei langsamem Netz nach 3 Sekunden die gespeicherte Fassung zeigen.
  const slow = new Promise(done => setTimeout(done, 3000, saved));
  return Promise.race([fresh.then(r => r.ok ? r : saved, () => saved), slow]);
}

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  const scope = new URL(self.registration.scope).pathname;
  if (e.request.mode === 'navigate') {
    if (url.pathname === scope || url.pathname === scope + 'index.html') e.respondWith(page(e));
    return;
  }
  e.respondWith(caches.open(VERSION).then(c => c.match(e.request)).then(hit => hit || fetch(e.request)));
});
