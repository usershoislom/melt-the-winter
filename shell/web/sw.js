// Keeps the game on the device. Nothing is downloaded here while the game starts: what the page loads is kept as it comes, and the page
// says when the rest can follow. Files in f/ carry a mark of their contents in the name, so a kept one is always right, also in the next version.
const BOX = 'melt-files', here = f => new URL(f, self.registration.scope).href;
self.addEventListener('install', () => self.skipWaiting());
// Up to version 1.8 every release kept a copy of its own, and a page opened from it would still be the old one: it is opened anew, once.
self.addEventListener('activate', e => e.waitUntil((async () => {
  const old = (await caches.keys()).filter(k => k.startsWith('melt-files-')); await Promise.all([...old, 'melt-voice-1'].map(k => caches.delete(k))); await self.clients.claim();
  if (old.length) for (const c of await self.clients.matchAll({ type: 'window' })) c.navigate(c.url).catch(() => {});
})()));

// The page itself comes from the internet, so a new version is seen at once; without the internet, or when it is slow, the kept one opens.
async function page(key) {
  const kept = await (await caches.open(BOX)).match(here(key)), fresh = fetch(here(key), { cache: 'no-cache' }); if (!kept) return fresh;
  return Promise.race([fresh.then(r => r.ok ? r : kept).catch(() => kept), new Promise(r => setTimeout(r, 2500, kept))]);
}
async function file(e) {
  const box = await caches.open(BOX), kept = await box.match(e.request, { ignoreSearch: true }); if (kept) return kept;
  const r = await fetch(e.request); if (r.ok && e.request.url.startsWith(here('f/'))) e.waitUntil(box.put(e.request, r.clone()).catch(() => {})); return r;
}
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url); if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  // Only the game itself opens from here: the page for parents (help.html) and everything beside it come from the internet.
  if (e.request.mode === 'navigate' && !/^\/(index\.html|home\.html)?$/.test(url.pathname.slice(new URL(self.registration.scope).pathname.length - 1))) return;
  e.respondWith(e.request.mode === 'navigate' ? page(url.pathname.endsWith('/home.html') ? 'home.html' : './') : file(e));
});

// Saves everything a version needs, one file after another. Only when all of it is here does the kept page change and the old files go.
let filling = null;
async function fill({ version, files, more, pages, spare = [] }) {
  const box = await caches.open(BOX), all = [...files, ...more, ...pages, ...spare].map(here), get = async (f, how) => { const r = await fetch(here(f), how); if (!r.ok) throw Error(f + ' ' + r.status); return r; };
  for (const f of files) if (!await box.match(here(f))) await box.put(here(f), await get(f));
  const fresh = []; for (const f of pages) { const r = await get(f, { cache: 'no-cache' }); if (!(await r.clone().text()).includes(version)) return; fresh.push([here(f), r]); }
  for (const f of more) await box.put(here(f), await get(f, { cache: 'no-cache' }));
  for (const [f, r] of fresh) await box.put(f, r);
  for (const r of await box.keys()) if (!all.includes(r.url)) await box.delete(r);
}
self.addEventListener('message', e => { if (e.data?.version) e.waitUntil(filling ||= fill(e.data).catch(() => {}).then(() => { filling = null; })); });
