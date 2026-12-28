// The stage and the ground: six-sided tiles, as in the main game. The dust on the floor of the house is made of the same tiles, only smaller.
const $ = id => document.getElementById(id), clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, smooth = t => { t = clamp(t); return t * t * (3 - 2 * t); };
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
let clock = 0, renderer;
try { renderer = new THREE.WebGLRenderer({ canvas: $('view'), antialias: true, powerPreference: 'high-performance' }); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.toneMapping = THREE.NeutralToneMapping; renderer.localClippingEnabled = true; } catch { renderer = null; }
const camera = new THREE.PerspectiveCamera(42, 1, .4, 200);
// Two scenes: the island and the inside of the house. Pip and the sparks move from one to the other.
function stage(sky, ground, shadowSize, reach) {
  const s = new THREE.Scene(); s.background = new Color(sky); s.hemi = new THREE.HemisphereLight('#e8f4ff', ground, 1.65); s.sun = new THREE.DirectionalLight('#fff1dc', 2.5);
  s.sun.castShadow = true; s.sun.shadow.mapSize.set(shadowSize, shadowSize); s.sun.shadow.bias = -.0005; s.sun.shadow.normalBias = .05; Object.assign(s.sun.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 1, far: 75 }); s.add(s.hemi, s.sun, s.sun.target); return s;
}
const isle = stage('#bfe6f2', '#a9c98e', 2048, 20), room = stage('#6b4a35', '#c9a27a', 1024, 9);
isle.fog = new THREE.Fog('#bfe6f2', 48, 120);

// Where things are. The plot is a rectangle, everything else a point.
const PLOT = { x: 0, z: -6, w: 5.6, d: 4.7 }, DOOR = [0, -2.3], PLAN = [6.9, -1.6], STORE = [-7.6, -2.6], STALL = [-7.6, 7.4], PIER = [1.5, 17.5], START = [1, 9.5];
const BEDS = [[9.6, 3], [14, 3], [9.6, 6.8], [14, 6.8]];
const PATHS = [[[1.5, 18], [1, 9], [0, 3], [0, -1.6]], [[0, 3], [6.8, 4.9], [16.5, 4.9]], [[1, 8], [-3, 8.6], [-7, 9.6]], [[0, 0], [6.6, -.2]]];
const HEX = .55, WIDE = HEX * Math.sqrt(3), ROW = HEX * 1.5, NI = 60, NJ = 56, STEP = .14;
const shore = a => 21.5 + 1.6 * Math.sin(a * 2 + .6) + 1.1 * Math.sin(a * 3 + 2) + .5 * Math.sin(a * 7);
const outAt = (x, z) => Math.hypot(x * .92, z * 1.08) / shore(Math.atan2(z, x));
function wayTo(x, z) { let best = 9; for (const line of PATHS) for (let i = 1; i < line.length; i++) { const [ax, az] = line[i - 1], [bx, bz] = line[i], dx = bx - ax, dz = bz - az, t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)); best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t)); } return best; }
const inPlot = (x, z, m = 0) => Math.abs(x - PLOT.x) < PLOT.w + m && Math.abs(z - PLOT.z) < PLOT.d + m;
function terrain(x, z) {
  const k = outAt(x, z), flat = smooth((Math.hypot(Math.max(0, Math.abs(x - PLOT.x) - PLOT.w), Math.max(0, Math.abs(z - PLOT.z) - PLOT.d)) - 1) / 3) * smooth((Math.hypot(Math.max(0, Math.abs(x - 11.8) - 4), Math.max(0, Math.abs(z - 4.9) - 3.4)) - .8) / 3) * smooth((Math.hypot(x - STALL[0], z - STALL[1]) - 3) / 3) * smooth((wayTo(x, z) - 1) / 2);
  const hill = 1.12 + (.38 + .42 * Math.sin(x * .33 + 1) * Math.cos(z * .29) + .3 * Math.sin(x * .13 - z * .21)) * flat * smooth((1 - k) * 4); return Math.round((k < .88 ? hill : mix(hill, -.6, smooth((k - .88) / .17))) / STEP) * STEP;
}
const heights = new Map(), spot = (i, j) => [(i - (NI - 1) / 2 + (j & 1 ? .25 : -.25)) * WIDE, (j - (NJ - 1) / 2) * ROW];
function tileAt(x, z) { const jj = Math.round(z / ROW + (NJ - 1) / 2); let best = 1e9, a = 0; for (let j = jj - 1; j <= jj + 1; j++) { const i = Math.round(x / WIDE + (NI - 1) / 2 - (j & 1 ? .25 : -.25)), [px, pz] = spot(i, j), d = (px - x) ** 2 + (pz - z) ** 2; if (d < best) { best = d; a = j * NI + i; } } return a; }
const ground = (x, z) => heights.get(tileAt(x, z)) ?? -.4;

