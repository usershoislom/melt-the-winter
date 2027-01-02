// What goes to Google Play: every island free, no word of payment or testing, the privacy policy inside. Run after build.py: node test/store.js [folder of pictures]
const http = require('http'), fs = require('fs'), path = require('path'), { chromium } = require(process.env.PLAYWRIGHT || '/opt/node22/lib/node_modules/playwright');
const root = path.join(__dirname, '../android/app/src/main/assets/game'), shots = process.argv[2], types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2' };
let bad = 0; const is = (what, ok, more = '') => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', what, ok ? '' : more); };
const srv = http.createServer((q, r) => { const f = path.join(root, q.url === '/' ? 'index.html' : q.url.split('?')[0]); fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); r.end(b); }); }).listen(0, async () => {
  const at = `http://localhost:${srv.address().port}/`, b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: 360, height: 640 } }), away = [];
  p.on('pageerror', e => is('no error in the page', false, e.message)); p.on('request', r => { if (!/^(data|blob):/.test(r.url()) && !r.url().startsWith(at)) away.push(r.url()); });
  await p.addInitScript(() => { window.MeltNative = { load: () => '', save() {}, insets: () => '0,0,0,0', picture() {} }; });
  await p.goto(at); await p.waitForFunction(() => { try { return settled < 1e12; } catch { return false; } }, null, { timeout: 120000 });
  is('it knows that it is the app', await p.evaluate(() => STORE && MeltShell.place === 'android')); is('every island is free', await p.evaluate(() => ISLES.every((_, i) => owned(i))));
  is('but opens only in its turn', await p.evaluate(() => !canLand(1) && !canLand(11)));
  const words = /\$|USD|4[.,]9|test|prueba|essai|teste|провер|payment|pago|paiement|pagamento|оплат|куп/i;
  for (const l of ['en', 'es', 'fr', 'pt', 'ru']) {
    const got = await p.evaluate(l => { F.lang = S.lang = l; labels(); S.won = 1; const out = {}; winSheet(); out.win = $('sheet').innerText; S.boat = 0; parents('settings'); out.settings = $('sheet').innerText; out.button = !!document.querySelector('[data-act=privacy]'); document.querySelector('[data-act=privacy]')?.click(); out.policy = $('sheet').innerText; out.title = T.title; S.won = 0; return out; }, l);
    is(`${l}: clear island`, !words.test(got.win), got.win); is(`${l}: settings`, got.button && !words.test(got.settings), got.settings); is(`${l}: policy`, got.policy.length > 1500 && got.policy.includes('help@playmeltit.com') && got.title === 'Melt It', got.policy.length);
    if (shots) await p.screenshot({ path: `${shots}/policy-${l}.png` });
  }
  is('nothing is asked of other addresses', !away.length, away.join()); await b.close(); srv.close(); process.exit(bad ? 1 : 0);
});
