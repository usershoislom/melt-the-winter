// Keeps the whole game on the device. build.py fills in the version and the list of files.
const VERSION = 'bfa452675704', FILES = ["./", "art.js", "family.js", "font.css", "game.js", "home.html", "home/game.js", "home/land.js", "home/models.js", "home/sounds.js", "home/tasks.js", "home/text.js", "home/ui.js", "home/world.js", "icon-180.png", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "icons.js", "isles.js", "land.js", "life.js", "manifest.webmanifest", "math.js", "models.js", "photo.js", "play.js", "props.js", "quiz-voice.js", "quiz.js", "sea.js", "shell.js", "sound.js", "sounds.js", "text-es.js", "text-family.js", "text-fr.js", "text-names.js", "text-pt.js", "text-voice.js", "text.js", "three.global.js", "ui.js", "voice-tasks.js", "voice-words.js", "voice.js", "voice/LICENSE.txt", "voice/NOTICE.md", "voice/worker.js", "welcome.js", "world.js"];
const BOX = 'melt-files-' + VERSION;
self.addEventListener('install', e => e.waitUntil(caches.open(BOX).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(all => Promise.all(all.filter(k => k.startsWith('melt-files-') && k !== BOX).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  e.respondWith(caches.open(BOX).then(c => c.match(e.request.mode === 'navigate' && !url.pathname.endsWith('/home.html') ? './' : e.request, { ignoreSearch: true })).then(hit => hit || fetch(e.request)));
});
