// Plays a whole island from the first step to the clear island, without drawing: node test/play.js [island] [folder of the game]
// Says how long it took, whether anything broke, and how the feet, the steps and the light did on the way.
const http = require('http'), fs = require('fs'), path = require('path'), { chromium } = require(process.env.PLAYWRIGHT || '/opt/node22/lib/node_modules/playwright');
const isle = +(process.argv[2] || 0), root = path.resolve(process.argv[3] || path.join(__dirname, '../game')), types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
const srv = http.createServer((q, r) => { const f = path.join(root, q.url === '/' ? 'index.html' : q.url.split('?')[0]); fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); r.end(b); }); }).listen(0, async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: 200, height: 340 } }), wrong = [];
  p.on('pageerror', e => wrong.push(e.message + ' ' + (e.stack || '').split('\n')[1])); p.on('console', m => m.type() === 'error' && !/Failed to load/.test(m.text()) && wrong.push(m.text().slice(0, 300)));
  await p.goto(`http://localhost:${srv.address().port}/`); await p.waitForFunction(() => { try { return settled < 1e12; } catch { return false; } }, null, { timeout: 120000 });
  const out = await p.evaluate(async isle => {
    const wait = ms => new Promise(r => setTimeout(r, ms)), shut = () => { try { close(); } catch { } $('veil').hidden = true; }; window.requestAnimationFrame = () => 0; renderer.render = () => {}; SOUND.set(false); if (typeof LIGHT !== 'undefined') await LIGHT.open(isle).catch(() => 0);
    await MODELS.with(['extra', 'world' + Math.floor(isle / 3), 'goods' + Math.floor(isle / 3)]); shut(); S.tut = 9; if (isle !== S.isle) { S.open = isle; begin({ ...S, ...freshIsle(), isle }); S.tut = 9; await wait(300); shut(); }
    const log = { jobs: 0, bought: [], steps: 0, seconds: 0, stretch: 0, spent: 0, stuck: 0, half: 0, lit: null }, dt = 1 / 30; let to = -1, still = 0, away = 0, side = 1, x0 = hero.x, z0 = hero.z; const t0 = performance.now(), s0 = typeof gait !== 'undefined' ? gait.steps : 0;
    const solve = async () => { const j = job; log.jobs++; if (j.v !== undefined && $('ok') && typeof j.t.ans === 'number' && document.querySelector('.keys')) { for (const c of String(j.t.ans)) key(c); check(); } else solved(); for (let i = 0; i < 60 && !$('veil').hidden && job; i++) await wait(50); shut(); };
    for (let n = 0; n < 30 * 60 * 40 && !(S.won && !S.last); n++) {
      if (!$('veil').hidden) { if (job) await solve(); else shut(); }
      for (const k of ['pack', 'tool', 'boots']) if (n % 60 === 0 && canBuy(k)) { buy(k); log.bought.push(k); shut(); }
      let tx, tz; const home = full() || S.won || S.fill >= cap() * .98; if (home) { tx = CAMP.x; tz = CAMP.z + (n % 400 > 200 ? 2.4 : -2.4); } else { if (to < 0 || !D[to] || n % 90 === 0) { let best = 1e9; for (let a = 0; a < TILES; a++) if (D[a]) { const d = Math.hypot(PX[a] - hero.x, PZ[a] - hero.z); if (d < best) { best = d; to = a; } } } tx = PX[to] ?? CAMP.x; tz = PZ[to] ?? CAMP.z; }
      let dx = tx - hero.x, dz = tz - hero.z; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l; if (away > 0) { away--; [dx, dz] = [dx * .3 - dz * side, dz * .3 + dx * side]; }
      input.x = l < .3 ? 0 : dx; input.z = l < .3 ? 0 : dz; clock += dt; step(dt); draw(dt); if (typeof runSweeps === 'undefined') break;
      if (n % 20 === 0) { if (Math.hypot(hero.x - x0, hero.z - z0) < .5 && l > 1) { still++; if (still > 1) { away = 18; side = -side; log.stuck++; still = 0; } } else still = 0; x0 = hero.x; z0 = hero.z; }
      if (typeof gait !== 'undefined' && gait.on) { log.stretch = Math.max(log.stretch, n > 90 ? gait.stretch : 0); log.slide = Math.max(log.slide || 0, gait.slide || 0); } log.seconds = Math.round(n * dt); if (n % 600 === 0) await wait(0);
    }
    if (typeof gait !== 'undefined') log.steps = gait.steps - s0; if (typeof LIGHT !== 'undefined') log.lit = LIGHT.on; return { ...log, won: S.won, left: leftTiles, coins: S.coins, took: Math.round((performance.now() - t0) / 1000) };
  }, isle);
  console.log(JSON.stringify(out)); console.log(wrong.length ? 'errors: ' + [...new Set(wrong)].join('\n') : 'no errors'); await b.close(); srv.close(); process.exit(out.won && !wrong.length ? 0 : 1);
});
