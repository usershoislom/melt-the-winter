// Figures made in Blender (art/), and the surfaces they are drawn with. Uses three.global.js, unpack.js, load.js and models.js.
const ART = { time: { value: 0 } };
// Every corner knows its gloss, its own light and its kind of surface; fur, wood grain, plaster and knitting are drawn by the
// graphics chip in the finest detail the screen can show, so nothing turns into squares up close.
// The grain itself is a small picture of random dots: reading it is many times cheaper for a phone than computing it in every pixel.
// Red and green are the same dots, green moved by (37, 17), so that one look gives two neighbouring slices of a solid grain.
ART.grain = { value: (() => {
  const n = 256, d = new Uint8Array(n * n * 4); let s = 7; const r = () => (s = s * 16807 % 2147483647) & 255;
  for (let i = 0; i < n * n; i++) { d[i * 4] = r(); d[i * 4 + 2] = r(); d[i * 4 + 3] = r(); }
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) d[(y * n + x) * 4 + 1] = d[((y + 17 & 255) * n + (x + 37 & 255)) * 4];
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
})() };
// How sharp and how rich the picture is. Every phone finds its own step: down when frames come late, and up again when there is time to spare.
// A step is [sharpness, how much is left out: 1 simpler figures, 2 the cover throws no shadow, 3 no shadows]. The step is kept for the next time.
const PACE = (() => {
  const own = window.devicePixelRatio || 1, seen = new Set(), steps = [[3, 0], [2.5, 0], [2, 0], [2, 1], [1.75, 1], [1.5, 1], [1.5, 2], [1.25, 3]].map(([q, l]) => [Math.min(own, q), l]).filter(s => !seen.has(s + '') && seen.add(s + '')), KEY = 'melt-view', list = [];
  let kept = null; try { kept = JSON.parse(localStorage.getItem(KEY)); } catch { /* the first time */ }
  let at = kept?.own === own && steps[kept.at] ? kept.at : Math.max(0, steps.findIndex(s => s[0] <= 2)), best = 0, since = 0, rose = -1e9, held = false;
  const go = (to, now) => { to = Math.max(best, Math.min(steps.length - 1, to)); if (to === at) return false; if (to > at && now - rose < 15) best = to; if (to < at) rose = now; at = to; since = now; try { localStorage.setItem(KEY, JSON.stringify({ own, at })); } catch { /* it is found again next time */ } return true; };
  return {
    get sharp() { return steps[at][0]; }, get lite() { return steps[at][1]; }, get step() { return at; },
    // raw: how long the last frame took. Single hitches do not count, only the usual frame does. True when the step has changed.
    look(raw, now = performance.now() / 1000) {
      if (raw > .25 || held) return false; list.push(raw); if (list.length < 90) return false; list.sort((a, b) => a - b); const mid = list[45], late = list[76]; list.length = 0;
      return mid > .045 ? go(at + 2, now) : mid > .0265 ? go(at + 1, now) : late < .0195 && now - since > 8 ? go(at - 1, now) : false;
    },
    fix(n) { at = n; held = true; },   // for measuring on a phone
    steps
  };
})();
// Colours as in a picture book: fuller and with more depth than the plain ones, the same in every world.
THREE.ShaderChunk.tonemapping_pars_fragment = THREE.ShaderChunk.tonemapping_pars_fragment.replace(/vec3 CustomToneMapping\( vec3 color \) \{[^}]*\}/, `vec3 CustomToneMapping( vec3 color ) {
  color = NeutralToneMapping( color );
  float hi = max( color.r, max( color.g, color.b ) ), lo = min( color.r, min( color.g, color.b ) );   // pale colours gain more than bright ones
  color = max( vec3( 0. ), mix( vec3( dot( color, vec3( .2126, .7152, .0722 ) ) ), color, mix( 1.28, 1., ( hi - lo ) / max( hi, .001 ) ) ) );
  vec3 d = sqrt( min( color, vec3( 1. ) ) ); d = mix( d, d * d * ( 3. - 2. * d ), .3 ); return d * d;
}`);
const DOTS = `uniform highp sampler2D uGrain;
vec4 dots(vec2 p){return texelFetch(uGrain,ivec2(p)&255,0);}
float noise2(vec2 x){vec2 i=floor(x),f=fract(x);f=f*f*f*(f*(f*6.-15.)+10.);return texture2D(uGrain,(i+f+.5)/256.).r;}
float noise3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);vec2 g=texture2D(uGrain,(i.xy+vec2(37.,17.)*i.z+f.xy+.5)/256.).rg;return mix(g.x,g.y,f.z);}
`;
function surfaced(material, extra) {
  material.onBeforeCompile = s => {
    s.uniforms.uTime = ART.time; s.uniforms.uGrain = ART.grain;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 fx;varying vec3 vFx;varying vec3 vAt;uniform float uTime;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvFx=fx;vAt=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vFx;varying vec3 vAt;${DOTS}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
float kind=floor(vFx.z*8.+.5),near=1.-smoothstep(.006,.03,length(fwidth(vAt)));
if(near>0.){float g=0.;
if(kind==1.)g=noise3(vAt*vec3(75.,22.,75.))*.65+noise3(vAt*vec3(150.,40.,150.)+7.)*.35-.5;
else if(kind==2.)g=(noise3(vAt*vec3(38.,5.,38.))-.5)*.9+(noise3(vAt*vec3(9.,1.5,9.)+3.)-.5)*.5;
else if(kind==3.)g=(noise3(vAt*26.)-.5)*.5+(noise3(vAt*70.)-.5)*.3;
else if(kind==4.)g=(sin(vAt.y*170.)*sin((vAt.x+vAt.z)*120.))*.22+(noise3(vAt*60.)-.5)*.35;
else if(kind==5.)g=(noise3(vAt*14.)-.5)*.6+(noise3(vAt*45.)-.5)*.35;
else if(kind==7.)g=(noise3(vAt*30.)-.5)*.16+step(.93,noise3(vAt*120.))*.16;
diffuseColor.rgb*=1.+g*.34*near;}`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(.92,.12,vFx.x);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*vFx.y*.9;')
      // A soft light along the edge lifts every figure from the background.
      .replace('#include <opaque_fragment>', 'outgoingLight+=diffuseColor.rgb*pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.)*.22;\n#include <opaque_fragment>');
    extra?.(s); if (typeof bakeInto === 'function') bakeInto(s, material.still);
  };
  if (extra) material.customProgramCacheKey = () => material.uuid;
  return material;
}
const MAT = surfaced(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .78, metalness: 0 }));
// The same for figures whose light is baked (light.js).
const STILLS = o => { const m = surfaced(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .78, metalness: 0, ...o })); m.still = true; m.customProgramCacheKey = () => 'still'; return m; }, MATLIT = STILLS(), MOST_ = '1.6';

// Figures come in packs (models/*.bin, made by art/pack.py). A figure can be asked for at any time: until its pack is there it is empty
// but has its size, and it fills in by itself. MODELS.with() waits for packs, MODELS.has() tells whether a figure is there.
const MODELS = (() => {
  const made = {}, line = new Uint16Array(256), where = {}, open = {}, waiting = {}, asked = {}, news = [];
  for (const p in MODEL_PACKS) for (const name of MODEL_PACKS[p].split(' ')) where[name] = p;
  for (let i = 0; i < 256; i++) { const c = i / 255; line[i] = Math.round((c < .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4) * 65535); }
  const ask = p => asked[p] ||= Promise.all([NET.get(NET.pack(p)), UNPACK.default.ready]).then(([b]) => {
    const n = new DataView(b).getUint32(0, true), list = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), all = new Uint8Array(b); let v = 4 + n, i = v + list.reduce((s, f) => s + f[4], 0);
    open[p] = {}; for (const [name, points, corners, step, vs, is] of list) { open[p][name] = [points, corners, step, all.subarray(v, v += vs), all.subarray(i, i += is)]; }
    NET.drop(NET.pack(p)); for (const f of [...(waiting[p] || []), ...news]) try { f(); } catch (e) { console.error('figures', p, e); } delete waiting[p];
  });
  // tint: a colour for the parts that are painted in shades of grey (leaves, crystals).
  function fill(g, name, tint) {
    const [n, corners, step, vs, is] = open[where[name]][name], [lx, ly, lz] = MODEL_HEAD[name], raw = new Uint8Array(n * 16), wide = n > 65535, ix = new (wide ? Uint32Array : Uint16Array)(corners), D = UNPACK.default;
    D.decodeVertexBuffer(raw, n, 16, vs); D.decodeIndexBuffer(new Uint8Array(ix.buffer), corners, wide ? 4 : 2, is);
    const at = new Uint16Array(raw.buffer), turn = new Int8Array(raw.buffer), p = new Float32Array(n * 3), nn = new Int8Array(n * 3), ff = new Uint8Array(n * 3), c4 = new Uint16Array(n * 3), t = tint && new THREE.Color(tint);
    for (let i = 0, a = 0, o = 0; i < n; i++, a += 3, o += 16) {
      p[a] = lx + at[o / 2] * step; p[a + 1] = ly + at[o / 2 + 1] * step; p[a + 2] = lz + at[o / 2 + 2] * step;
      let x = turn[o + 6] / 127, y = turn[o + 7] / 127; const z = 1 - Math.abs(x) - Math.abs(y), under = Math.max(-z, 0); x += x >= 0 ? -under : under; y += y >= 0 ? -under : under; const k = 127 / Math.hypot(x, y, z); nn[a] = Math.round(x * k); nn[a + 1] = Math.round(y * k); nn[a + 2] = Math.round(z * k);
      const r = raw[o + 8], e = raw[o + 9], b = raw[o + 10]; ff[a] = raw[o + 11]; ff[a + 1] = raw[o + 12]; ff[a + 2] = raw[o + 13];
      if (t && Math.abs(r - e) < 9 && Math.abs(e - b) < 30 && r < 250) { const q = line[e] / .52; c4[a] = Math.min(65535, t.r * q); c4[a + 1] = Math.min(65535, t.g * q); c4[a + 2] = Math.min(65535, t.b * q); } else { c4[a] = line[r]; c4[a + 1] = line[e]; c4[a + 2] = line[b]; }
    }
    lay(g, p, nn, c4, ff, ix);
  }
  function lay(g, p, nn, c4, ff, ix) { g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nn, 3, true)); g.setAttribute('color', new THREE.BufferAttribute(c4, 3, true)); g.setAttribute('fx', new THREE.BufferAttribute(ff, 3, true)); g.setIndex(new THREE.BufferAttribute(ix, 1)); }
  function get(name, tint) {
    const key = name + (tint || ''); if (made[key]) return made[key];
    const h = MODEL_HEAD[name], pack = where[name]; if (!h) throw Error('No figure ' + name);
    const g = made[key] = new THREE.BufferGeometry(), size = new THREE.Vector3(h[3], h[4], h[5]); g.keep = true;
    g.boundingBox = new THREE.Box3(new THREE.Vector3(h[0], h[1], h[2]), new THREE.Vector3(h[0], h[1], h[2]).add(size)); g.boundingSphere = new THREE.Sphere(g.boundingBox.getCenter(new THREE.Vector3()), size.length() / 2);
    if (open[pack]) fill(g, name, tint); else { lay(g, new Float32Array(0), new Int8Array(0), new Uint16Array(0), new Uint8Array(0), new Uint16Array(0)); (waiting[pack] ||= []).push(() => fill(g, name, tint)); ask(pack); }
    return g;
  }
  get.with = packs => Promise.all(packs.map(ask)); get.all = packs => packs.every(p => open[p]); get.onpack = f => news.push(f);
  // Whether everything a group is made of is there.
  get.has = o => { let ok = true; o.traverse(m => { if (m.isMesh && m.geometry.keep && !m.geometry.index.count) ok = false; }); return ok; };
  return get;
})();
// The same figure with fewer triangles, for when it is far away: corners that lie close together become one.
const COARSE = new WeakMap();
function coarse(g) {
  if (g.cell) return g; if (COARSE.has(g)) return COARSE.get(g);
  // One of many figures of the same shape that differ only in their light: the shape is worked out once.
  if (g.from) { const f = coarse(g.from), l = new THREE.BufferGeometry(); for (const k in g.attributes) l.setAttribute(k, g.attributes[k]); l.setIndex(f.index); l.boundingSphere = f.boundingSphere; l.keep = true; l.cell = f.cell; COARSE.set(g, l); return l; }
  const p = g.attributes.position.array, n = g.attributes.normal.array, box = g.boundingBox, size = box.getSize(new THREE.Vector3()), cell = Math.max(size.x, size.y, size.z) / 17, home = new Map(), to = new Uint32Array(p.length / 3), out = [];
  for (let i = 0; i < to.length; i++) { const a = i * 3, key = `${Math.floor((p[a] - box.min.x) / cell)},${Math.floor((p[a + 1] - box.min.y) / cell)},${Math.floor((p[a + 2] - box.min.z) / cell)},${n[a] > 0},${n[a + 1] > 0},${n[a + 2] > 0}`; if (!home.has(key)) home.set(key, i); to[i] = home.get(key); }
  for (let i = 0, ix = g.index.array; i < ix.length; i += 3) { const a = to[ix[i]], b = to[ix[i + 1]], c = to[ix[i + 2]]; if (a !== b && b !== c && a !== c) out.push(a, b, c); }
  const l = new THREE.BufferGeometry(); for (const k in g.attributes) l.setAttribute(k, g.attributes[k]); l.setIndex(out); l.boundingSphere = g.boundingSphere || (g.computeBoundingSphere(), g.boundingSphere); l.keep = true; l.cell = cell; COARSE.set(g, l); return l;
}
function model(name, tint) { const m = new THREE.Mesh(MODELS(name, tint), MAT); m.castShadow = m.receiveShadow = true; return m; }

// The hero, put together from parts. All heroes have the same joints, so every one can wear every thing. become() changes who it is.
const HEROES = ['fox', 'bunny', 'cat', 'bear', 'panda', 'dino'];
function makeFox(kind) {
  const g = new THREE.Group(), body = new THREE.Group(), skin = [], put = (name, to) => { const m = model(name); to.add(m); skin.push([name.slice(4), m]); return m; }, at = (name, x, y, z, to = body) => { const o = new THREE.Group(); o.position.set(x, y, z); put(name, o); to.add(o); return o; };
  g.add(body); g.body = body; put('fox.body', body);
  g.head = at('fox.head', 0, 1.2, 0); g.lid = put('fox.lid', g.head); g.lid.visible = false; g.lid.castShadow = false;
  g.legs = [at('fox.legL', -.155, .3, 0), at('fox.legR', .155, .3, 0)]; g.arms = [at('fox.armL', -.38, .84, 0), at('fox.armR', .38, .84, 0)]; g.tail = at('fox.tail', 0, .42, -.22);
  g.arms[0].rotation.set(-.15, 0, -.12); g.arms[1].rotation.set(-1.25, 0, .04);
  g.hand = new THREE.Group(); g.hand.position.set(.39, .78, .34); body.add(g.hand);
  g.pack = new THREE.Group(); g.pack.position.set(0, .72, -.34); body.add(g.pack);
  // Things on the head turn with it: clothes are modelled in place on the whole figure.
  g.extra = new THREE.Group(); body.add(g.extra); g.top = new THREE.Group(); g.top.position.y = -1.2; g.head.add(g.top);
  g.become = who => { if (!HEROES.includes(who)) who = 'fox'; if (g.who === who) return; g.who = who; for (const [part, m] of skin) { m.geometry = MODELS(`${who}.${part}`); m.rich = undefined; } };
  g.who = 'fox'; if (kind) g.become(kind); return g;
}
const poseFox = () => makeFox();
