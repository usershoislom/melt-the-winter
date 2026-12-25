// Keeps the whole game on the device. build.py fills in the version and the list of files.
const VERSION = '6fac98dadd59', FILES = ["./", "autumn.js", "font.css", "game.js", "icon-180.png", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "isles.js", "kit.js", "manifest.webmanifest", "math.js", "shell.js", "text-es.js", "text-fr.js", "text-pt.js", "text.js", "three.global.js", "worlds.js"];
const BOX = 'melt-files-' + VERSION;
self.addEventListener('install', e => e.waitUntil(caches.open(BOX).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(all => Promise.all(all.filter(k => k.startsWith('melt-files-') && k !== BOX).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  e.respondWith(caches.open(BOX).then(c => c.match(e.request.mode === 'navigate' ? './' : e.request, { ignoreSearch: true })).then(hit => hit || fetch(e.request)));
});
