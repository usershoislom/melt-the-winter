// Opens the game in a browser and writes down what the light has to be baked for: node art/light/export.mjs <island> <folder>
// things: every still figure of the island, corner by corner, in the order of STILL() in game/light.js; tiles: the ground, bare and covered.
import { createRequire } from 'module'; import http from 'http'; import fs from 'fs'; import path from 'path';
const { chromium } = createRequire(process.env.NODE_LIBS || '/opt/node22/lib/node_modules/')('playwright'), [isle, to] = process.argv.slice(2), root = path.resolve(import.meta.dirname, '../../game'), types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
const srv = http.createServer((q, r) => fs.readFile(path.join(root, q.url === '/' ? 'index.html' : q.url.split('?')[0]), (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': types[path.extname(q.url)] || (q.url === '/' ? 'text/html' : 'application/octet-stream') }); r.end(b); })).listen(0);
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 200, height: 300 } }); p.on('pageerror', e => console.log('PAGE', e.message)); fs.mkdirSync(to, { recursive: true });
try {
  await p.goto(`http://localhost:${srv.address().port}/`); await p.waitForFunction(() => { try { return settled < 1e12; } catch { return false; } }, null, { timeout: 120000 });
  const out = await p.evaluate(async i => {
    window.requestAnimationFrame = () => 0; await MODELS.with(['core', 'extra', 'world' + Math.floor(i / 3), 'goods' + Math.floor(i / 3)]); buildWorld(i);
    const P = [], N = [], C = [], F = [], I = [], L = [], v = new THREE.Vector3; let n = 0;
    for (const { mesh, full, late } of STILL()) {
      full(); mesh.updateWorldMatrix(true, false); const g = mesh.geometry, a = g.attributes, m = mesh.matrixWorld; const q = new THREE.Quaternion, sc = new THREE.Vector3; m.decompose(new THREE.Vector3, q, sc);
      for (let k = 0; k < a.position.count; k++) { v.fromBufferAttribute(a.position, k).applyMatrix4(m); P.push(v.x, v.y, v.z); v.fromBufferAttribute(a.normal, k).divide(sc).applyQuaternion(q).normalize(); N.push(v.x, v.y, v.z); C.push(a.color.getX(k), a.color.getY(k), a.color.getZ(k)); F.push(a.fx.getY(k)); L.push(+late); }
      for (const k of g.index.array) I.push(n + k); n += a.position.count;
    }
    const T = []; for (let a = 0; a < TILES; a++) if (K[a]) T.push(PX[a], PZ[a], G[a], D0[a], TINTS3[a * 3], TINTS3[a * 3 + 1], TINTS3[a * 3 + 2]);
    const s = (x, A) => { const u = new Uint8Array(new A(x).buffer); let t = ''; for (let k = 0; k < u.length; k += 32768) t += String.fromCharCode(...u.subarray(k, k + 32768)); return btoa(t); };
    return { p: s(P, Float32Array), n: s(N, Float32Array), c: s(C, Float32Array), f: s(F, Float32Array), l: s(L, Uint8Array), i: s(I, Uint32Array), t: s(T, Float32Array), info: { isle: i, points: n, sum: stillSum(), span: LIGHTSPAN(), camp: [CAMP.x, ground(CAMP.x, CAMP.z), CAMP.z], hex: HEX } };
  }, +isle);
  for (const k of 'pncflit') fs.writeFileSync(`${to}/${k}.raw`, Buffer.from(out[k], 'base64')); fs.writeFileSync(`${to}/info.json`, JSON.stringify(out.info)); console.log(out.info);
} finally { await b.close(); srv.close(); }
