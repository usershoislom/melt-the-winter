// Makes the three libraries the game carries: game/three.global.js, game/unpack.js, game/gunzip.js. Run: cd libs && npm install && node build.mjs
// Only what the game uses of three.js goes in, so run it again when the game starts to use something new of THREE.
import fs from 'fs';
import path from 'path';
import { build } from 'esbuild';
const game = new URL('../game/', import.meta.url).pathname, used = new Set(), own = ['mergeGeometries', 'RoundedBoxGeometry'];
const look = dir => { for (const f of fs.readdirSync(dir, { withFileTypes: true })) { const p = path.join(dir, f.name); if (f.isDirectory()) { if (f.name !== 'voice') look(p); } else if (/\.js$/.test(f.name) && !['three.global.js', 'unpack.js', 'gunzip.js'].includes(f.name)) { const s = fs.readFileSync(p, 'utf8'); for (const m of s.matchAll(/THREE\.([A-Za-z0-9]+)/g)) if (m[1] !== 'global') used.add(m[1]); for (const m of s.matchAll(/\{([^{}]*)\} = THREE/g)) m[1].split(',').forEach(x => used.add(x.split(':')[0].trim())); } } };
look(game); own.forEach(k => used.delete(k));
const make = (contents, outfile, name) => build({ stdin: { contents, resolveDir: import.meta.dirname }, bundle: true, minify: true, format: 'iife', globalName: name, outfile: game + outfile, legalComments: 'none', logLevel: 'info' });
await make(`export { ${[...used].sort().join(', ')} } from 'three';
export { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
export { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';`, 'three.global.js', 'THREE');
await make(`export { MeshoptDecoder as default } from 'meshoptimizer/decoder';`, 'unpack.js', 'UNPACK');
await make(`import { gunzipSync } from 'fflate'; window.gunzip = gunzipSync;`, 'gunzip.js');
