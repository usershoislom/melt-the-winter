// Figures made in Blender (art/), and the surfaces they are drawn with. Uses three.global.js and models.js.
const ART = { time: { value: 0 } };
// Every corner knows its gloss, its own light and its kind of surface; fur, wood grain, plaster and knitting are drawn by the
// graphics chip in the finest detail the screen can show, so nothing turns into squares up close.
const SURFACE = `
float hash3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float noise3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
return mix(mix(mix(hash3(i),hash3(i+vec3(1,0,0)),f.x),mix(hash3(i+vec3(0,1,0)),hash3(i+vec3(1,1,0)),f.x),f.y),mix(mix(hash3(i+vec3(0,0,1)),hash3(i+vec3(1,0,1)),f.x),mix(hash3(i+vec3(0,1,1)),hash3(i+vec3(1,1,1)),f.x),f.y),f.z);}`;
function surfaced(material, extra) {
  material.onBeforeCompile = s => {
    s.uniforms.uTime = ART.time;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 fx;varying vec3 vFx;varying vec3 vAt;uniform float uTime;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvFx=fx;vAt=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vFx;varying vec3 vAt;${SURFACE}`)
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
    extra?.(s);
  };
  if (extra) material.customProgramCacheKey = () => material.uuid;
  return material;
}
const MAT = surfaced(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .78, metalness: 0 }));

const MODELS = (() => {
  const text = atob(MODEL_DATA), extra = typeof MORE_DATA === 'string' ? atob(MORE_DATA) : '', first = text.length, bytes = new Uint8Array(first + extra.length), made = {}, line = new Uint16Array(256);
  for (let i = 0; i < first; i++) bytes[i] = text.charCodeAt(i);
  // The home island brings a few figures of its own (home/models.js).
  if (extra) { for (let i = 0; i < extra.length; i++) bytes[first + i] = extra.charCodeAt(i); for (const k in MORE_HEAD) { const h = MORE_HEAD[k].slice(); h[2] += first; MODEL_HEAD[k] = h; } }
  for (let i = 0; i < 256; i++) { const c = i / 255; line[i] = Math.round((c < .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4) * 65535); }
  // tint: a colour for the parts that are painted in shades of grey (leaves, crystals).
  return (name, tint) => {
    const key = name + (tint || ''); if (made[key]) return made[key];
    const h = MODEL_HEAD[name]; if (!h) throw Error('No figure ' + name);
    const [n, faces, at, lx, ly, lz, sx, sy, sz] = h, wide = n > 65535, g = new THREE.BufferGeometry(); let o = at;
    const take = (T, k) => { const a = new T(bytes.buffer.slice(o, o + k * T.BYTES_PER_ELEMENT)); o += k * T.BYTES_PER_ELEMENT; return a; };
    const q = take(Uint16Array, n * 3), ix = take(wide ? Uint32Array : Uint16Array, faces * 3), nn = take(Int8Array, n * 3), cc = take(Uint8Array, n * 3), ff = take(Uint8Array, n * 3), p = new Float32Array(n * 3), c4 = new Uint16Array(n * 3);
    for (let i = 0; i < n; i++) { p[i * 3] = lx + q[i * 3] / 65535 * sx; p[i * 3 + 1] = ly + q[i * 3 + 1] / 65535 * sy; p[i * 3 + 2] = lz + q[i * 3 + 2] / 65535 * sz; }
    const t = tint && new THREE.Color(tint);
    for (let i = 0; i < n; i++) { const a = i * 3, r = cc[a], e = cc[a + 1], b = cc[a + 2]; if (t && Math.abs(r - e) < 9 && Math.abs(e - b) < 30 && r < 250) { const k = line[e] / 65535 / .52; c4[a] = Math.min(65535, t.r * k * 65535); c4[a + 1] = Math.min(65535, t.g * k * 65535); c4[a + 2] = Math.min(65535, t.b * k * 65535); } else { c4[a] = line[r]; c4[a + 1] = line[e]; c4[a + 2] = line[b]; } }
    g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nn, 3, true)); g.setAttribute('color', new THREE.BufferAttribute(c4, 3, true)); g.setAttribute('fx', new THREE.BufferAttribute(ff, 3, true)); g.setIndex(new THREE.BufferAttribute(ix, 1));
    g.keep = true; return made[key] = g;
  };
})();
// The same figure with fewer triangles, for when it is far away: corners that lie close together become one.
const COARSE = new Map();
function coarse(g) {
  if (COARSE.has(g)) return COARSE.get(g);
  g.computeBoundingBox(); const p = g.attributes.position.array, n = g.attributes.normal.array, box = g.boundingBox, size = box.getSize(new THREE.Vector3()), cell = Math.max(size.x, size.y, size.z) / 17, home = new Map(), to = new Uint32Array(p.length / 3), out = [];
  for (let i = 0; i < to.length; i++) { const a = i * 3, key = `${Math.floor((p[a] - box.min.x) / cell)},${Math.floor((p[a + 1] - box.min.y) / cell)},${Math.floor((p[a + 2] - box.min.z) / cell)},${n[a] > 0},${n[a + 1] > 0},${n[a + 2] > 0}`; if (!home.has(key)) home.set(key, i); to[i] = home.get(key); }
  for (let i = 0, ix = g.index.array; i < ix.length; i += 3) { const a = to[ix[i]], b = to[ix[i + 1]], c = to[ix[i + 2]]; if (a !== b && b !== c && a !== c) out.push(a, b, c); }
  const l = new THREE.BufferGeometry(); for (const k in g.attributes) l.setAttribute(k, g.attributes[k]); l.setIndex(out); l.boundingSphere = g.boundingSphere || (g.computeBoundingSphere(), g.boundingSphere); l.keep = true; l.cell = cell; COARSE.set(g, l); return l;
}
function model(name, tint) { const m = new THREE.Mesh(MODELS(name, tint), MAT); m.castShadow = m.receiveShadow = true; return m; }

// Pip, put together from his parts.
function makeFox() {
  const g = new THREE.Group(), body = new THREE.Group(), at = (name, x, y, z, to = body) => { const o = new THREE.Group(); o.position.set(x, y, z); o.add(model(name)); to.add(o); return o; };
  g.add(body); g.body = body; body.add(model('fox.body'));
  g.head = at('fox.head', 0, 1.2, 0); g.lid = model('fox.lid'); g.lid.visible = false; g.lid.castShadow = false; g.head.add(g.lid);
  g.legs = [at('fox.legL', -.16, .3, 0), at('fox.legR', .16, .3, 0)]; g.arms = [at('fox.armL', -.25, .86, .03), at('fox.armR', .25, .86, .03)]; g.tail = at('fox.tail', 0, .42, -.22);
  g.arms[0].rotation.set(-.15, 0, -.45); g.arms[1].rotation.set(-1.25, 0, .35);
  g.hand = new THREE.Group(); g.hand.position.set(.36, .8, .34); body.add(g.hand);
  g.pack = new THREE.Group(); g.pack.position.set(0, .72, -.34); body.add(g.pack);
  // Things on the head turn with it: clothes are modelled in place on the whole figure.
  g.extra = new THREE.Group(); body.add(g.extra); g.top = new THREE.Group(); g.top.position.y = -1.2; g.head.add(g.top);
  return g;
}
const poseFox = () => makeFox();
