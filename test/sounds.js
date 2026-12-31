// The rules of sound, checked on what really goes to the speaker: node test/sounds.js [folder of the game]
// No take twice in a row, the pitch 5 to 10 % away every time and never as the last time, the loudness changes, silence is silence.
const http = require('http'), fs = require('fs'), path = require('path'), { chromium } = require(process.env.PLAYWRIGHT || '/opt/node22/lib/node_modules/playwright');
const root = path.resolve(process.argv[2] || path.join(__dirname, '../game')), types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
const srv = http.createServer((q, r) => { const f = path.join(root, q.url === '/' ? 'index.html' : q.url.split('?')[0]); fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); r.end(b); }); }).listen(0, async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] }), p = await b.newPage({ viewport: { width: 200, height: 300 } }); let bad = 0;
  await p.addInitScript(() => { window.PLAYED = []; const s = AudioBufferSourceNode.prototype.start, c = AudioNode.prototype.connect; AudioNode.prototype.connect = function (to, ...a) { if (this instanceof AudioBufferSourceNode) this.to = to; return c.call(this, to, ...a); }; AudioBufferSourceNode.prototype.start = function (...a) { PLAYED.push({ b: this.buffer, r: this.playbackRate.value, g: this.to.gain.value }); return s.apply(this, a); }; });
  await p.goto(`http://localhost:${srv.address().port}/`); await p.waitForFunction(() => { try { return settled < 1e12; } catch { return false; } }, null, { timeout: 120000 });
  const out = await p.evaluate(async () => {
    window.requestAnimationFrame = () => 0; SOUND.set(true, {}, 2); SOUND.wake(); const wait = ms => new Promise(r => setTimeout(r, ms)), res = {};
    const often = ['coin', 'button', 'melt', 'leaves', 'sand', 'dust', 'jump', 'step', 'crunch'], rare = ['right', 'buy', 'win', 'voice'];
    for (const k of [...often, ...rare]) { const go = () => k === 'voice' ? SOUND.voice('pip') : k === 'step' || k === 'crunch' ? SOUND.step(k, 1) : SOUND.play(k); for (let i = 0; i < 4; i++) { go(); await wait(120); } PLAYED.length = 0; for (let i = 0; i < 40; i++) { go(); await wait(2); } await wait(60);
      const l = PLAYED.slice(), same = l.filter((x, i) => i && x.b === l[i - 1].b).length, still = l.filter((x, i) => i && Math.abs(x.r - l[i - 1].r) < .04).length, r = l.map(x => Math.abs(x.r - 1)); res[k] = { played: l.length, takes: new Set(l.map(x => x.b)).size, same, still, pitch: [Math.min(...r), Math.max(...r)].map(x => +x.toFixed(3)), gain: [Math.min(...l.map(x => x.g)), Math.max(...l.map(x => x.g))].map(x => +x.toFixed(2)), often: often.includes(k) }; }
    SOUND.set(true, { step: -1, coin: -1 }, 2); PLAYED.length = 0; SOUND.step('step', 1); SOUND.step('crunch', 1); SOUND.play('coin'); await wait(100); res.silenced = PLAYED.length; return res;
  });
  for (const [k, v] of Object.entries(out)) { const ok = k === 'silenced' ? v === 0 : v.played === 40 && (!v.often || v.takes === 4 && !v.same) && !v.still && v.pitch[0] >= .0499 && v.pitch[1] <= .1001 && v.gain[1] - v.gain[0] > .08; bad += !ok; console.log(ok ? 'ok ' : 'BAD', k, JSON.stringify(v)); }
  await b.close(); srv.close(); process.exit(bad ? 1 : 0);
});
