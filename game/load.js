// The way in. Fetches what the first picture needs, shows how far it is, and brings the rest while the game is already on.
// It runs before everything else. In the built game (build.py) it also brings the code itself: MELT holds the names of the files,
// their sizes, which of them are code, and what to keep for playing without the internet. In game/ the code comes from the page and MELT is not there.
const NET = (() => {
  const built = window.MELT || { files: {}, code: [] }, home = !!(built.home || window.MELT_HOME), got = {}, seen = {}, name = f => built.files[f]?.[0] || f;
  const wait = ms => new Promise(r => { const t = setTimeout(done, ms); function done() { clearTimeout(t); removeEventListener('online', done); r(); } addEventListener('online', done); });
  const read = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
  // ---- progress: bytes that have come, of all the bytes the first picture needs ----
  let first = [], shown = 0;
  function progress() {
    const el = document.querySelector('#fade .bar i'); if (!el || !first.length) return; let all = 0, now = 0;
    for (const f of first) { const size = built.files[f]?.[1] || 1; all += size; now += Math.min(size, seen[f] || 0); }
    shown = Math.max(shown, now / all); el.style.transform = `scaleX(${shown * .96 + .04})`;
  }
  // A new version has come out and the old files are gone: read the page anew, but never over and over.
  function outdated() { const at = +sessionStorage.getItem('melt-anew') || 0; if (Date.now() - at < 60000) return false; sessionStorage.setItem('melt-anew', Date.now()); dispatchEvent(new Event('pagehide')); location.reload(); return true; }
  async function once(f) {
    const r = await fetch(name(f)); if (!r.ok) { if (r.status === 404 && built.files[f] && outdated()) await new Promise(() => {}); throw Error(`${f}: ${r.status}`); }
    if (!r.body?.getReader) { const b = await r.arrayBuffer(); seen[f] = b.byteLength; progress(); return b; }
    const reader = r.body.getReader(), parts = []; let n = 0; seen[f] = 0;
    for (;;) { const { done, value } = await reader.read(); if (done) break; parts.push(value); n += value.length; seen[f] = n; progress(); }
    const all = new Uint8Array(n); n = 0; for (const p of parts) { all.set(p, n); n += p.length; } return all.buffer;
  }
  // Files are packed by us and not by the server, so they stay small on every way to the child.
  let old = null; const script = (src, text) => new Promise((ok, no) => { const s = document.createElement('script'); if (text !== undefined) { s.textContent = text; document.head.append(s); ok(); } else { s.src = src; s.onload = ok; s.onerror = no; document.head.append(s); } });
  async function open(b) {
    const h = new Uint8Array(b, 0, 2); if (h[0] !== 0x1f || h[1] !== 0x8b) return b;
    if (window.DecompressionStream) return new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
    await (old ||= script(name('gunzip.js'))); return gunzip(new Uint8Array(b)).slice().buffer;
  }
  // One file, fetched once; a bad connection is tried again until it works.
  const get = f => got[f] ||= (async () => { for (let n = 0; ; n++) { try { return await open(await once(f)); } catch (e) { if (n > 1) console.warn('load:', e.message); document.querySelector('#fade .bar')?.classList.toggle('slow', n > 1); await wait(Math.min(15000, 700 * 2 ** n)); } } })();
  const drop = f => { delete got[f]; };
  // ---- what the first picture needs: the figures of the world the child is in, and of the hero ----
  const F = read('melt-family'), kid = F?.kids?.find(k => k.id === F.cur) || F?.kids?.[0], save = kid && read(kid.key), isle = save ? save.v === 2 ? save.isle || 0 : (save.isle || 0) * 3 : 0;
  const w = Math.min(3, Math.floor(isle / 3)), packs = home ? ['core', 'home', ...(kid && read(kid.key + '-home')?.house > 1 ? ['goods0'] : [])] : ['core', 'world' + w, ...(save?.tool || save?.pack ? ['goods' + w] : [])]; if (save?.hero && save.hero !== 'fox') packs.push('heroes');
  const pack = p => `models/${p}.bin`;
  // Islands whose light is baked (BAKED in light.js) bring it along.
  const lights = home || ![0].includes(isle) ? [] : [`light/${isle}.bin`];
  // A language that is not part of the code is a pack of its own (lang.js).
  const words = F?.lang && !/^(en|es|fr|pt|ru)$/.test(F.lang) ? [`lang/${F.lang}.json`] : [];
  first = [...built.code, ...packs.map(pack), ...lights, ...words];
  const parsed = new Promise(r => { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', r); else r(); });
  const code = (async () => { const texts = built.code.map(get); for (const f of built.code) { const b = await texts[built.code.indexOf(f)]; await parsed; await script(0, new TextDecoder().decode(b) + `\n//# sourceURL=${f}`); drop(f); } })();
  first.forEach(get);
  // Letters: only the alphabet of the chosen language comes, and the game does not wait long for it.
  const letters = Promise.race([(words.length ? get(words[0]).then(b => JSON.parse(new TextDecoder().decode(b)).letters + ' 1') : Promise.resolve(F?.lang === 'ru' ? 'Пр1' : 'Ab1'))
    .then(abc => Promise.all(['400', '700'].map(w => document.fonts?.load(`${w} 20px "Balsamiq Sans"`, abc)))).catch(() => {}), new Promise(r => setTimeout(r, 4000))]);
  const ready = Promise.all([letters, ...packs.map(p => get(pack(p))), ...lights.map(get)]);
  // ---- afterwards, one file after another, so that playing never waits for it ----
  const quiet = () => new Promise(r => (window.requestIdleCallback ? requestIdleCallback(r, { timeout: 1000 }) : setTimeout(r, 300)));
  async function later(list) { for (const f of list) { await quiet(); await (typeof f === 'function' ? f() : get(f)); } await quiet(); if (!built.keep) return;
    // Of the languages and their letters only what this device uses is kept (built.keep.spare lists them all).
    const used = performance.getEntriesByType('resource').map(e => e.name); window.MeltShell?.offline?.({ ...built.keep, files: [...built.keep.files, ...(built.keep.spare || []).filter(n => used.some(u => u.endsWith('/' + n)))] }); }
  return { lang: F?.lang, get, drop, ready, code, packs, pack, later };
})();
