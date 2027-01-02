// Every language in the real windows on a small phone: words that do not fit, words cut off, windows wider than the screen, and the way a language comes.
//   node test/langs.js [languages, such as ar,kk; all when left out] [pictures folder]
const http = require('http'), fs = require('fs'), path = require('path'), { chromium } = require(process.env.PLAYWRIGHT || '/opt/node22/lib/node_modules/playwright');
const root = path.join(__dirname, '../game'), want = process.argv[2] && process.argv[2] !== 'all' ? process.argv[2].split(',') : null, shots = process.argv[3], types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2' };
let bad = 0; const is = (what, ok, more = '') => { if (!ok) { bad++; console.log('FAIL', what, more); } };
const LOTS = [[[1, 2], 399], [[3, 4, 5], 599], [[6, 7, 8], 599], [[9, 10, 11], 599], [[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], 1699]].map(([isles, usd]) => ({ isles, usd }));
const SALE = { id: 1, free: [0], home: true, modes: { android: 'sell', web: 'test' }, lots: LOTS, gift: null, news: null, need: '', tune: { coins: 100, cost: 100, parts: 100, speed: 100, prize: 20 } };
const asked = [], srv = http.createServer((q, r) => { asked.push(q.url); const f = path.join(root, q.url === '/' ? 'index.html' : q.url.split('?')[0]); fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); r.end(b); }); }).listen(0, async () => {
  const at = `http://localhost:${srv.address().port}/`, b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const open = async lang => {
    const c = await b.newContext({ viewport: { width: 360, height: 640 }, hasTouch: true }), p = await c.newPage(); p.on('pageerror', e => is(`${lang}: no error in the page`, false, e.stack.slice(0, 400)));
    await p.route('**/functions/v1/melt/**', r => r.request().url().endsWith('/shop') ? r.fulfill({ json: SALE, headers: { 'access-control-allow-origin': '*' } }) : r.abort());
    await p.addInitScript(() => {
      window.MeltShell ||= { place: 'android' }; const usd = k => ({ 2: 399, 3: 599, 11: 1699 })[k.match(/_/g).length];
      window.MeltNative = { load: () => '', save() {}, insets: () => '0,0,0,0', picture() {}, buy() {}, shop: s => { const ask = JSON.parse(s); setTimeout(() => window.MeltShell?.heard?.({ kind: 'shop', ok: true, known: true, prices: Object.fromEntries(ask.map(k => [k, 'text'])), sums: Object.fromEntries(ask.map(k => [k, usd(k) * 1e4])), money: 'USD', owned: [], pending: [] }), 20); } };
    });
    await p.addInitScript(lang => { if (localStorage.getItem('melt-family')) return; const day = { d: '', s: 0, extra: 0, jobs: 0, coins: 0 }; localStorage.setItem('melt-view', JSON.stringify({ own: 1, at: 0 })); localStorage.setItem('melt-family', JSON.stringify({ v: 1, pin: '', kids: [{ id: 1, name: 'Pip', photo: '', age: 7, key: 'melt-1' }], cur: 1, sound: false, sounds: {}, vol: 2, soft: 1, lang, hi: 1, set: 1, offered: 1, owned: [0] })); }, lang);
    await p.goto(at); await p.waitForFunction(() => { try { return settled < 1e12; } catch { return false; } }, null, { timeout: 120000 }); await p.evaluate(() => { renderer.render = () => {}; }); return p;
  };
  // What a window can have wrong: words wider than their button, a window that scrolls sideways, English left over.
  const look = (p, l, name) => p.evaluate(() => {
    const out = [], s = $('sheet'), box = s.getBoundingClientRect(); if (s.scrollWidth > s.clientWidth + 2) out.push(`wider than the window by ${s.scrollWidth - s.clientWidth}`);
    for (const e of s.querySelectorAll('button,b,small,span,h2,h3,figcaption,.pill,input')) { if (!e.offsetParent || !e.textContent.trim() || e.closest('.sr')) continue; const r = e.getBoundingClientRect(), t = e.textContent.trim().slice(0, 40), css = getComputedStyle(e); if (css.position === 'absolute' && r.width < 2) continue; if (e.scrollWidth > e.clientWidth + 2 && css.display !== 'inline') out.push(`"${t}" is cut by ${e.scrollWidth - e.clientWidth}`); else if (r.right > box.right + 1 || r.left < box.left - 1) out.push(`"${t}" leaves the window`); }
    return [...new Set(out)].slice(0, 6);
  }).then(async o => { is(`${l} ${name}`, !o.length, o.join('; ')); if (shots) { await p.waitForTimeout(250); await p.screenshot({ path: `${shots}/${l}-${name}.png` }); } });
  const WINDOWS = {
    door: () => { paused = true; door(); }, offer: () => { paused = shut = false; offerSetup(); }, setup: () => setupAll(() => {}), setup2: () => openStep(1), setup3: () => openStep(2), setup4: () => openStep(3), setup5: () => openStep(WZ.steps.length - 1), hero: () => heroPage(),
    gear: () => shop('gear'), mates: () => shop('mates'), wear: () => shop('wear'), decor: () => shop('decor'), friends: () => album('friends'), treasures: () => album('treasures'), stars: () => album('skillStars'), cup: () => album('cup'), map: () => map('isle'), world: () => map('world'), menu: () => menu(),
    learn: () => parents('learn'), progress: () => parents('progress'), rewards: () => parents('rewards'), time: () => parents('time'), kids: () => parents('kids'), settings: () => parents('settings'), sounds: () => parents('sounds'), policy: () => privacyPage(), pin: () => newPin(), gate: () => multiply(() => {}),
    job: () => { close(); S.fill = 5; S.by = { 0: 5 }; openJob(); }, harbour: () => { close(); S.won = 1; harbour(); }, won: () => winSheet(), skill: () => skillWon('add10'), night: () => evening(), buy: () => OFFERS.page()
  };
  const all = await open('en').then(p => p.evaluate(() => Object.keys(LANGS))), packs = all.filter(l => fs.existsSync(path.join(root, `lang/${l}.json`)) && l !== 'en'); is('at the start no language is fetched', !asked.some(u => u.includes('lang/'))); is('nor its letters', !asked.some(u => /fonts\/(?!latin-|cyrillic-)/.test(u)), asked.filter(u => u.includes('fonts/')).join());
  for (const l of want || packs) {
    asked.length = 0; const p = await open(l); is(`${l}: only its own pack`, asked.filter(u => u.includes('lang/')).join() === (packs.includes(l) ? `/lang/${l}.json` : ''), asked.filter(u => u.includes('lang/')).join()); is(`${l}: the page speaks it`, await p.evaluate(l => S.lang === l && document.documentElement.lang.startsWith(l) && (!SPEAK.rtl(l) || $('sheet').dir === 'rtl'), l));
    await p.evaluate(() => { S.tut = 9; S.coins = 500; S.met = ['bunny', 'owl']; S.owed = [{ k: 'add10', r: '…' }]; S.jobs = 12; labels(); hud(); });
    const round = await p.evaluate(() => [...document.querySelectorAll('.round small,.bigb small')].filter(e => e.scrollWidth > 74).map(e => `${e.textContent} ${e.scrollWidth}`)); is(`${l} captions of the buttons`, !round.length, round.join('; '));
    if (shots) await p.screenshot({ path: `${shots}/${l}-play.png` });
    for (const [name, f] of Object.entries(WINDOWS)) { try { await p.evaluate(f); } catch (e) { is(`${l} ${name} opens`, false, e.message.slice(0, 300)); continue; } await p.waitForTimeout(40); await look(p, l, name); }
    await p.context().close(); console.log(l, 'looked through');
  }
  console.log(bad ? `${bad} things to look at` : 'All windows fit'); await b.close(); srv.close(); process.exit(bad ? 1 : 0);
});
