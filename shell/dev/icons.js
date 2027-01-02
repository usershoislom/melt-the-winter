// Draws the fox of the icon with the game's own figures: node shell/dev/icons.js, after build.py. Then python shell/dev/icons.py puts the icons together.
const http = require('http'), fs = require('fs'), path = require('path'), { chromium } = require(process.env.PLAYWRIGHT || '/opt/node22/lib/node_modules/playwright');
const root = path.join(__dirname, '../../web'), srv = http.createServer((q, r) => fs.readFile(path.join(root, q.url === '/' ? 'index.html' : q.url.split('?')[0]), (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': /html|\/$/.test(q.url) ? 'text/html' : /js$/.test(q.url) ? 'text/javascript' : 'application/octet-stream' }); r.end(b); })).listen(0, async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: 300, height: 300 } }); await p.goto(`http://localhost:${srv.address().port}/`);
  await p.waitForFunction(() => { try { return settled < 1e12; } catch { return false; } }, null, { timeout: 120000 }); await p.evaluate(() => MODELS.with(['core', 'extra', 'heroes', 'goods0']));
  const png = await p.evaluate(() => {
    const cv = document.createElement('canvas'), r = new THREE.WebGLRenderer({ canvas: cv, alpha: true, antialias: true, preserveDrawingBuffer: true }), s = new THREE.Scene(), key = new THREE.DirectionalLight('#fff4e4', 2.3), cam = new THREE.PerspectiveCamera(20, 1, .1, 100);
    r.toneMapping = renderer.toneMapping; r.toneMappingExposure = renderer.toneMappingExposure; key.position.set(-3, 6, 7); s.add(new THREE.HemisphereLight('#ffffff', '#b9cfe2', 2), key);
    const f = makeFox('fox'); dress(f, { neck: 'scarf' }, 0); f.hand.visible = false; f.rotation.y = -.32; f.arms[0].rotation.set(-.2, 0, -.25); f.arms[1].rotation.set(-.3, 0, 2.3); s.add(f); cam.position.set(0, 2.15, 6.2); cam.lookAt(0, 1.75, 0);
    r.setPixelRatio(1); r.setSize(1024, 1024, false); r.render(s, cam); return cv.toDataURL('image/png').split(',')[1];
  });
  fs.writeFileSync(path.join(__dirname, 'fox.png'), Buffer.from(png, 'base64')); await b.close(); srv.close();
});