const NOISE = `
float hash2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float noise2(vec2 x){vec2 i=floor(x),f=fract(x);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(hash2(i),hash2(i+vec2(1,0)),f.x),mix(hash2(i+vec2(0,1)),hash2(i+vec2(1,1)),f.x),f.y);}`;
const DUST = { uLow: { value: new Color('#b9a78f') }, uHigh: { value: new Color('#efe6d6') }, uTool: { value: new THREE.Vector4(0, 0, 1, 0) } };
function grounded(id, material, vert, frag, normal = '') {
  material.customProgramCacheKey = () => id;
  material.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uTime: ART.time }, DUST);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vW;uniform float uTime;${vert[0]}`).replace('#include <begin_vertex>', `#include <begin_vertex>\n${vert[1]}\nvW=transformed;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vW;uniform float uTime;uniform vec3 uLow,uHigh;uniform vec4 uTool;${frag[0]}${NOISE}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\nfloat px=length(fwidth(vW.xz)),fine=1.-smoothstep(.02,.09,px),mid=1.-smoothstep(.1,.4,px);${frag[1]}`).replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${normal}`);
  };
  return material;
}
// One tile. rings: [radius, height, how far the surface leans outwards]; the first is the middle.
function hexShape(rings) {
  const p = [0, rings[0][1], 0], n = [0, 1, 0], ix = [];
  rings.slice(1).forEach(([r, y, lean], q) => { for (let i = 0; i < 6; i++) { const a = (i + .5) * Math.PI / 3, c = Math.cos(a), s = Math.sin(a), u = 1 + q * 6, m = (i + 1) % 6; p.push(c * r, y, s * r); n.push(c * Math.sin(lean), Math.cos(lean), s * Math.sin(lean)); if (!q) ix.push(0, u + m, u + i); else ix.push(u - 6 + i, u - 6 + m, u + i, u - 6 + m, u + m, u + i); } });
  return { p: new THREE.Float32BufferAttribute(p, 3), n: new THREE.Float32BufferAttribute(n, 3), ix };
}
function tiles(shape, material, attrs, count) { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', shape.p); g.setAttribute('normal', shape.n); g.setIndex(shape.ix); g.instanceCount = count; for (const [k, [array, size]] of Object.entries(attrs)) g.setAttribute(k, new THREE.InstancedBufferAttribute(array, size)); const m = new THREE.Mesh(g, material); m.frustumCulled = false; m.receiveShadow = true; return m; }

// The island: grass, beach, trodden paths.
const grassy = [];   // free grass tiles, for flowers
{
  const xz = [], gs = [], col = [], kind = [], c = new Color(), grass = ['#7cc25a', '#69b34c', '#93cf66'].map(v => new Color(v)), sand = new Color('#f2dba4'), path = new Color('#dcb97e'), q = rnd01(7);
  for (let j = 0; j < NJ; j++) for (let i = 0; i < NI; i++) {
    const [x, z] = spot(i, j), k = outAt(x, z), r = q(); if (k > 1.05) continue; const g = terrain(x, z), way = wayTo(x, z) < .95, n = Math.sin(x * .5 + Math.sin(z * .4) * 2) * Math.cos(z * .45), beach = k > .9; heights.set(j * NI + i, g);
    if (beach) c.copy(sand); else if (way) c.copy(path); else { c.copy(grass[0]).lerp(n > 0 ? grass[2] : grass[1], Math.abs(n) * .8); if (inPlot(x, z)) c.lerp(new Color('#c9b06a'), .22); else grassy.push([x, z, g]); }
    c.multiplyScalar(.94 + r * .12); xz.push(x, z); gs.push(g); col.push(c.r, c.g, c.b); kind.push(beach || way ? 1 : 0);
  }
  const mat = grounded('land', new THREE.MeshStandardMaterial({ roughness: .95 }), ['attribute vec2 aXZ;attribute float aG,aKind;attribute vec3 aCol;varying vec3 vCol;varying vec2 vL;varying float vKind;', `vCol=aCol;vKind=aKind;vL=position.xz;transformed=vec3(position.x*${HEX}+aXZ.x,position.y+aG,position.z*${HEX}+aXZ.y);`], ['varying vec3 vCol;varying vec2 vL;varying float vKind;', `
vec2 al=abs(vL);float hd=max(al.x,al.x*.5+al.y*.866)/.866,n1=noise2(vW.xz*1.1),n2=noise2(vW.xz*3.3+5.),n3=noise2(vW.xz*23.);diffuseColor.rgb=vCol;
if(vKind<.5){float blades=noise2(vec2(vW.x*31.+n2*3.,vW.z*11.))*.6+noise2(vec2(vW.x*13.,vW.z*37.+n1*4.))*.4;diffuseColor.rgb*=1.+(n2-.5)*.14*mid+(blades-.5)*.36*fine;}else diffuseColor.rgb*=1.+(n2-.5)*.12*mid+(n3-.5)*.18*fine;
diffuseColor.rgb*=1.-.13*smoothstep(.86,1.,hd)*mid;`]);
  isle.add(tiles(hexShape([[0, 0, 0], [.9, 0, .02], [1, -.055, .9], [1, -1.7, 1.57]]), mat, { aXZ: [new Float32Array(xz), 2], aG: [new Float32Array(gs), 1], aCol: [new Float32Array(col), 3], aKind: [new Float32Array(kind), 1] }, gs.length));
}
const sea = new THREE.Mesh(new THREE.CircleGeometry(200, 48).rotateX(-Math.PI / 2), grounded('sea', new THREE.MeshStandardMaterial({ color: '#4fbcd8', roughness: .3 }), ['', ''], ['', 'float w1=noise2(vW.xz*.35+uTime*.12),w2=noise2(vW.xz*1.3-uTime*.25);diffuseColor.rgb*=.93+.12*w1+.08*(w2-.5)*mid+.25*smoothstep(.76,.82,w1*.55+w2*.45)*mid;'], 'normal=normalize(normal+(viewMatrix*vec4((w2-.5)*.25*mid,0.,(w1-.5)*.25*mid,0.)).xyz);'));
sea.position.y = -.35; sea.receiveShadow = true; isle.add(sea);

// The dust on the floor: small tiles, each with its own depth. D0 is how deep it was laid, D what is left.
const DHEX = .3, DW = DHEX * Math.sqrt(3), DR = DHEX * 1.5, DI = 24, DJ = 19, DN = DI * DJ, D = new Float32Array(DN), D0 = new Float32Array(DN), DX = new Float32Array(DN * 2);
for (let j = 0; j < DJ; j++) for (let i = 0; i < DI; i++) { DX[(j * DI + i) * 2] = (i - (DI - 1) / 2 + (j & 1 ? .25 : -.25)) * DW; DX[(j * DI + i) * 2 + 1] = (j - (DJ - 1) / 2) * DR; }
const dust = tiles(hexShape([[0, .03, 0], [.62, .01, .12], [1.12, -.06, .45], [1.2, -9, .9]]), grounded('dust', new THREE.MeshStandardMaterial({ roughness: 1 }), ['attribute vec2 aXZ;attribute float aD;varying float vUp,vTile;', `
float wide=mix(.45,1.04,smoothstep(0.,.16,aD));vUp=position.y<-5.?0.:max(0.,aD+position.y*min(1.,aD/.2));vTile=fract(sin(dot(aXZ,vec2(12.9898,78.233)))*43758.5453);
transformed=aD<=0.?vec3(0.,-9.,0.):vec3(position.x*wide*${DHEX}+aXZ.x,position.y<-5.?.0:vUp,position.z*wide*${DHEX}+aXZ.y);`], ['varying float vUp,vTile;', `
float h1=noise2(vW.xz*3.1),h2=noise2(vW.xz*11.+vW.y*5.),h3=noise2(vW.xz*37.);float hair=smoothstep(.12,.0,abs(noise2(vW.xz*vec2(9.,5.)+h1*4.)-.5));diffuseColor.rgb=mix(uLow,uHigh,smoothstep(.02,.24,vUp+(h2-.5)*.1))*(.96+.04*vTile+(h1-.5)*.14+(h2-.5)*.14*mid+(h3-.5)*.2*fine+.1*hair*mid);diffuseColor.rgb+=.1*uTool.w*(1.-smoothstep(uTool.z*.5,uTool.z,distance(vW.xz,uTool.xy)));`],
  'float f1=noise2(vW.xz*17.),f2=noise2(vW.xz*17.+vec2(.25,0.)),f3=noise2(vW.xz*17.+vec2(0.,.25));normal=normalize(normal+(viewMatrix*vec4((f1-f2)*.5*mid,0.,(f1-f3)*.5*mid,0.)).xyz);'), { aXZ: [DX, 2], aD: [D, 1] }, DN);
dust.geometry.attributes.aD.setUsage(THREE.DynamicDrawUsage); room.add(dust);
let dustFull = 1, dustLeft = 0;
const sendDust = () => { dust.geometry.attributes.aD.needsUpdate = true; dust.visible = dustLeft > 0; };
function layDust(w, d, seed, rest) {
  const q = rnd01(seed); dustFull = dustLeft = 0;
  for (let a = 0; a < DN; a++) { const x = DX[a * 2], z = DX[a * 2 + 1], inside = Math.abs(x) < w / 2 - .12 && z > -d / 2 + .1 && z < d / 2 - 1.1, n = .5 + .5 * Math.sin(x * 1.3 + seed) * Math.cos(z * 1.7 + seed * 2), r = q(); D0[a] = inside && n + r * .25 > .28 ? .07 + .2 * n * n + r * .07 : 0; D[a] = rest ? (rest[a] === '1' ? D0[a] : 0) : D0[a]; if (D0[a]) dustFull++; if (D[a]) dustLeft++; }
  sendDust();
}
// Sweeping. Returns how many tiles became clean.
function sweep(x, z, r, rate, dt) { let bare = 0; for (let a = 0; a < DN; a++) if (D[a]) { const q = 1 - ((DX[a * 2] - x) ** 2 + (DX[a * 2 + 1] - z) ** 2) / (r * r); if (q <= 0) continue; D[a] -= rate * dt * Math.sqrt(q); if (D[a] < .035) { D[a] = 0; bare++; dustLeft--; } } if (bare || dustLeft) sendDust(); return bare; }
const dustAt = (x, z) => { for (let a = 0; a < DN; a++) if (D[a] && (DX[a * 2] - x) ** 2 + (DX[a * 2 + 1] - z) ** 2 < .06) return true; return false; };
const packDust = () => Array.from(D, v => v ? 1 : 0).join('');
