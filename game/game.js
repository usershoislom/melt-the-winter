// The world: land and what lies on it, Pip, melting, finds, one step and one picture of the game.
const SIZE = 125, N = 250, CELL = SIZE / N, V = N + 1, CAMP = { x: 0, z: 7 };
// Balance. TOOL: sweeping radius and metres per second. TANK: how much fits, and PAY what a full load pays.
const TOOL = [[1.5, 3.4], [2, 3.6], [2.5, 3.9], [3.1, 4.4], [3.9, 5.2]], TANK = [90, 200, 360, 580, 860], BOOTS = [6.3, 7.6, 9, 10.9];
const OWN = 30, MASTER = 50, FEVER = 14, SETPRIZE = 100, FIRSTLOAD = 26;
let W = ISLES[0], SITES = W.sites, LOOT = W.loot, PRICE = W.price, PAY = W.pay;
// What belongs to one island; everything else in the state goes with Pip.
const freshIsle = () => ({ fill: 0, tool: 0, pack: 0, house: 0, mill: 0, light: 0, found: [], got: [], decor: {}, heat: 0, time: 0, work: 0, won: 0, half: 0, near: 0, snow: '', grain: 80, grid: N, x: null, z: null, clean: [] });
const fresh = () => ({ v: 1, isle: 0, open: 0, saves: [], coins: 0, met: [], finds: {}, closet: [], wear: {}, quest: null, asked: 0, boots: 0, jobs: 0, puzzles: 0, caught: 0, tut: 0, zoom: 1, goals: goalsFor(7), own: [], reward: '', limit: 60, day: { d: '', s: 0, extra: 0, jobs: 0, coins: 0 }, days: [], n: 0, prev: null, miss: [], log: [], sk: {}, ...freshIsle() });
const cap = () => S.tut < 3 ? FIRSTLOAD : TANK[S.pack];
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, smooth = t => { t = clamp(t); return t * t * (3 - 2 * t); };

const SKY = [0, 0].map(() => new Color()), SEA = [0, 0].map(() => new Color()), WARM = [0, 0].map(() => new Color());
// Land and snow live on one grid.
const shore = (x, z) => W.shore(Math.atan2(z, x)), pondAt = (x, z) => W.pond ? Math.hypot(x - W.pond[0], z - W.pond[1]) / W.pond[2] : 9;
function ground(x, z) {
  const r = Math.hypot(x, z), k = r / shore(x, z), flat = smooth((Math.hypot(x - CAMP.x, z - CAMP.z) - 4) / 6);
  const p = pondAt(x, z), hill = 1.1 + W.hill(x, z) * flat * smooth((1 - k) * 4) * smooth((p - 1) * 1.5);
  return k < .86 ? hill - .8 * smooth((1.08 - p) * 3) : mix(hill, -1.6, smooth((k - .86) / .3));
}
const at = (i, j) => j * V + i, wx = i => i * CELL - SIZE / 2;
const J = Float32Array.from({ length: V * V * 2 }, (_, i) => (Math.sin(i * 127.1 + 3.7) * 43758.5453 % 1) * .08 * CELL);
// G: height of the ground, D: how deep it is covered, B: when it was laid bare.
const G = new Float32Array(V * V), D = new Float32Array(V * V);
// The cover again, as a picture for the graphics chip: it draws a smooth edge between the points of the grid.
const C8 = new Uint8Array(V * V), coverMap = new THREE.DataTexture(C8, V, V, THREE.RedFormat); coverMap.magFilter = coverMap.minFilter = THREE.LinearFilter; coverMap.unpackAlignment = 1;
const cover8 = a => { C8[a] = Math.min(255, D[a] * 640); };
let volume0 = 0, volume = 0, clock = 0;
function layFreshSnow() {
  for (let j = 0; j < V; j++) for (let i = 0; i < V; i++) {
    const x = wx(i), z = wx(j), k = Math.hypot(x, z) / shore(x, z), c = Math.hypot(x - CAMP.x, z - CAMP.z);
    let d = (.95 + .3 * Math.sin(x * .5 + z * .23) * Math.cos(z * .41) + 1.4 * smooth(c / 44) + .1 * Math.sin(x * 1.9 + Math.sin(z * 1.1) * 1.4) * Math.sin(z * 1.6 + x * .4)) * smooth((.97 - k) * 9) * smooth((c - 3.9) / 2.2) * smooth((pondAt(x, z) - 1.02) * 4);
    if (W.deep > 1 && d > .1) d *= W.deep + .1 * Math.sin(i * 2.7 + j * 1.3) * Math.cos(j * 2.1 - i * .9);
    for (const [kind, lx, lz] of LOOT) if (kind !== 'pile') { const q = (x - lx) ** 2 + (z - lz) ** 2; if (q < 9) d += .5 * Math.exp(-q / 1.6) * (k < .97 ? 1 : 0); }
    D[at(i, j)] = d < .06 ? 0 : d;
  }
}
// The island is divided into nine meadows, each with its own progress.
const ZONES = 9, Z = new Uint8Array(V * V), zoneFull = new Float64Array(ZONES), zoneLeft = new Float64Array(ZONES); let spots = [];
function layZones() {
  spots = [[CAMP.x, CAMP.z]]; for (let i = 0; i < 8; i++) { const a = i * .7854 + W.turn, q = i % 2 ? 34 : 25; spots.push([Math.cos(a) * q, Math.sin(a) * q]); }
  for (let j = 0; j < V; j++) for (let i = 0; i < V; i++) { const x = wx(i) + Math.sin(j * .21) * 1.4, z = wx(j) + Math.sin(i * .19) * 1.4; let best = 1e9, k = 0; spots.forEach((p, n) => { const d = (x - p[0]) ** 2 + (z - p[1]) ** 2; if (d < best) { best = d; k = n; } }); Z[at(i, j)] = k; }
}
function sumZones(into) { into.fill(0); for (let a = 0; a < D.length; a++) if (D[a]) into[Z[a]] += D[a]; for (let k = 0; k < ZONES; k++) into[k] *= CELL * CELL; return into.reduce((p, q) => p + q, 0); }
const zoneDone = k => clamp(1 - zoneLeft[k] / zoneFull[k]);
const cellAt = (x, z) => at(clamp(Math.round((x + SIZE / 2) / CELL), 0, N), clamp(Math.round((z + SIZE / 2) / CELL), 0, N));
const depth = (x, z) => D[cellAt(x, z)], bareFor = (x, z) => { const a = cellAt(x, z); return D[a] ? 0 : clock - B[a]; };
const left = () => volume / volume0;

// Scene
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas: $('view'), antialias: true, alpha: true, powerPreference: 'high-performance' }); } catch { renderer = null; }
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(42, 1, .4, 240);
scene.fog = new THREE.Fog('#c3d8e8', 52, 145);
const hemi = new THREE.HemisphereLight('#dfefff', '#9dbbd6', 1.5), sun = new THREE.DirectionalLight('#fff1dc', 2.2);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0005; sun.shadow.normalBias = .05;
Object.assign(sun.shadow.camera, { left: -21, right: 21, top: 21, bottom: -21, near: 1, far: 75 });
scene.add(hemi, sun, sun.target);

// The grid is cut into tiles, so that only what the camera sees is drawn.
const TILE = 25, TILES = N / TILE;
function gridMesh(material, more = []) {
  const attrs = ['position', 'normal', 'color'].map(k => [k, new THREE.BufferAttribute(new Float32Array(V * V * 3), 3)]).concat(more), g = new THREE.Group(); g.attrs = Object.fromEntries(attrs); attrs.forEach(([, a]) => a.setUsage(THREE.DynamicDrawUsage)); g.tiles = [];
  for (let q = 0; q < TILES; q++) for (let p = 0; p < TILES; p++) {
    const ix = []; for (let j = q * TILE; j < (q + 1) * TILE; j++) for (let i = p * TILE; i < (p + 1) * TILE; i++) { const a = at(i, j), b = a + 1, c = a + V, d = c + 1; ix.push(a, c, b, b, c, d); }
    const t = new THREE.BufferGeometry(); attrs.forEach(([k, a]) => t.setAttribute(k, a)); t.setIndex(ix); t.boundingSphere = new THREE.Sphere(new Vector3(wx((p + .5) * TILE), 1, wx((q + .5) * TILE)), TILE * CELL * .74 + 3);
    const m = new THREE.Mesh(t, material); m.receiveShadow = true; m.q = q; m.p = p; g.add(m); g.tiles.push(m);
  }
  scene.add(g); return g;
}
// The finest detail of land and snow is computed for every point of the picture, so it stays sharp however near the camera comes.
const NOISE = `
float hash2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float noise2(vec2 x){vec2 i=floor(x),f=fract(x);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(hash2(i),hash2(i+vec2(1,0)),f.x),mix(hash2(i+vec2(0,1)),hash2(i+vec2(1,1)),f.x),f.y);}
float cloud(vec2 p){float s=0.,a=.53;for(int i=0;i<4;i++){s+=a*noise2(p);p=mat2(.8,.6,-.6,.8)*p*2.03+17.;a*=.5;}return s;}`;
const LOOK = { uTime: ART.time, uKind: { value: 0 }, uWet: { value: 1 }, uSoil: { value: new Color() }, uWater: { value: new Color('#5fb4dc') }, uCover: { value: coverMap } };
const EDGE = `uniform sampler2D uCover;
float cover(vec2 w){vec2 p=(w+${(SIZE / 2).toFixed(1)})*${(1 / CELL).toFixed(1)}+.5,i=floor(p-.5)+.5,f=p-i,a=f*f,b=a*f;vec2 w0=(1.-3.*f+3.*a-b)/6.,w1=(4.-6.*a+3.*b)/6.,w3=b/6.,w2=1.-w0-w1-w3,g0=w0+w1,g1=w2+w3,h0=(i-1.+w1/g0)/${V}.,h1=(i+1.+w3/g1)/${V}.;return g0.y*(g0.x*texture2D(uCover,h0).r+g1.x*texture2D(uCover,vec2(h1.x,h0.y)).r)+g1.y*(g0.x*texture2D(uCover,vec2(h0.x,h1.y)).r+g1.x*texture2D(uCover,h1).r);}`;
let kinds = 0;
function grounded(material, pars, color, more) {
  const id = 'ground' + kinds++; material.customProgramCacheKey = () => id;
  material.onBeforeCompile = s => {
    Object.assign(s.uniforms, LOOK);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vW;${pars[0]}`).replace('#include <begin_vertex>', `#include <begin_vertex>\nvW=position;${pars[1]}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vW;uniform float uTime,uKind,uWet;uniform vec3 uSoil,uWater;${pars[2]}${NOISE}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\nfloat px=length(fwidth(vW.xz)),fine=1.-smoothstep(.02,.09,px),mid=1.-smoothstep(.1,.4,px);${color}`);
    for (const [k, v] of Object.entries(more)) s.fragmentShader = s.fragmentShader.replace(`#include <${k}>`, `#include <${k}>\n${v}`);
  };
  return material;
}
const bornAttr = new THREE.BufferAttribute(new Float32Array(V * V), 1), B = bornAttr.array;
// Bare ground is wet first; the water breaks up into puddles and soaks in, then earth, then grass comes through.
const land = gridMesh(grounded(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95 }), ['attribute float born;varying float vBorn;', 'vBorn=born;', 'varying float vBorn;'], `
float age=max(0.,uTime-vBorn),n1=cloud(vW.xz*.8),n2=cloud(vW.xz*2.9+5.),n3=noise2(vW.xz*23.),grassy=smoothstep(.0,.07,diffuseColor.g-max(diffuseColor.r*.86,diffuseColor.b*.98));
if(uKind>2.5)grassy=1.-smoothstep(.42,.5,diffuseColor.r);
float blades=noise2(vec2(vW.x*31.+n2*3.,vW.z*11.))*.6+noise2(vec2(vW.x*13.,vW.z*37.+n1*4.))*.4;
vec3 lawn=diffuseColor.rgb*(1.+(n1-.5)*.16*mid+(n2-.5)*.2*mid+(blades-.5)*.42*fine*grassy+(n3-.5)*.16*fine*(1.-grassy));
vec3 soil=uSoil*(.78+.3*n2+.34*(n3-.5)*fine);
float grown=mix(smoothstep(0.,.5,age*.27-.5-n2*.9-n1*.35),1.,(1.-grassy));
float wet=smoothstep(0.,.22,1.-age*.36+(n1-.5)*1.7+(n2-.5)*.6)*uWet;
diffuseColor.rgb=mix(soil,lawn,grown);diffuseColor.rgb*=1.-.3*clamp(1.6-age*.3,0.,1.);
diffuseColor.rgb=mix(diffuseColor.rgb,uWater,wet*.72);`, {
  roughnessmap_fragment: 'roughnessFactor=mix(roughnessFactor,.06,wet);',
  normal_fragment_maps: 'vec2 wv=vW.xz*7.;float rp=sin(wv.x*1.7+uTime*5.+n2*6.)*cos(wv.y*1.5-uTime*4.);normal=normalize(normal+(viewMatrix*vec4(rp*.16*wet+(noise2(vW.xz*9.+.3)-n2)*.0,0.,rp*.12*wet,0.)).xyz);',
  opaque_fragment: ''
}), [['born', bornAttr]]);
// uKind: 0 snow, 1 leaves, 2 sand, 3 moon dust.
const snow = gridMesh(grounded(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .62 }), ['', '', EDGE], `
float lie=cover(vW.xz)+(cloud(vW.xz*3.)-.5)*.2;if(lie<.3)discard;
float h1=noise2(vW.xz*2.1),h2=noise2(vW.xz*7.),h3=noise2(vW.xz*29.);
if(uKind<.5)diffuseColor.rgb*=.95+.06*h1+(h2-.5)*.07*mid+(h3-.5)*.08*fine;
else if(uKind<1.5){vec2 g=vW.xz*4.6+vec2(h1,h2)*1.3,c=floor(g);float best=9.,id=0.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 o=vec2(x,y),q=c+o;float k=hash2(q+7.),a=k*6.28;vec2 d=g-(q+vec2(hash2(q),hash2(q+3.))*.8+.1);d=mat2(cos(a),-sin(a),sin(a),cos(a))*d;float v=length(d*vec2(1.,1.9))-k*.25;if(v<best){best=v;id=k;}}
vec3 pick=id<.3?vec3(.80,.13,.012):id<.55?vec3(.93,.36,.015):id<.8?vec3(.95,.55,.05):vec3(.5,.07,.02);diffuseColor.rgb=mix(diffuseColor.rgb,mix(diffuseColor.rgb*.55,pick*(.75+.4*h3),smoothstep(.72,.5,best)),mid*.8);}
else if(uKind<2.5)diffuseColor.rgb*=.97+.1*(sin((vW.x*.6+vW.z+h1*1.6)*7.5)*.5)*mid+(h3-.5)*.16*fine+(noise2(vW.xz*90.)-.5)*.14*fine;
else diffuseColor.rgb*=.94+.1*h1+(h2-.5)*.1*mid+(h3-.5)*.14*fine;`, {
  normal_fragment_maps: 'float e1=noise2(vW.xz*3.1),e2=noise2(vW.xz*3.1+vec2(.22,0.)),e3=noise2(vW.xz*3.1+vec2(0.,.22)),f1=noise2(vW.xz*17.),f2=noise2(vW.xz*17.+vec2(.25,0.)),f3=noise2(vW.xz*17.+vec2(0.,.25));normal=normalize(normal+(viewMatrix*vec4((e1-e2)*.55*mid+(f1-f2)*.32*fine,0.,(e1-e3)*.55*mid+(f1-f3)*.32*fine,0.)).xyz);',
  emissivemap_fragment: 'if(uKind<.5||uKind>2.5){vec2 sp=vW.xz*15.;float s=hash2(floor(sp)),tw=smoothstep(.55,1.,sin(uTime*(1.+s*2.)+s*90.))*step(.965,s)*smoothstep(.42,.1,length(fract(sp)-.5));totalEmissiveRadiance+=(uKind<.5?vec3(.75,.9,1.):vec3(1.,.8,.4))*tw*mid*.9;}'
}));
snow.tiles.forEach(t => { t.castShadow = true; });
// A bare tile needs no snow, and a fully covered one needs no ground.
let tileCheck = 0;
function hideBare() { const t = snow.tiles[tileCheck = (tileCheck + 1) % snow.tiles.length]; let any = false, bare = false; for (let j = Math.max(0, t.q * TILE - 3); j <= Math.min(N, (t.q + 1) * TILE + 3) && !(any && bare); j++) for (let i = Math.max(0, t.p * TILE - 3); i <= Math.min(N, (t.p + 1) * TILE + 3); i++) if (D[at(i, j)]) any = true; else bare = true; t.visible = any; land.tiles[tileCheck].visible = bare; }
const TINT = new Color();
function shape(mesh, height, paint, i0 = 0, i1 = N, j0 = 0, j1 = N) {
  const { position: p, normal: n, color: c } = mesh.attrs, col = TINT, from = at(i0, j0) * 3, size = (at(i1, j1) + 1) * 3 - from;
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
    const a = at(i, j), h = height(a);
    p.array[a * 3] = wx(i) + J[a * 2]; p.array[a * 3 + 1] = h; p.array[a * 3 + 2] = wx(j) + J[a * 2 + 1];
    let nx = height(at(Math.max(0, i - 1), j)) - height(at(Math.min(N, i + 1), j)), nz = height(at(i, Math.max(0, j - 1))) - height(at(i, Math.min(N, j + 1))), ny = 2 * CELL;
    const l = Math.hypot(nx, ny, nz); n.array[a * 3] = nx / l; n.array[a * 3 + 1] = ny / l; n.array[a * 3 + 2] = nz / l;
    paint(col, a, i, j); col.toArray(c.array, a * 3);
  }
  for (const a of [p, n, c]) { a.addUpdateRange(from, size); a.needsUpdate = true; }
}
// The surface is drawn a little softer than it is, so that walls and ruts are round.
const U = new Float32Array(V * V);
function soften(i0 = 0, i1 = N, j0 = 0, j1 = N) { for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const l = i ? -1 : 0, r = i < N ? 1 : 0, u = j ? -V : 0, d = j < N ? V : 0, a = at(i, j); U[a] = (D[a] * 4 + (D[a + l] + D[a + r] + D[a + u] + D[a + d]) * 2 + D[a + u + l] + D[a + u + r] + D[a + d + l] + D[a + d + r]) / 16 - .03; } }
const snowTop = a => G[a] + U[a];
const SNOWA = new Color(), SNOWB = new Color(), LEAVES = LEAF.map(c => new Color(c)), MULCH = new Color('#a8522a');
const paintSnow = (c, a) => W.litter ? c.copy(LEAVES[(a * 7919 >> 3) % 6]).lerp(MULCH, .6).multiplyScalar(.6 + .4 * smooth(D[a] / .8)) : c.copy(SNOWA).lerp(SNOWB, smooth(U[a] / .8));
let GRASS = W.grass.map(c => new Color(c));
const SAND = new Color(), PATH = new Color('#e9c98a');
function paintLand(c, a, i, j) {
  const x = wx(i), z = wx(j), k = Math.hypot(x, z) / shore(x, z), w = Math.sin(x * .7 + Math.sin(z * .5) * 2) * Math.cos(z * .6);
  c.copy(GRASS[0]).lerp(w > 0 ? GRASS[2] : GRASS[1], Math.abs(w)).lerp(PATH, .85 * (1 - smooth((Math.hypot(x - CAMP.x, z - CAMP.z) - 2.9) / 1.6))).lerp(SAND, Math.max(smooth((k - .83) / .06), smooth((1.3 - pondAt(x, z)) * 6)));
}
const sea = new THREE.Mesh(new THREE.CircleGeometry(260, 64).rotateX(-Math.PI / 2), grounded(new THREE.MeshStandardMaterial({ color: '#9cc4d8', roughness: .3 }), ['', '', ''], 'float w1=noise2(vW.xz*.35+uTime*.12),w2=noise2(vW.xz*1.3-uTime*.25);diffuseColor.rgb*=.93+.12*w1+.08*(w2-.5)*mid+.25*smoothstep(.76,.82,w1*.55+w2*.45)*mid;', { normal_fragment_maps: 'normal=normalize(normal+(viewMatrix*vec4((w2-.5)*.25*mid,0.,(w1-.5)*.25*mid,0.)).xyz);' }));
sea.position.y = -.35; sea.receiveShadow = true; scene.add(sea);
const foam = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .5 })); foam.frustumCulled = false; scene.add(foam);
function layFoam() { const p = [], ix = []; for (let i = 0; i <= 160; i++) { const a = i / 160 * Math.PI * 2, r = W.shore(a > Math.PI ? a - Math.PI * 2 : a); for (const k of [1.0, 1.06]) p.push(Math.cos(a) * r * k, -.3, Math.sin(a) * r * k); if (i < 160) { const b = i * 2; ix.push(b, b + 2, b + 1, b + 1, b + 2, b + 3); } } foam.geometry.dispose(); foam.geometry = new THREE.BufferGeometry(); foam.geometry.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); foam.geometry.setIndex(ix); }

// Everything that stands on the island lives in one group, so that sailing away can throw it out.
let flags = [], sweeps = [], ending = null, world = new THREE.Group(), floes = [], bumps = [], pines = [], plants = [], beds = [], builds = {}, decor = {}, loot = [], camp0, boat, R;
scene.add(world);
const mat4 = new Matrix4(), quat = new Quaternion(), turn = new Euler(), up = new Vector3(0, 1, 0), v1 = new Vector3(), v2 = new Vector3();
const place = (m, x, z, r = 0) => { m.position.set(x, ground(x, z), z); m.rotation.y = r; world.add(m); return m; };
// Trees keep a white cap until the snow around them has gone; the rest of the plants come up on bare ground.
const free = (x, z, d) => Math.hypot(x, z) < shore(x, z) * .84 && Math.hypot(x - CAMP.x, z - CAMP.z) > 5.4 && pondAt(x, z) > 1.35 && Object.values(SITES).every(s => Math.hypot(x - s[0], z - s[1]) > 4) && LOOT.every(l => Math.hypot(x - l[1], z - l[2]) > d) && bumps.every(b => Math.hypot(x - b.x, z - b.z) > d);
function growTrees() {
  if (W.floe) for (let i = 0; i < 44; i++) { const a = R() * 6.28, r = 60 + R() * 38, s = 1.2 + R() * 2.6, m = solid([part(new THREE.CylinderGeometry(1, .92, .5, 9), W.floe[i % 2], [0, 0, 0], [s, 1, s * (.7 + R() * .4)], [0, R() * 3, 0])]); m.position.set(Math.cos(a) * r, -.25, Math.sin(a) * r); m.phase = R() * 6; m.castShadow = false; floes.push(m); world.add(m); }
  for (let t = 0; pines.length < 62 && t < 3000; t++) {
    const x = (R() - .5) * 98, z = (R() - .5) * 98; if (!free(x, z, 2.1)) continue;
    const m = W.make.stand(pines.length); m.scale.setScalar(.8 + R() * .55); place(m, x, z, R() * 6); pines.push(m); bumps.push({ x, z, r: .5 });
  }
  for (let t = 0; plants.length < 54 && t < 3000; t++) {
    const x = (R() - .5) * 94, z = (R() - .5) * 94; if (!free(x, z, 2.5)) continue;
    const tree = plants.length < 40, m = tree ? W.make.tree(plants.length) : W.make.rock(); place(m, x, z, R() * 6);
    m.tree = tree; m.grow = tree ? 0 : 1; m.size = .75 + R() * .5; m.scale.setScalar(tree ? .001 : m.size); plants.push(m); bumps.push({ x, z, r: .55 });
  }
}
// Flowers and grass: many small plants in a few big batches, one batch for every ninth of the island. They sway in the wind.
const SWAY = surfaced(new THREE.MeshStandardMaterial({ vertexColors: true }), s => { s.vertexShader = s.vertexShader.replace('vAt=position;', 'vAt=position;\n#ifdef USE_INSTANCING\nfloat wd=uTime*1.7+instanceMatrix[3].x*.6+instanceMatrix[3].z*.45;transformed.xz+=vec2(sin(wd),cos(wd*.8))*.11*position.y*position.y*3.;\n#endif'); });
function sowBeds() {
  beds = [];
  for (const [name, tint, n] of W.beds) {
    const cells = Array.from({ length: 9 }, () => []);
    for (let k = 0, t = 0; k < n && t < n * 30; t++) {
      const a = R() * 6.28, r = Math.sqrt(R()) * 46, x = Math.cos(a) * r, z = Math.sin(a) * r; if (r > shore(x, z) * .83 || Math.hypot(x - CAMP.x, z - CAMP.z) < 3.2 || pondAt(x, z) < 1.2 || name !== 'grass' && noiseAt(x, z, n) < .42) continue; k++;
      cells[clamp(Math.floor((x + 46) / 31), 0, 2) + 3 * clamp(Math.floor((z + 46) / 31), 0, 2)].push({ x, z, y: ground(x, z) - .02, s: (name === 'grass' ? .75 : .95) + R() * .7, a: R() * 6, g: 0, w: 2.4 + R() * 3 });
    }
    for (const spots of cells) if (spots.length) { const m = new THREE.InstancedMesh(MODELS(name, tint || undefined), SWAY, spots.length); m.receiveShadow = true; m.spots = spots; m.busy = true; const c = spots.reduce((p, s) => [p[0] + s.x / spots.length, p[1] + s.z / spots.length], [0, 0]); m.boundingSphere = new THREE.Sphere(new Vector3(c[0], 1, c[1]), Math.max(...spots.map(s => Math.hypot(s.x - c[0], s.z - c[1]))) + 2); world.add(m); beds.push(m); }
  }
}
const noiseAt = (x, z, k) => .5 + .5 * Math.sin(x * .33 + k) * Math.cos(z * .29 + k * 1.7);   // flowers grow in patches
let bedTurn = 0;
function plantBeds(dt, all) {
  // One batch out of three in every frame; a batch that has fully grown costs nothing.
  bedTurn = (bedTurn + 1) % 3; beds.forEach((m, q) => {
    if (!all && (m.done || q % 3 !== bedTurn)) return; let hit = false, rest = 0;
    m.spots.forEach((s, i) => { if (s.g < 1 && (all || bareFor(s.x, s.z) > s.w)) { s.g = Math.min(1, s.g + dt * 4.5); hit = true; } else if (!all) { if (s.g < 1) rest++; return; } if (s.g < 1) rest++; const k = s.g * s.s * (1 + .45 * Math.sin(s.g * Math.PI)); mat4.compose(v1.set(s.x, s.y, s.z), quat.setFromAxisAngle(up, s.a), v2.setScalar(k || .0001)); m.setMatrixAt(i, mat4); });
    m.done = !rest && !all; if (hit || all) m.instanceMatrix.needsUpdate = true;
  });
}
const PONDS = new THREE.MeshStandardMaterial({ color: '#35b3d6', roughness: .12 }), BOATX = 6; let boatZ = 0, built = -1;
function makeLock() { const g = solid([part(new THREE.RoundedBoxGeometry(1, 1, 1, 2, .2), C.sun, [0, 0, 0], [.34, .28, .14]), part(new THREE.TorusGeometry(.1, .032, 10, 20, Math.PI), '#8fa3b3', [0, .13, 0]), part(ball, C.ink, [0, .01, .07], [.04, .04, .02]), part(new THREE.BoxGeometry(.03, .1, .03), C.ink, [0, -.05, .065])]); return at3(g, 0, .42, .42); }
function buildWorld(i) {
  if (built >= 0) { scene.remove(world); world.traverse(o => { if (o.geometry && !o.geometry.keep && o.geometry !== bead) o.geometry.dispose(); if (o.isInstancedMesh) o.dispose(); }); world = new THREE.Group(); scene.add(world); }
  built = i; W = ISLES[i]; SITES = W.sites; LOOT = W.loot; PRICE = W.price; PAY = W.pay; GRASS = W.grass.map(c => new Color(c)); R = rnd01(W.seed);
  if (!W.litter) { SNOWA.set(W.low); SNOWB.set(W.high); } SAND.set(W.seaside); LOOK.uKind.value = W.noise; LOOK.uWet.value = W.wet; LOOK.uSoil.value.set(W.soil);
  for (const [l, k] of [[SKY, 'sky'], [SEA, 'sea'], [WARM, 'warm']]) W[k].forEach((c, n) => l[n].set(c));
  floes = []; bumps = []; pines = []; plants = []; loot = []; decor = {}; drops = []; gift = null; snow.tiles[0].material.roughness = W.rough;
  for (let j = 0; j < V; j++) for (let n = 0; n < V; n++) { const a = at(n, j); G[a] = ground(wx(n) + J[a * 2], wx(j) + J[a * 2 + 1]); }
  shape(land, a => G[a], paintLand); layFoam(); layZones(); if (ending) scene.remove(ending); ending = W.end(); ending.visible = false; scene.add(ending); foam.visible = i < 3; growTrees(); sowBeds();
  camp0 = place(camp(i), CAMP.x, CAMP.z); bumps.push({ x: CAMP.x - 2.9, z: CAMP.z - 1.2, r: 1.3 }, { x: CAMP.x + 2.8, z: CAMP.z - 1, r: 1.05 }, { x: CAMP.x, z: CAMP.z, r: .6 });
  builds = Object.fromEntries(Object.entries(SITES).map(([k, [x, z, r]]) => { const m = place(W.make[k](), x, z, r); m.scale.setScalar(1.2); m.traverse(o => { if (o.isMesh) o.own = o.material; }); bumps.push({ x, z, r: 1.7 }); return [k, m]; }));
  if (W.pond) { const [x, z, r] = W.pond, m = new THREE.Mesh(new THREE.CircleGeometry(r * 1.12, 48).rotateX(-Math.PI / 2), PONDS); m.position.set(x, .66, z); m.receiveShadow = true; world.add(m); for (let n = 0; n < 9; n++) { const a = n * 2.4, d = r * (.25 + n % 3 * .25), p = solid([part(new THREE.CylinderGeometry(1, .92, 1, 20, 1, false, .4, 5.7), n % 2 ? '#4f9e46' : '#6cb858', [0, 0, 0], [.55, .05, .5])]); p.position.set(x + Math.cos(a) * d, .7, z + Math.sin(a) * d); world.add(p); if (n % 3 === 0) { const f = model('tulip', '#ff9fc0'); f.position.copy(p.position); f.position.y -= .22; world.add(f); } } bumps.push({ x, z, r: r * 1.02 }); }
  boat = group(model('boat')); boatZ = 48; for (let n = 0; n < 5; n++) boatZ = Math.sqrt((shore(BOATX, boatZ) * 1.02) ** 2 - BOATX ** 2); boat.position.set(BOATX, -.1, boatZ); boat.rotation.y = 1.2; world.add(boat);
  flags = spots.map(([x, z], k) => { let fx = x, fz = z; for (let t = 0; t < 20 && !bumps.every(b => Math.hypot(fx - b.x, fz - b.z) > b.r + .7); t++) { fx = x + Math.cos(t * 1.3) * (1 + t * .25); fz = z + Math.sin(t * 1.3) * (1 + t * .25); } if (!k) { fx = CAMP.x - 1.9; fz = CAMP.z - 3.4; } const f = place(makeFlag(), fx, fz); f.visible = false; return f; });
  guest = null; guestIn = 55; sweeps = [];
}
function dressBuild(k) { const on = S[k] > 0, m = builds[k]; m.traverse(o => { if (o.isMesh) o.material = on ? o.own : o.own === MAT ? GREY : o.own; }); m.rotation.z = on ? 0 : .13; m.position.y = ground(...SITES[k]) - (on ? 0 : .25); if (m.beam) m.beam.visible = on; if (m.fly) { m.fly.position.set(0, 0, 0); if (m.top) { m.top.scale.set(1, on ? 1 : .22, 1); m.top.position.y = on ? 0 : -.1; } } }
const PET = l => isPet(l.kind);
function layLoot() {
  loot.forEach(l => world.remove(l.m)); loot = []; let chests = 0;
  LOOT.forEach(([kind, x, z], id) => {
    const taken = S.got.includes(id), pet = isPet(kind), lock = kind === 'chest' && ++chests % 3 === 0; if (taken && !pet) return;
    const m = new THREE.Group(), body = kind === 'chest' ? makeChest() : model(kind === 'heat' ? W.looks.gem : kind === 'pile' ? W.looks.heap : 'pet.' + kind);
    if (kind === 'chest') body.scale.setScalar(1.35); m.add(body); if (lock) body.add(makeLock()); place(m, x, z, kind === 'chest' ? .4 : 0);
    if (pet && !taken) { m.ice = W.make.cover(); m.add(m.ice); }
    loot.push({ id, kind, x, z, m, body, pet, lock, free: taken, tx: x, tz: z, wait: 0 });
  });
}
// What the child has bought for the island. A thing stands where Pip was looking and can be moved later.
function layDecor() { for (const k in decor) world.remove(decor[k]); decor = {}; for (const k in S.decor) { const [x, z, r] = S.decor[k]; decor[k] = place(makeDecor(k), x, z, r); decor[k].scale.setScalar(1.1); } }
function setDecor(k) {
  let best = null; for (let t = 0; t < 40 && !best; t++) { const a = hero.a + (t % 2 ? 1 : -1) * Math.ceil(t / 2) * .35, d = 3.2 + Math.floor(t / 18) * 1.4, x = hero.x + Math.sin(a) * d, z = hero.z + Math.cos(a) * d; if (Math.hypot(x, z) < shore(x, z) * .84 && Math.hypot(x - CAMP.x, z - CAMP.z) > 4.6 && pondAt(x, z) > 1.3 && bumps.every(b => Math.hypot(x - b.x, z - b.z) > b.r + 1.2) && loot.every(l => l.free || Math.hypot(x - l.x, z - l.z) > 2) && Object.entries(decor).every(([q, m]) => q === k || Math.hypot(x - m.position.x, z - m.position.z) > 2.6)) best = [x, z, Math.atan2(hero.x - x, hero.z - z)]; }
  if (!best) best = [hero.x, hero.z + .1, 0]; S.decor[k] = best.map(v => +v.toFixed(2)); layDecor(); decor[k].pop = 1; close(); melt(best[0], best[1], 2.4, 60, .1); burst(best[0], best[1], [C.sun, C.pink, C.white, C.blue], 34, 1); SOUND.play('jump'); hud(); save();
}

const fox = makeFox(); scene.add(fox); fox.scale.setScalar(1.16);
const hero = { x: CAMP.x, z: CAMP.z + 2.4, a: 0, v: 0 };
function dressPip() { face3(); fox.hand.clear(); fox.pack.clear(); fox.hand.add(...makeTool(S.isle, S.tool)); fox.pack.add(...makePack(S.isle, S.pack)); dress(fox, S.wear, S.boots); const back = ['cape', 'wings', 'hero'].includes(S.wear.back); fox.pack.position.z = back ? -.42 : -.34; }
const arrow = solid([part(cone(4), C.red, [0, 0, .55], [.42, .7, .16], [1.57, 0, 0]), part(new THREE.RoundedBoxGeometry(1, 1, 1, 2, .2), C.red, [0, 0, 0], [.34, .13, .6])]); arrow.castShadow = false; scene.add(arrow);
// A ring on the ground marks the place to go to.
const glow = (geo, color, opacity) => { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide })); m.visible = false; scene.add(m); return m; };
const goalRing = glow(new THREE.RingGeometry(1.5, 1.85, 56).rotateX(-Math.PI / 2), '#ff7a3a', .8), halo = glow(new THREE.RingGeometry(.9, 1, 56).rotateX(-Math.PI / 2), '#fff3b0', 0);
// Snowflakes or leaves in the air: fewer and fewer as the island clears.
const leafShape = (() => { const s = new THREE.Shape(); s.moveTo(0, -.2); s.quadraticCurveTo(.15, -.08, .12, .04); s.quadraticCurveTo(.08, .16, 0, .24); s.quadraticCurveTo(-.08, .16, -.12, .04); s.quadraticCurveTo(-.15, -.08, 0, -.2); const g = new THREE.ExtrudeGeometry(s, { depth: .012, bevelEnabled: false, curveSegments: 6 }); return part(g, '#ffffff', [0, 0, 0], 1, [-1.57, 0, 0]); })();
const AIR = 100, air = [new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.065, 1), new THREE.MeshBasicMaterial({ color: '#ffffff' }), AIR), new THREE.InstancedMesh(leafShape, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8 }), AIR)], flakes = Array.from({ length: AIR }, () => ({ x: (Math.random() - .5) * 34, y: Math.random() * 14, z: (Math.random() - .5) * 34, a: Math.random() * 6, v: .8 + Math.random() }));
air.forEach(m => { m.frustumCulled = false; scene.add(m); }); flakes.forEach((f, i) => air[1].setColorAt(i, LEAVES[i % 6]));
function moveAir(dt, p) {
  const leafy = W.air[0] === 'leaf'; air.forEach((m, k) => { m.visible = k === +leafy && !S.won && !calm; }); const m = air[+leafy]; if (!m.visible) return; if (!leafy) m.material.color.set(W.air[1]); m.count = Math.round(AIR * (1 - p) ** .7);
  for (let i = 0; i < m.count; i++) { const f = flakes[i]; f.y -= f.v * dt * W.air[2]; f.a += dt * f.v; if (f.y < 0) f.y += 14; const x = ((f.x + Math.sin(f.a) * .8 - hero.x) % 34 + 51) % 34 - 17 + hero.x, z = ((f.z + Math.cos(f.a * .7) * .8 - hero.z) % 34 + 51) % 34 - 17 + hero.z; mat4.compose(v1.set(x, f.y + 1, z), quat.setFromEuler(turn.set(f.a, f.a * 1.3, f.a * .6)), v2.setScalar(leafy ? 1 : 1)); m.setMatrixAt(i, mat4); }
  m.instanceMatrix.needsUpdate = true;
}

// Small flying things share two pools: solid ones (drops, coins, leaves, sparks) and clouds (steam, powder, smoke).
const BITS = 240, PUFFS = 70, bitsMesh = new THREE.InstancedMesh(bead, new THREE.MeshStandardMaterial({ roughness: .25 }), BITS), puffMesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 2), new THREE.MeshLambertMaterial({ transparent: true, opacity: .3, depthWrite: false, emissive: '#8f9aa3' }), PUFFS);
const bits = Array.from({ length: BITS }, () => ({ t: 1, life: 1 })), puffs = Array.from({ length: PUFFS }, () => ({ t: 1, life: 1 })), dropColor = new Color();
[bitsMesh, puffMesh].forEach(m => { m.frustumCulled = false; scene.add(m); }); let nextBit = 0, nextPuff = 0;
function bit(color, size, from, vel, home, life = .7) { const b = bits[nextBit], i = nextBit; nextBit = (nextBit + 1) % BITS; Object.assign(b, { t: 0, life, size, flat: color === C.gold, leaf: W.litter && LEAF.includes(color), spin: Math.random() * 6, p: from.clone(), v: vel, home }); bitsMesh.setColorAt(i, dropColor.set(color)); bitsMesh.instanceColor.needsUpdate = true; }
function puff(color, size, x, y, z, vx, vy, vz, life = 1.1) { const b = puffs[nextPuff], i = nextPuff; nextPuff = (nextPuff + 1) % PUFFS; Object.assign(b, { t: 0, life, size, p: new Vector3(x, y, z), v: new Vector3(vx, vy, vz) }); puffMesh.setColorAt(i, dropColor.set(color)); puffMesh.instanceColor.needsUpdate = true; }
const spray = () => new Vector3((Math.random() - .5) * 6, 4 + Math.random() * 4, (Math.random() - .5) * 6);
function burst(x, z, colors, n = 26, h = 1) { for (let i = 0; i < n; i++) bit(colors[i % colors.length], .1 + Math.random() * .09, new Vector3(x, ground(x, z) + h, z), spray(), null, 1); }
function moveBits(dt) {
  bits.forEach((b, i) => {
    if (b.t >= 1 && b.off) return; b.off = b.t >= 1;
    if (b.t < 1) { b.t = Math.min(1, b.t + dt / b.life); b.v.y -= 14 * dt; b.p.addScaledVector(b.v, dt); if (b.home) b.p.lerp(v1.copy(b.home()), b.t ** 3); }
    const s = b.t < 1 ? b.size * (b.home ? 1 : 1 - b.t * b.t) : .0001;
    if (b.leaf || b.flat) quat.setFromEuler(turn.set(b.spin + b.t * 7, b.spin * 2, b.t * 5)); else quat.identity();
    mat4.compose(b.p || v1.set(0, -9, 0), quat, b.leaf ? v2.set(s * 1.5, s * .3, s * 2.3) : v2.set(s, b.flat ? s * .35 : s, s)); bitsMesh.setMatrixAt(i, mat4);
  });
  puffs.forEach((b, i) => { if (b.t >= 1 && b.off) return; b.off = b.t >= 1; if (b.t < 1) { b.t = Math.min(1, b.t + dt / b.life); b.p.addScaledVector(b.v, dt); b.v.multiplyScalar(1 - dt * 1.3); } const s = b.t < 1 ? b.size * (.35 + b.t) * smooth((1 - b.t) * 3) : .0001; mat4.compose(b.p || v1.set(0, -9, 0), quat.identity(), v2.setScalar(Math.max(s, .0001))); puffMesh.setMatrixAt(i, mat4); });
  bitsMesh.instanceMatrix.needsUpdate = puffMesh.instanceMatrix.needsUpdate = true; bitsMesh.visible = bits.some(b => !b.off); puffMesh.visible = puffs.some(b => !b.off);
}
bits.forEach(b => { b.off = false; }); puffs.forEach(b => { b.off = false; });
const toPack = () => new Vector3(fox.position.x, fox.position.y + 1, fox.position.z);

// Melting. Every tool eats into the snow in its own way: q is how near the middle, k how fast this spot goes.
// Drips make small holes, a flame has a ragged edge, a gust blows a cone, waves run outwards, a rake leaves stripes.
const BITE = {
  drip: (q, i, j) => { const h = Math.sin(i * 12.9 + j * 78.2 + Math.floor(clock * 5)) * .5 + .5; return h > .55 ? 1.9 * Math.sqrt(q) : .45 * Math.sqrt(q); },
  flame: (q, i, j) => { const h = Math.sin(i * 2.3 + clock * 9) * Math.sin(j * 2.9 - clock * 7) * .3; return q < .25 + h ? .25 : 1.25; },
  gust: (q, i, j, f, s) => f < -.35 ? .15 : (1.15 + f * .5) * (Math.abs(s) < .35 + f * .7 ? 1 : .3),
  waves: (q, i, j, f, s, d) => .35 + 1.5 * Math.max(0, Math.sin(d * 9 - clock * 13)),
  glow: q => 1.15 * q ** .3,
  comb: (q, i, j, f, s) => Math.sin(s * 19) > -.35 ? 1.35 : .3,
  scoop: (q, i, j, f, s) => Math.abs(s) < .74 && f > -.5 ? 1.45 : .1,
  swirl: (q, i, j, f, s, d) => .45 + 1.3 * Math.max(0, Math.sin(Math.atan2(s, f) * 3 + d * 6 - clock * 14))
};
// Returns how much snow went away.
function melt(x, z, r, rate, dt, how, a = 0) {
  const i0 = clamp(Math.floor((x - r + SIZE / 2) / CELL), 1, N - 1), i1 = clamp(Math.ceil((x + r + SIZE / 2) / CELL), 1, N - 1), j0 = clamp(Math.floor((z - r + SIZE / 2) / CELL), 1, N - 1), j1 = clamp(Math.ceil((z + r + SIZE / 2) / CELL), 1, N - 1), bite = BITE[how], sa = Math.sin(a), ca = Math.cos(a);
  let sum = 0;
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
    const n = at(i, j); if (!D[n]) continue;
    const dx = (wx(i) - x) / r, dz = (wx(j) - z) / r, q = 1 - dx * dx - dz * dz; if (q <= 0) continue;
    let k = Math.min(D[n], rate * dt * (bite ? bite(q, i, j, dx * sa + dz * ca, dx * ca - dz * sa, Math.sqrt(1 - q)) : Math.sqrt(q))); if (D[n] - k < .05) k = D[n];
    D[n] -= k; sum += k; zoneLeft[Z[n]] -= k * CELL * CELL; B[n] = clock; cover8(n);
  }
  if (sum) touch(i0, i1, j0, j1, sum);
  return sum * CELL * CELL;
}
function touch(i0, i1, j0, j1, sum) { land.tiles.forEach(t => { if (t.p * TILE <= i1 + 3 && (t.p + 1) * TILE >= i0 - 3 && t.q * TILE <= j1 + 3 && (t.q + 1) * TILE >= j0 - 3) t.visible = true; }); soften(Math.max(0, i0 - 1), Math.min(N, i1 + 1), Math.max(0, j0 - 1), Math.min(N, j1 + 1)); shape(snow, snowTop, paintSnow, Math.max(0, i0 - 2), Math.min(N, i1 + 2), Math.max(0, j0 - 2), Math.min(N, j1 + 2)); const from = at(i0, j0); bornAttr.addUpdateRange(from, at(i1, j1) + 1 - from); bornAttr.needsUpdate = coverMap.needsUpdate = true; volume = Math.max(0, volume - sum * CELL * CELL); }
// The mill works on one strip of the island at a time, so that no frame has to redraw everything.
let strip = 0;
function breeze(dt) { const h = 8, j0 = strip * h, j1 = Math.min(N, j0 + h - 1), loss = .0006 * dt * Math.ceil(V / h); let sum = 0; for (let a = at(0, j0); a <= at(N, j1); a++) if (D[a]) { const k = D[a] - loss < .05 ? D[a] : loss; D[a] -= k; sum += k; zoneLeft[Z[a]] -= k * CELL * CELL; if (!D[a]) B[a] = clock; cover8(a); } if (sum) touch(0, N, j0, j1, sum); strip = (strip + 1) % Math.ceil(V / h); }

// A meadow that is almost clear finishes itself: the last bits run away from the flag in a wave.
const five = n => Math.max(5, Math.round(n / 5) * 5);
function checkZones() {
  for (let k = 0; k < ZONES; k++) if (!S.clean.includes(k) && zoneFull[k] && zoneLeft[k] < zoneFull[k] * .1) {
    S.clean.push(k); const f = flags[k], n = five(PAY[S.pack] * (.6 + S.clean.length * .06)); f.visible = true; f.pop = 1; earn(n); toast('flag', n, T.meadow(T.zones[k], n)); SOUND.play('meadow'); buzz(40);
    burst(f.position.x, f.position.z, [C.sun, C.red, C.white, C.blue], 44, 1.6); fly(f.position, 10); let i0 = N, i1 = 0, j0 = N, j1 = 0; for (let j = 0; j < V; j++) for (let i = 0; i < V; i++) if (Z[at(i, j)] === k && D[at(i, j)]) { i0 = Math.min(i0, i); i1 = Math.max(i1, i); j0 = Math.min(j0, j); j1 = Math.max(j1, j); }
    if (i1 >= i0) sweeps.push({ k, i0, i1, j0, j1, r: 0, x: f.position.x, z: f.position.z }); did('meadow'); hud();
  }
  return S.clean.length;
}
function runSweeps(dt) {
  for (const w of sweeps) { w.r += dt * 26; let sum = 0, more = false; for (let j = w.j0; j <= w.j1; j++) for (let i = w.i0; i <= w.i1; i++) { const a = at(i, j); if (!D[a] || Z[a] !== w.k) continue; if (Math.hypot(wx(i) - w.x, wx(j) - w.z) > w.r) { more = true; continue; } const k = D[a] < .1 ? D[a] : Math.min(D[a], 5 * dt); D[a] -= k; sum += k; B[a] = clock; cover8(a); if (D[a]) more = true; } if (sum) { zoneLeft[w.k] -= sum * CELL * CELL; touch(w.i0, w.i1, w.j0, w.j1, sum); } w.done = !more; }
  if (sweeps.some(w => w.done)) { sweeps.filter(w => w.done).forEach(w => { zoneLeft[w.k] = 0; }); sweeps = sweeps.filter(w => !w.done); }
}
const earn = n => { S.coins += n; S.day.coins += n; };
const fly = (p, n) => { SOUND.play('coin'); for (let i = 0; i < n; i++) bit(C.gold, .19, new Vector3(p.x, ground(p.x, p.z) + 1.6, p.z), spray(), toPack, .8 + Math.random() * .5); };
const buzz = ms => { try { if (F.sound) navigator.vibrate?.(ms); } catch { /* no motor */ } };

// Pip's wishes: one small thing to do at a time. No clock, no loss, and the next one comes when this one is done.
const WISH = { meadow: 1, chest: 2, pet: 1, pile: 2, guest: 1, job: 3 };
function nextWish() {
  if (S.won) { S.quest = null; return; }
  const rest = k => loot.filter(l => !l.free && (k === 'pet' ? l.pet : l.kind === k)).length, can = { meadow: S.clean.length < ZONES - 1, chest: rest('chest') > 1, pet: rest('pet') > 0, pile: rest('pile') > 1, guest: S.asked > 2, job: true }, order = ['job', 'meadow', 'chest', 'pet', 'pile', 'guest'];
  let k; do k = order[S.asked++ % order.length]; while (!can[k]); S.quest = { k, isle: S.isle, n: 0, of: k === 'job' && S.asked < 3 ? 1 : WISH[k] };
}
function did(k) {
  const q = S.quest; if (!q || q.k !== k || q.over) return; q.n++;
  if (q.n >= q.of) { q.over = 1; const n = five(PAY[S.pack] * .5); setTimeout(() => { if (S.quest !== q) return; earn(n); toast('star', n, T.wishDone(n)); fly(hero, 6); fox.spin = .5; nextWish(); hud(); save(); }, 1900); }
  hud();
}
const paidRate = () => 1 + WEAR_PAY * S.closet.length + .25 * S.house, chestPay = lock => five(PAY[S.pack] * .8) * (lock ? 2 : 1);
const worth = () => S.tut < 3 ? Math.max(PRICE.tool[0] - S.coins, PAY[0]) : Math.max(1, Math.round(PAY[S.pack] * Math.min(1, S.fill / TANK[S.pack]) * paidRate()));

// Surprises. While Pip clears snow, now and then a shining parcel jumps out ahead of him, and coins pop up on the way.
let gift = null, giftIn = 14, popIn = 5, drops = [];
const giftBeam = glow(new THREE.CylinderGeometry(.5, .75, 9, 24, 1, true), '#ffe27a', .32), openNear = (x, z) => Math.hypot(x, z) < shore(x, z) * .84 && pondAt(x, z) > 1.3 && Math.hypot(x - CAMP.x, z - CAMP.z) > 5 && bumps.every(b => Math.hypot(x - b.x, z - b.z) > b.r + .9);
function throwGift() {
  for (let t = 0; t < 30; t++) { const a = hero.a + (Math.random() - .5) * (1.2 + t * .15), d = 4.5 + Math.random() * 3.5, x = hero.x + Math.sin(a) * d, z = hero.z + Math.cos(a) * d; if (!openNear(x, z)) continue; gift = { x, z, t: 0, m: makeGift() }; gift.m.scale.setScalar(.01); place(gift.m, x, z); toast('gift', 0, T.gift, 2200); SOUND.play('surprise'); buzz(30); burst(x, z, [...W.spark, C.sun], 40, 1); return; }
  giftIn = 6;
}
function rain(n) { for (let i = 0; i < n; i++) for (let t = 0; t < 9; t++) { const a = Math.random() * 6.28, d = 1.6 + Math.random() * 5.5, x = hero.x + Math.sin(a) * d, z = hero.z + Math.cos(a) * d; if (!openNear(x, z)) continue; drop(x, z, 9 + Math.random() * 7); break; } }
function drop(x, z, y) { const m = model('coin'); m.scale.setScalar(.3); m.castShadow = false; world.add(m); drops.push({ x, z, y, t: 16, m }); }
function openGift() {
  const g = gift; gift = null; giftIn = 22 + Math.random() * 20; world.remove(g.m); giftBeam.visible = false; SOUND.play('chest'); buzz(50); burst(g.x, g.z, [C.sun, C.red, C.white, C.blue, C.pink], 60, 1.4);
  const missing = FINDS.filter(k => !S.finds[k]), roll = Math.random(), first = !Object.keys(S.finds).length;
  if (first || missing.length && roll < .42 || roll < .15) { const k = missing.length ? pick(missing) : pick(FINDS), n = missing.length ? 0 : five(PAY[S.pack] * .6); S.finds[k] = (S.finds[k] || 0) + 1; if (n) earn(n); prize = { m: model('find.' + k), t: 0 }; prize.m.castShadow = false; scene.add(prize.m); toast('find.' + k, n, T.finds[k], 3200); fox.spin = .5; if (missing.length === 1 && missing[0] === k) setTimeout(() => { earn(SETPRIZE); toast('cup', SETPRIZE, T.set(SETPRIZE), 4500); fly(hero, 20); SOUND.play('win'); hud(); save(); }, 3300); }
  else if (roll < .66) { toast('coin', 0, T.gift); rain(16); SOUND.play('coin'); }
  else if (roll < .82) { S.heat = FEVER; toast('bolt', 0, T.heat); SOUND.play('heat'); }
  else { const n = five(PAY[S.pack] * (.9 + Math.random() * .6)); earn(n); toast('gift', n); fly(g, 14); }
  hud(); save();
}
let prize = null;
function moveSurprises(dt, working) {
  if (S.won || S.tut < 9) return;
  if (gift) { gift.t += dt; if (Math.hypot(gift.x - hero.x, gift.z - hero.z) < 1.7 && gift.t > .4) openGift(); else if (gift.t > 45) { world.remove(gift.m); gift = null; giftIn = 15; } }
  else if (working && (giftIn -= dt) <= 0 && !guest) throwGift();
  if (working && (popIn -= dt) <= 0) { popIn = 6 + Math.random() * 7; const a = hero.a + (Math.random() - .5), n = 1 + Math.floor(Math.random() * 3), p = { x: hero.x + Math.sin(a) * 1.8, z: hero.z + Math.cos(a) * 1.8 }; earn(n); fly(p, n + 1); hud(); }
  for (const d of drops) { d.t -= dt; const g = ground(d.x, d.z) + depth(d.x, d.z) + .42; d.v = (d.v || 0) - 16 * dt; d.y += d.v * dt; if (d.y < g) { d.y = g; d.v = d.v < -2 ? -d.v * .4 : 0; } if (Math.hypot(d.x - hero.x, d.z - hero.z) < 1.25 && d.y < g + 1.4) { d.t = 0; earn(1 + Math.floor(S.isle / 2)); SOUND.play('coin'); bit(C.gold, .2, new Vector3(d.x, d.y, d.z), spray(), toPack, .6); } if (d.t <= 0) world.remove(d.m); }
  drops = drops.filter(d => d.t > 0);
}

// One step of the world.
const input = { x: 0, z: 0 }, keys = {};
let stick = null, guest = null, guestIn = 55, bedtime = false, warned = false, boatLatch = false, jump = 0, flow = 0, homeward = false, campLatch = false, finale = 0, view = null, meltGlow = 0, wasFull = false, moved = 0, stride = 0;
function letGo() { input.x = input.z = 0; $('stick').hidden = true; stick = null; for (const k in keys) keys[k] = false; }
function step(dt) {
  if (!S.won) S.time += dt;
  let ix = input.x + (keys.ArrowRight || keys.KeyD ? 1 : 0) - (keys.ArrowLeft || keys.KeyA ? 1 : 0), iz = input.z + (keys.ArrowDown || keys.KeyS ? 1 : 0) - (keys.ArrowUp || keys.KeyW ? 1 : 0), il = Math.hypot(ix, iz);
  // The campfire button lets Pip run home by himself.
  if (il > .08) homeward = false; else if (homeward) { const hx = CAMP.x - hero.x, hz = CAMP.z + 2.2 - hero.z, h = Math.hypot(hx, hz); if (h < .6) homeward = false; else { ix = hx / h; iz = hz / h; il = 1; } }
  if (il > 1) { ix /= il; iz /= il; }
  if (finale > 0 && finale < 4.5) ix = iz = il = 0;
  const full = S.fill >= cap(), sink = depth(hero.x, hero.z), sp = BOOTS[S.boots] * (1 - .62 * clamp(sink / .7)) * Math.min(1, il);
  if (il > .08) {
    const want = Math.atan2(ix, iz); let da = want - hero.a; da = Math.atan2(Math.sin(da), Math.cos(da)); hero.a += da * Math.min(1, dt * 12);
    const u = Math.min(1, il); let nx = hero.x + ix / u * sp * dt, nz = hero.z + iz / u * sp * dt;
    for (const b of bumps) { const dx = nx - b.x, dz = nz - b.z, d = Math.hypot(dx, dz), m = b.r + .42; if (d < m && d > 0) { const side = dx * iz - dz * ix >= 0 ? 1 : -1, slide = sp * dt * .75; nx = b.x + dx / d * m - dz / d * side * slide; nz = b.z + dz / d * m + dx / d * side * slide; } }
    const r = Math.hypot(nx, nz), lim = shore(nx, nz) * .93; if (r > lim) { nx *= lim / r; nz *= lim / r; }
    moved += Math.hypot(nx - hero.x, nz - hero.z); hero.x = nx; hero.z = nz;
    if (moved - stride > 1.35) { stride = moved; SOUND.play('step', { gain: .16, rate: .9 + Math.random() * .25 }); if (sink > .1) puff(W.litter ? '#d9853a' : W.high, .3, hero.x, ground(hero.x, hero.z) + .3, hero.z, 0, .5, 0, .6); }
  }
  hero.v = mix(hero.v, il > .08 ? sp : 0, Math.min(1, dt * 10));
  if (S.heat > 0) S.heat -= dt;
  const hot = S.heat > 0 ? 1.6 : 1, how = W.melts[S.tool]; let got = 0;
  if (!S.won) { const [r, rate] = TOOL[S.tool], rr = r * (hot > 1 ? 1.45 : 1) * (1 + .2 * flow), ahead = how === 'gust' || how === 'scoop' ? .75 : .55; got = melt(hero.x + Math.sin(hero.a) * rr * ahead, hero.z + Math.cos(hero.a) * rr * ahead, rr, rate / W.hard * hot * (1 + .35 * flow) * (full ? .3 : 1), dt, how, hero.a); }
  // Clearing without a break warms Pip up: wider and faster.
  flow = clamp(flow + (got && !full ? dt / 5 : -dt / 1.6));
  if (got && !full) { S.fill = Math.min(cap(), S.fill + got); shower(dt, how); }
  meltGlow = mix(meltGlow, got ? 1 : 0, Math.min(1, dt * 8));
  if (S.fill >= cap() && !wasFull) { SOUND.play('full'); buzz(30); if (S.tut < 2) S.tut = 2; if (S.tut > 2) toast('fire', 0, T.full, 2200); } wasFull = S.fill >= cap();
  if (S.tut === 0 && moved > 2.5) S.tut = 1;
  // Helpers
  if (S.mill && !S.won) breeze(dt);
  const mv = W.mover; if (S.light && (!S.won || mv)) { const [x, z] = SITES.light, a = clock * (mv ? mv.v : .5), r = mv ? mv.r + mv.dr * Math.sin(clock * .11) : 6 + 3.5 * Math.sin(clock * .13); if (mv) { const b = builds.light, px = x + Math.sin(a) * r, pz = z + Math.cos(a) * r; b.fly.position.set(Math.sin(a) * r, 0, Math.cos(a) * r).applyAxisAngle(up, -b.rotation.y).divideScalar(1.2); b.fly.position.y = mv.y ? mv.y + Math.sin(clock) * .3 : (ground(px, pz) + depth(px, pz) * .5 - b.position.y) / 1.2; b.fly.rotation.y = mv.face ? a + 1.57 - b.rotation.y : mv.spin ? clock : 0; } if (!S.won) melt(x + Math.sin(a) * r, z + Math.cos(a) * r, 1.6, .5, dt); }
  for (const l of loot) if (l.pet && l.free) movePet(l, dt);
  // Finds
  for (const l of loot) if (!l.free) { const d = Math.hypot(hero.x - l.x, hero.z - l.z); if (d > 4) l.near = false; if ((l.kind === 'pile' || depth(l.x, l.z) < .25) && d < (l.kind === 'pile' ? 2.7 : 2.1)) { if (!l.lock) take(l); else if (!l.near) { l.near = true; openJob(l); return; } } }
  if (jump > 0) jump = Math.max(0, jump - dt * 1.5);
  for (const k in decor) { const m = decor[k], d = Math.hypot(hero.x - m.position.x, hero.z - m.position.z); if (k === 'trampoline') { if (d < 1.1 && jump <= 0) { jump = 1; m.pop = .6; SOUND.play('jump'); } } else if (k !== 'flowers' && k !== 'lamp' && d < 1.25 && d > 0) { hero.x = m.position.x + (hero.x - m.position.x) / d * 1.25; hero.z = m.position.z + (hero.z - m.position.z) / d * 1.25; } }
  moveGuest(dt); moveSurprises(dt, got && !full);
  for (const k in SITES) if (!S.found.includes(k) && Math.hypot(hero.x - SITES[k][0], hero.z - SITES[k][1]) < 4.4) { S.found.push(k); toast(W.looks[k], 0, T.found[k], 3200); SOUND.play('friend'); }
  // Camp
  const home = Math.hypot(hero.x - CAMP.x, hero.z - CAMP.z) < 3.4; if (!home) campLatch = false;
  if (home && !campLatch && S.won && (!finale || finale > 10)) { campLatch = true; S.fill = TANK[S.pack] * .4; openJob(); }
  if (home && !campLatch && S.fill >= cap() * (S.tut < 3 ? 1 : .4) && !finale) { campLatch = true; openJob(); }
  // Another island
  const pier = S.open && Math.hypot(hero.x - BOATX, hero.z - boatZ) < 4.6; if (!pier) boatLatch = false; else if (!boatLatch && (!finale || finale > 5)) { boatLatch = true; map(); }
  // The end of the day comes at the campfire, or a little later wherever Pip is.
  const rest = remain(); if (rest < 120 && !warned) { warned = true; toast('moon', 0, T.soon, 5000); }
  if (rest <= 0 && (!finale || finale > 9) && $('veil').hidden && (home || rest < -60)) evening();
  // Milestones
  const p = left(); runSweeps(dt); const clear = S.won ? 0 : checkZones();
  if (p < .5 && !S.half) { S.half = 1; toast('sun', 0, T.half); SOUND.play('meadow'); }
  if ((clear === ZONES && !sweeps.length || p < .004) && !S.won) { S.won = 1; S.quest = null; S.clean = spots.map((_, k) => k); flags.forEach(f => { f.visible = true; }); S.open = Math.min(ISLES.length - 1, Math.max(S.open, S.isle + 1)); finale = .001; for (let a = 0; a < D.length; a++) if (D[a]) { D[a] = C8[a] = 0; B[a] = clock; } volume = 0; touch(0, N, 0, N, 0); SOUND.play('win'); save(); }
  if (finale) { const f = finale; finale += dt; if (finale < 8 && Math.floor(f * 3) !== Math.floor(finale * 3)) burst(hero.x + (Math.random() - .5) * 14, hero.z + (Math.random() - .5) * 10, [C.red, C.sun, C.blue, C.pink, C.white], 20, 4); if (f < 4.5 && finale >= 4.5) winSheet(); }
}
// What flies up while Pip works: water and steam from heat, powder from a fan, leaves, sand, star dust.
let drip = 0;
function shower(dt, how) {
  drip += dt * (16 + S.tool * 9); const r = TOOL[S.tool][0], y = ground(hero.x, hero.z);
  while (drip > 1) {
    drip--; const a = hero.a + (Math.random() - .5) * (how === 'gust' ? 1.1 : 1.7), d = r * (.5 + Math.random() * .9), x = hero.x + Math.sin(a) * d, z = hero.z + Math.cos(a) * d, col = W.spark[Math.floor(Math.random() * W.spark.length)], warm = !S.isle && how !== 'gust';
    if (Math.random() < .5) bit(warm ? '#5cc8ee' : col, .05 + Math.random() * .07, new Vector3(x, y + .5, z), new Vector3((Math.random() - .5) * 3, 3.6, (Math.random() - .5) * 3), toPack);   // into the backpack
    else if (warm) { if (Math.random() < .5) bit('#7fd4f2', .045 + Math.random() * .04, new Vector3(x, y + .7, z), new Vector3((Math.random() - .5) * 2, 1.6, (Math.random() - .5) * 2), null, .55); else puff('#ffffff', .28 + S.tool * .05, x, y + .6, z, 0, 1.5 + Math.random(), 0); if (how === 'flame' && Math.random() < .25) bit('#ffa52e', .04, new Vector3(x, y + .8, z), new Vector3(0, 5, 0), null, .5); }
    else { const f = 3 + Math.random() * 4; if (W.litter) bit(col, .09, new Vector3(x, y + .5, z), new Vector3(Math.sin(a) * f, 3 + Math.random() * 2, Math.cos(a) * f), null, .9); puff(W.litter ? '#d98a4a' : W.high, .3 + S.tool * .05, x, y + .5, z, Math.sin(a) * f, .7, Math.cos(a) * f, .8); }
  }
}
// Now and then somebody runs away with the coins. Catching them is a bonus; if they get away, nothing is lost.
function moveGuest(dt) {
  if (S.won || S.tut < 9) { if (guest) { world.remove(guest.m); guest = null; } return; }
  if (!guest) {
    guestIn -= dt; if (guestIn > 0 || gift || S.fill >= cap() || remain() < 60) return;
    let x, z, t = 0; do { const a = Math.random() * 6.28; x = hero.x + Math.sin(a) * 8; z = hero.z + Math.cos(a) * 8; } while (t++ < 30 && !(Math.hypot(x, z) < shore(x, z) * .8 && bumps.every(b => Math.hypot(x - b.x, z - b.z) > b.r + .8)));
    guest = { x, z, a: 0, t: 26, m: group(model(W.looks.guest)) }; world.add(guest.m); toast(W.looks.guest, 0, T.guest, 4000); SOUND.play('surprise'); return;
  }
  guest.t -= dt; const dx = guest.x - hero.x, dz = guest.z - hero.z, d = Math.hypot(dx, dz) || 1;
  if (d < 1.9) { const n = five(PAY[S.pack] * .7); earn(n); S.caught++; meet('g' + S.isle); did('guest'); buzz(30); toast(W.looks.guest, n, T.caught(n)); SOUND.play('chest'); gather(melt(guest.x, guest.z, 3.6, 40, .1)); burst(guest.x, guest.z, [C.white, C.red, C.sun], 46, 1.2); fly(guest, 14); }
  if (d < 1.9 || guest.t <= 0) { world.remove(guest.m); guest = null; guestIn = 110 + Math.random() * 50; hud(); return; }
  // It runs from Pip a little slower than Pip can run, and turns back from the shore.
  if (d < 11) { const r = Math.hypot(guest.x, guest.z), edge = smooth((r / shore(guest.x, guest.z) - .6) * 5) * 1.6; let ux = dx / d - guest.x / (r || 1) * edge + Math.sin(clock * 1.3) * .5, uz = dz / d - guest.z / (r || 1) * edge + Math.cos(clock * 1.1) * .5; for (const b of bumps) { const bx = guest.x - b.x, bz = guest.z - b.z, q = Math.hypot(bx, bz); if (q < b.r + 1.3) { ux += bx / q * 2; uz += bz / q * 2; } } const u = Math.hypot(ux, uz) || 1, v = BOOTS[S.boots] * (guest.t > 14 ? .52 : .32); guest.x += ux / u * v * dt; guest.z += uz / u * v * dt; guest.a = Math.atan2(ux, uz); }
}
function gather(n) { S.fill = Math.min(cap(), S.fill + n); }
function movePet(l, dt) {
  l.wait -= dt;
  if (l.wait <= 0) {
    let best = 1e9; for (let t = 0; t < 14; t++) { const a = Math.random() * 6.28, r = Math.random() * 45, x = Math.cos(a) * r, z = Math.sin(a) * r, d = Math.hypot(x - l.x, z - l.z) + (depth(x, z) ? 0 : 60); if (d < best) { best = d; l.tx = x; l.tz = z; } }
    l.wait = 4 + Math.random() * 4;
  }
  const dx = l.tx - l.x, dz = l.tz - l.z, d = Math.hypot(dx, dz), deep = depth(l.x + dx / (d || 1) * .7, l.z + dz / (d || 1) * .7);
  l.go = d > .5; if (l.go) { const v = deep ? .7 : 2.6; l.x += dx / d * v * dt; l.z += dz / d * v * dt; l.m.rotation.y = Math.atan2(dx, dz); }
  if (!S.won) melt(l.x + dx / (d || 1) * .6, l.z + dz / (d || 1) * .6, 1, .3, dt);
}
const meet = k => { if (!S.met.includes(k)) S.met.push(k); };
function take(l) {
  S.got.push(l.id); l.free = true;
  if (l.kind === 'chest') { const n = chestPay(l.lock); earn(n); did('chest'); l.open = .01; toast('chest', n, T.chest(n)); SOUND.play('chest'); fly(l, 16); }
  else if (l.kind === 'pile') { world.remove(l.m); jump = 1; did('pile'); buzz(30); gather(melt(l.x, l.z, 4.6, 60, .1)); SOUND.play('jump'); burst(l.x, l.z, W.spark, 90, 1.4); for (let i = 0; i < 12; i++) puff(W.litter ? '#d98a4a' : W.high, .8, l.x, ground(l.x, l.z) + 1, l.z, (Math.random() - .5) * 7, 2, (Math.random() - .5) * 7); }
  else if (l.kind === 'heat') { S.heat = FEVER; world.remove(l.m); toast('bolt', 0, T.heat); SOUND.play('heat'); burst(l.x, l.z, [C.sun, '#ff8a1f', C.white]); }
  else { did('pet'); meet(l.kind); l.m.remove(l.m.ice); toast('pet.' + l.kind, 0, T.free(l.kind)); SOUND.play('friend'); burst(l.x, l.z, W.spark, 40); }
  hud(); save();
}
// A task is solved: the window closes at once, coins fly.
function solved() {
  const { t, chest, bad } = job, first = !bad, had = learned(S).length, won = record(S, t, first, Math.min(300000, Date.now() - job.at)), n = chest ? 0 : worth();
  SOUND.play('right'); buzz(20);
  if (chest) { S.puzzles++; close(); take(chest); } else {
    S.jobs++; S.work++; S.day.jobs++; earn(n); S.fill = 0; wasFull = false; if (S.tut < 3) S.tut = S.coins >= PRICE.tool[0] && !S.tool ? 3 : 9; close(); did('job'); fox.spin = .5; toast('coin', n, T.earned(n)); fly({ x: CAMP.x + 2.8, z: CAMP.z - 1 }, Math.min(18, 8 + S.pack * 2)); homeward = false;
  }
  if (won && learned(S).length > had) { S.coins += MASTER; burst(hero.x, hero.z, [C.sun, C.red, C.white, C.blue], 60, 2); SOUND.play('win'); skillWon(t.k); }
  hud(); save();
}

// Drawing one frame
const DUSK = ['#e79a78', '#7d83b8', '#ff9d5c'].map(c => new Color(c)); let dusk = 0;
const eye = new Vector3(), aim = new Vector3(); let eyeSet = false, quality = 2;
const rings = Array.from({ length: 3 }, () => glow(new THREE.TorusGeometry(1, .05, 8, 40), '#ffffff', .4)), ghosts = new Set();
function draw(dt) {
  const p = smooth(1 - left()), wide = $('app').clientWidth, H = $('app').clientHeight; ART.time.value = clock;
  const base = ground(hero.x, hero.z); fox.position.set(hero.x, base + Math.min(.3, depth(hero.x, hero.z) * .3) + Math.sin(jump * Math.PI) * 1.9, hero.z); fox.rotation.y = hero.a;
  const run = clamp(hero.v / 5), ph = clock * (7 + S.boots * 1.6), blink = clock % 3.7 < .13;
  if (fox.spin > 0) { fox.spin = Math.max(0, fox.spin - dt); fox.rotation.y += fox.spin * 9; } fox.lid.visible = blink;
  fox.legs.forEach((l, i) => { l.rotation.x = Math.sin(ph + i * Math.PI) * .9 * run; }); fox.arms[0].rotation.x = -.15 + Math.sin(ph) * .7 * run; fox.body.position.y = Math.abs(Math.sin(ph)) * .13 * run + Math.sin(clock * 2.4) * .012; fox.body.rotation.x = .1 * run; fox.tail.rotation.y = Math.sin(clock * 3 + ph * .3) * .35; fox.head.rotation.z = Math.sin(clock * 1.7) * .05;
  fox.hand.children.forEach(m => { if (m.flick) m.scale.set(m.flick * (1 + meltGlow * .15), m.flick * (1 + Math.sin(clock * 17) * .1 + meltGlow * .45), m.flick * (1 + meltGlow * .15)); if (m.twirl) m.rotation.y = clock * 9; }); fox.hand.rotation.y = !S.isle ? 0 : Math.sin(clock * 11) * .5 * meltGlow; camp0.fire.scale.set(.34, .34 * (1 + Math.sin(clock * 13) * .12), .34); camp0.fire.rotation.y = clock * .7;
  for (const t of pines) if (t.cap) { const d = depth(t.position.x + .9, t.position.z + .9) + depth(t.position.x - .9, t.position.z + .9); if (!d && t.cap.visible) { t.cap.scale.multiplyScalar(1 - dt * 1.8); if (t.cap.scale.x < .72) t.cap.visible = false; } }
  for (const t of plants) t.visible = t.grow > 0;
  for (const t of plants) if (t.grow < 1 && bareFor(t.position.x, t.position.z) > 3.4) { t.grow = Math.min(1, t.grow + dt * 1.3); t.scale.setScalar(Math.max(.001, t.size * t.grow * (1 + .4 * Math.sin(t.grow * Math.PI)))); }
  for (const list of [pines, plants]) for (const m of list) { const dz = m.position.z - hero.z, on = m.visible && dz > -.7 && dz < 4.2 && Math.abs(m.position.x - hero.x) < 2.1 && !finale; if (on !== !!m.ghost) { m.ghost = on; m.traverse(o => { if (o.isMesh) o.material = on ? GHOST : MAT; }); } }
  plantBeds(dt); moveAir(dt, p); hideBare(); hideBare();
  flags.forEach((f, i) => { if (!f.visible) return; f.cloth.rotation.y = Math.sin(clock * 3 + i) * .35; if (f.pop > 0) { f.pop = Math.max(0, f.pop - dt * 1.2); f.scale.setScalar(1 + Math.sin(f.pop * 14) * f.pop * .5); } });
  // Rings of warm air or waves run from the tool while it works.
  { const how = W.melts[S.tool], blow = how === 'gust', wave = how === 'waves', rr = TOOL[S.tool][0] * (S.heat > 0 ? 1.45 : 1) * (1 + .2 * flow); rings.forEach((m, i) => { const t = (clock * (blow ? 1.7 : 1) + i / 3) % 1; m.visible = (blow || wave || S.tool === 4) && meltGlow > .1 && !S.won; if (!m.visible) return; const d = blow ? .7 + t * rr * 1.35 : rr * .55; m.position.set(hero.x + Math.sin(hero.a) * d, base + (blow ? .95 - t * .25 : .25), hero.z + Math.cos(hero.a) * d); m.rotation.set(blow ? 0 : Math.PI / 2, blow ? hero.a : 0, 0, 'YXZ'); m.scale.setScalar(blow ? .12 + t * rr * .52 : t * rr); m.material.opacity = (1 - t) * .5 * meltGlow; m.material.color.set(!S.isle && !blow ? '#ffd257' : W.isle === 1 ? '#fff1d6' : '#ffffff'); });
    halo.visible = flow > .05 && !S.won; halo.material.opacity = flow * .6; halo.scale.setScalar(rr * (1 + Math.sin(clock * 6) * .03 * flow)); halo.position.set(hero.x + Math.sin(hero.a) * rr * .55, base + .14, hero.z + Math.cos(hero.a) * rr * .55); }
  if (guest) { const y = Math.abs(Math.sin(clock * 7)); guest.m.position.set(guest.x, ground(guest.x, guest.z) + depth(guest.x, guest.z) * .8 + y * .7, guest.z); guest.m.rotation.y = d2(guest.m.rotation.y, guest.a, dt * 9); guest.m.scale.set(1.15 - y * .1, 1 + y * .18, 1.15 - y * .1); }
  if (gift) { const s = smooth(gift.t * 2.5), hop = Math.abs(Math.sin(clock * 5)) * .3; gift.m.scale.set(1.5 * s * (1 - hop * .2), 1.5 * s * (1 + hop * .3), 1.5 * s * (1 - hop * .2)); gift.m.position.y = ground(gift.x, gift.z) + depth(gift.x, gift.z) + hop; gift.m.rotation.z = Math.sin(clock * 23) * .07; gift.m.rotation.y = clock; gift.m.lid.rotation.x = -.25 * hop * 3; giftBeam.visible = true; giftBeam.position.set(gift.x, gift.m.position.y + 4.6, gift.z); giftBeam.material.opacity = .24 + Math.sin(clock * 6) * .08; } else giftBeam.visible = false;
  if (prize) { prize.t += dt; prize.m.position.set(hero.x, fox.position.y + 2.9 + Math.sin(clock * 3) * .08, hero.z); prize.m.scale.setScalar(1.3 * smooth(prize.t * 3) * smooth((2.8 - prize.t) * 3)); prize.m.rotation.y = clock * 2.4; if (prize.t > 2.8) { scene.remove(prize.m); prize = null; } }
  for (const d of drops) { d.m.position.set(d.x, d.y, d.z); d.m.rotation.y = clock * 4 + d.x; d.m.visible = d.t > 3 || clock * 6 % 1 < .6; }
  for (const k in decor) { const m = decor[k]; if (m.pop > 0) { m.pop = Math.max(0, m.pop - dt); m.scale.set(1.1 * (1 + Math.sin(m.pop * 16) * m.pop * .22), 1.1 * (1 - Math.sin(m.pop * 16) * m.pop * .3), 1.1 * (1 + Math.sin(m.pop * 16) * m.pop * .22)); } if (m.sway) m.sway.rotation.x = Math.sin(clock * 2.2) * (Math.hypot(hero.x - m.position.x, hero.z - m.position.z) < 4 ? .55 : .12); }
  boat.position.y = -.1 + Math.sin(clock * 1.4) * .08; boat.rotation.z = Math.sin(clock * 1.1) * .05;
  for (const l of loot) { if (l.kind === 'chest' && l.open) { l.open = Math.min(3, l.open + dt); l.body.lid.rotation.x = -1.9 * smooth(l.open * 3); if (l.open > 2) l.m.scale.setScalar(Math.max(.001, 3 - l.open)); } else if (l.kind === 'heat') l.body.rotation.y = clock; if (l.pet) { l.m.position.set(l.x, ground(l.x, l.z) + (l.free && l.go ? Math.abs(Math.sin(clock * 9 + l.id)) * .22 : 0) + (l.free ? Math.min(.35, depth(l.x, l.z)) : 0), l.z); } }
  if (S.mill) builds.mill.spin.rotation[W.axis] -= dt * (S.isle ? .9 : 1.6); if (S.light && !W.mover) builds.light.beam.rotation.y = clock * .5 - builds.light.rotation.y;
  for (const k in builds) { const m = builds[k]; if (m.pop > 0) { m.pop = Math.max(0, m.pop - dt); m.scale.setScalar(1.2 * (1 + .25 * Math.sin(m.pop * 9) * m.pop)); } }
  floes.forEach(f => { f.position.y = -.25 - p * 1.4 + Math.sin(clock + f.phase) * .04; f.visible = p < .8; });
  foam.scale.setScalar(1 + Math.sin(clock * 1.1) * .006); foam.material.opacity = .25 + p * .35;
  scene.background = scene.fog.color; scene.fog.color.copy(SKY[0]).lerp(SKY[1], p); sea.material.color.copy(SEA[0]).lerp(SEA[1], p); sun.color.copy(WARM[0]).lerp(WARM[1], p); sun.intensity = mix(2.3, 2.7, p); hemi.intensity = mix(1.75, 1.7, p);
  dusk = mix(dusk, finale ? 0 : bedtime ? 1 : clamp(1 - remain() / 120) * .75, Math.min(1, dt * 2)); if (dusk > .01) { scene.fog.color.lerp(DUSK[0], dusk); sea.material.color.lerp(DUSK[1], dusk * .7); sun.color.lerp(DUSK[2], dusk); sun.intensity *= 1 - .35 * dusk; hemi.intensity *= 1 - .4 * dusk; }
  const goal = pointAt(), camping = !!goal && goal[0] === CAMP.x && goal[1] === CAMP.z; arrow.visible = !!goal && (!finale || finale > 6);
  if (goal) { arrow.position.set(hero.x, fox.position.y + 2.95 + Math.sin(clock * 5) * .1, hero.z); arrow.rotation.y = Math.atan2(goal[0] - hero.x, goal[1] - hero.z); }
  goalRing.visible = camping; if (camping) { goalRing.position.set(CAMP.x, ground(CAMP.x, CAMP.z) + .12, CAMP.z); goalRing.scale.setScalar(1 + clock * .8 % 1 * .5); goalRing.material.opacity = .85 * (1 - clock * .8 % 1); }
  moveBits(dt);
  // Camera. Two fingers or the wheel bring it nearer.
  const asp = wide / H, far = ((asp < .75 ? 22 : 16.5) + S.tool * 1.1) * S.zoom; let tx = hero.x, tz = hero.z, dist = far, ang = 0, pitch = mix(.5, .83, clamp((S.zoom - .3) / .7));
  if (view) { view.t -= dt; tx = view.x; tz = view.z; dist = far * .8; if (view.t <= 0) view = null; }
  if (finale && !view) { dist = far * (finale > 9 ? 1 : 1.35); ang = calm ? 0 : Math.sin(finale * .25) * .5; if (finale <= 9) pitch = .17; else ang = 0; }
  aim.lerp(v1.set(tx, ground(tx, tz) + 1, tz - .6 * S.zoom), eyeSet ? Math.min(1, dt * 5) : 1);
  v2.set(tx + Math.sin(ang) * Math.cos(pitch) * dist, ground(tx, tz) + 1 + Math.sin(pitch) * dist, tz + Math.cos(ang) * Math.cos(pitch) * dist);
  eye.lerp(v2, eyeSet ? Math.min(1, dt * 5) : 1); eyeSet = true; camera.position.copy(eye); camera.lookAt(aim);
  ending.visible = finale > 0 && finale < 10; if (ending.visible) { const t = smooth(finale / 4), bow = S.isle === 1; ending.position.set(hero.x - Math.sin(ang) * 46, bow ? mix(-19, -4, t) : mix(-16, 13, t), hero.z - Math.cos(ang) * 46); ending.rotation[S.isle ? 'y' : 'z'] = bow || S.isle === 2 ? ang : clock * .2; }
  sun.position.set(hero.x - 13, 24, hero.z + 10); sun.target.position.set(hero.x, 0, hero.z);
  if (draw.w !== wide || draw.h !== H || draw.q !== quality) { draw.w = wide; draw.h = H; draw.q = quality; camera.aspect = asp; camera.updateProjectionMatrix(); renderer.setPixelRatio(Math.min(devicePixelRatio || 1, quality)); renderer.setSize(wide, H, false); }
  detail(); fillPics($('veil').hidden ? 1 : 4); renderer.render(scene, camera);
}
// Figures that are small on the screen are drawn with fewer triangles, on slow phones sooner.
let rich = [], richAt = -9, shade = false;
function detail() {
  if (clock - richAt > 2 || clock < richAt) { richAt = clock; rich = []; world.traverse(o => { if (!o.isMesh || o.isInstancedMesh) return; const g = o.rich || o.geometry; if (g.keep && g.index.count > 2700) { o.rich = g; rich.push(o); } }); }
  const near = draw.h / (2 * Math.tan(camera.fov * Math.PI / 360)) / (slowed ? 9 : 5);
  if (slowed) { for (const m of beds) if (m.geometry.index.count > 330) m.geometry = coarse(m.geometry); sun.shadow.autoUpdate = false; sun.shadow.needsUpdate = shade = !shade; }
  for (const o of rich) { const e = o.matrixWorld.elements, low = coarse(o.rich), k = low.cell * Math.hypot(e[0], e[1], e[2]) * near / (Math.hypot(e[12] - eye.x, e[13] - eye.y, e[14] - eye.z) || 1); if (o.geometry === low ? k > 1.12 : k < 1) o.geometry = o.geometry === low ? o.rich : low; }
}
// The arrow shows the way home with a full backpack, to a surprise, and to the last snow at the end.
let snowGoal = null, snowAt = -9;
// The next island that is open and not finished yet, or -1.
const nextIsle = () => { for (let i = 0; i <= S.open; i++) if (i !== S.isle && !S.saves[i]?.won) return i; return -1; };
const d2 = (a, b, t) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * Math.min(1, t);
function pointAt() {
  if (gift) return [gift.x, gift.z]; if (guest) return [guest.x, guest.z];
  if (remain() <= 0) return [CAMP.x, CAMP.z];
  const next = nextIsle(); if (S.won && next >= 0) return Math.hypot(hero.x - BOATX, hero.z - boatZ) > 5 ? [BOATX, boatZ] : null;
  if (S.fill >= cap() && !S.won) return [CAMP.x, CAMP.z];
  const here = Z[cellAt(hero.x, hero.z)], finish = !S.clean.includes(here) && zoneDone(here) > .5;
  if (left() > .2 && !finish && S.tut > 1 || S.won) return null;
  if (clock - snowAt > 1.2) { snowAt = clock; let best = 1e9; snowGoal = null; for (let j = 0; j < V; j += 2) for (let i = 0; i < V; i += 2) if (D[at(i, j)] && (!finish || Z[at(i, j)] === here)) { const d = Math.hypot(wx(i) - hero.x, wx(j) - hero.z); if (d < best) { best = d; snowGoal = [wx(i), wx(j)]; } } }
  return snowGoal && Math.hypot(snowGoal[0] - hero.x, snowGoal[1] - hero.z) > (S.tut > 1 ? 3 : 1.6) ? snowGoal : null;
}

const ofIsle = s => Object.fromEntries(Object.keys(freshIsle()).map(k => [k, s[k]]));
function sail(i) {
  if (i === S.isle) return; $('veil').hidden = true; $('sheet').innerHTML = ''; $('fade').classList.add('on'); SOUND.play('button');
  setTimeout(() => {
    const saves = S.saves.slice(), { pc, ...next } = S.saves[i] || {}; saves[i] = null; saves[S.isle] = { ...ofIsle(state()), pc: Math.round(100 - left() * 100) };
    begin({ ...S, ...freshIsle(), ...next, saves, isle: i }); save(); $('fade').classList.remove('on');
  }, calm ? 0 : 420);
}
// The day: minutes count only while the game is open and seen.
function newDay() { const d = dayKey(); if (S.day.d === d) return false; S.day = { d, s: 0, extra: 0, jobs: 0, coins: 0 }; if (!S.days.includes(d)) S.days.push(d); warned = false; return true; }
const remain = () => S.limit ? (S.limit + S.day.extra) * 60 - S.day.s : Infinity;
function tick(dt) {
  if (newDay() && bedtime) { bedtime = false; $('veil').hidden = true; $('sheet').innerHTML = ''; toast('sun', 0, T.morning, 5000); save(); }
  if (!bedtime && !document.hidden && $('fade').className !== 'on') S.day.s += Math.min(dt, .5);
}

// Saving: the snow is packed to one byte a cell. Older saves used a smaller island, 201 cells wide.
const GRAIN = 50, bytes = new Uint8Array(V * V);
function pack() { for (let i = 0; i < D.length; i++) bytes[i] = D[i] ? clamp(Math.round(D[i] * GRAIN), 1, 255) : 0; let s = ''; for (let i = 0; i < bytes.length; i += 8192) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 8192)); return btoa(s); }
function unpack(text, grain) { const b = atob(text), M = Math.round(Math.sqrt(b.length)); for (let j = 0; j < V; j++) for (let i = 0; i < V; i++) { const a = at(i, j); D[a] = M === V ? b.charCodeAt(a) / grain : D[a] ? b.charCodeAt(Math.round(j * (M - 1) / N) * M + Math.round(i * (M - 1) / N)) / grain : 0; } }
const state = () => ({ ...S, grain: GRAIN, grid: N, snow: S.won ? '' : pack(), x: hero.x, z: hero.z });
function save() { store.set(kid().key, state()); }
// Brings a save from an earlier version to the present one.
function upgrade(s) {
  if (s?.v !== 1) return {}; s = { ...s };
  if (s.work === undefined && s.jobs !== undefined && !s.saves) { s.work = s.jobs; s.open = s.won; } s.saves = s.saves || [];
  if (!s.closet) { s.closet = ['scarf', 'hat', 'cape', 'pumpkin', 'helmet'].slice(0, s.look || 0); s.wear = {}; s.closet.forEach(k => { s.wear[WEAR[k][0]] = k; }); s.tut = s.jobs ? 9 : 0; s.puzzles = 0; s.miss = []; s.quest = null; if (s.sk) for (const k in s.sk) if (!MAKE[k]) delete s.sk[k]; }
  const grow = (o, i) => { if (!o || o.grid || o.got === undefined) return o; o = { ...o, grid: N, decor: {} }; if (o.x != null) { o.x *= GROW; o.z *= GROW; } if (o.won) o.got = o.got.concat(ISLES[i].loot.map((_, n) => n).slice(OLD_LOOT[i])); return o; };
  s = grow(s, s.isle || 0); s.saves = s.saves.map(grow); s.goals = (s.goals || []).filter(k => MAKE[k]); if (!s.goals.length) delete s.goals; return s;
}
const hello = () => { if (S.tut === 9) toast(S.won ? 'sun' : LOADSIGN[S.isle], 0, S.won ? T.win : T.start, 2400); };
function begin(s) {
  S = { ...fresh(), ...s }; S.lang = F.lang; newDay(); if (built !== S.isle) buildWorld(S.isle); layFreshSnow(); volume0 = sumZones(zoneFull);
  if (S.won) D.fill(0); else if (S.snow) unpack(S.snow, S.grain);
  for (let a = 0; a < D.length; a++) { B[a] = clock - 100; cover8(a); } coverMap.needsUpdate = true; bornAttr.clearUpdateRanges(); bornAttr.needsUpdate = true;
  volume = Math.min(volume0, sumZones(zoneLeft)); sweeps = []; homeward = false; flow = 0;
  // A meadow that is already clear gets its flag quietly.
  spots.forEach((_, k) => { if (S.won || zoneLeft[k] < zoneFull[k] * .01) { if (!S.clean.includes(k)) S.clean.push(k); } }); S.clean = S.clean.filter(k => S.won || zoneLeft[k] < zoneFull[k] * .1); flags.forEach((f, k) => { f.visible = S.clean.includes(k); });
  if (S.won) S.open = Math.min(ISLES.length - 1, Math.max(S.open, S.isle + 1)); S.got.forEach(i => { if (LOOT[i] && isPet(LOOT[i][0])) meet(LOOT[i][0]); }); for (const k in SITES) if (S[k]) meet(k + S.isle);
  hero.x = s.x ?? CAMP.x; hero.z = s.z ?? CAMP.z + 2.4; hero.a = 0; finale = 0; view = null; eyeSet = false; campLatch = boatLatch = true; bedtime = warned = false; jump = moved = stride = 0; if (guest) world.remove(guest.m); if (gift) world.remove(gift.m); drops.forEach(d => world.remove(d.m)); drops = []; gift = guest = null; guestIn = 55; giftIn = 12; wasFull = S.fill >= cap();
  soften(); shape(snow, snowTop, paintSnow); layLoot(); layDecor(); Object.keys(SITES).forEach(dressBuild); dressPip(); if (S.tut < 3) campLatch = S.fill < cap();
  pines.forEach(t => { if (t.cap) { t.cap.visible = true; t.cap.scale.setScalar(1); } }); plants.forEach(t => { if (t.tree) { t.grow = 0; t.scale.setScalar(.001); } }); beds.forEach(m => { m.done = false; m.spots.forEach(f => { f.g = 0; }); }); plantBeds(9, true); beds.forEach(m => { m.spots.forEach(f => { if (depth(f.x, f.z)) f.g = 0; }); }); plantBeds(0, true);
  tileCheck = 0; for (let i = 0; i < snow.tiles.length; i++) hideBare(); if (!S.quest || S.quest.over || S.quest.isle !== S.isle) nextWish(); labels(); picsWanted = true; const pk = S.pack ? `pack.${S.isle}.${S.pack}` : 'pack.0'; if (!shots[pk]) shoot([pk]); hud(); hello();
  if (remain() <= 0) evening();
}

let pace = .016, last = 0, saved = 0, counted = 0, spentTime = 0, slowed = false;
function frame(now) {
  const raw = (now - last) / 1000; last = now; tick(raw);
  // Uneven frame times are evened out a little, so that running looks steady.
  pace = mix(pace, clamp(raw, .004, .05), raw > .1 ? 1 : .25); const dt = pace; clock += dt;
  if ($('veil').hidden) { step(dt); hud(); if (clock - saved > 12) { saved = clock; (window.requestIdleCallback || setTimeout)(save); } }
  const on = $('veil').hidden ? meltGlow : 0, hum = S.isle ? S.tool > 1 ? 'air' : 'fan' : ['melt', 'fire', 'fan', 'air', 'air'][S.tool]; for (const k of ['fire', 'fan', 'air']) SOUND.hold(k, (k === hum ? on * .3 : 0) + (k === 'fire' && $('veil').hidden ? .22 * clamp(1 - Math.hypot(hero.x - CAMP.x, hero.z - CAMP.z) / 9) : 0)); SOUND.hold('melt', on * (S.isle ? .12 : .35));
  draw(dt); guide();
  // Slower phones get a lighter picture, fast ones a sharper one.
  if (raw < .5 && now > settled) { counted++; spentTime += raw; if (counted === 90) { const f = spentTime / counted; if (f > .03) { slowed = true; if (quality > 1.5) quality -= .5; else if (sun.shadow.mapSize.x > 1024) { sun.shadow.mapSize.set(1024, 1024); sun.shadow.map?.dispose(); sun.shadow.map = null; } else if (quality > 1) quality = 1; else if (snow.tiles[0].castShadow) snow.tiles.forEach(t => { t.castShadow = false; }); else sun.castShadow = false; } else if (f < .0185 && !slowed && quality < Math.min(3, devicePixelRatio || 1)) quality += .5; counted = spentTime = 0; } }
  requestAnimationFrame(frame);
}
function controls() {
  const el = $('view'), fingers = new Map(); let spread = 0; const zoom = k => { S.zoom = clamp(S.zoom * k, .3, 1.5); };
  el.addEventListener('pointerdown', e => { SOUND.wake(); try { el.setPointerCapture(e.pointerId); } catch { /* a finger already gone */ } fingers.set(e.pointerId, [e.clientX, e.clientY]); if (fingers.size > 1) { letGo(); spread = 0; return; } stick = { id: e.pointerId, x: e.clientX, y: e.clientY }; $('stick').hidden = false; $('stick').style.left = e.clientX - $('app').getBoundingClientRect().left + 'px'; $('stick').style.top = e.clientY + 'px'; $('stick').firstChild.style.transform = ''; });
  el.addEventListener('pointermove', e => { if (fingers.has(e.pointerId)) fingers.set(e.pointerId, [e.clientX, e.clientY]); if (fingers.size > 1) { const [a, b] = [...fingers.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (spread) zoom(spread / d); spread = d; return; } if (!stick || e.pointerId !== stick.id) return; const dx = e.clientX - stick.x, dy = e.clientY - stick.y, d = Math.hypot(dx, dy), k = Math.min(1, d / 42); input.x = d > 6 ? dx / d * k : 0; input.z = d > 6 ? dy / d * k : 0; $('stick').firstChild.style.transform = `translate(${input.x * 42}px,${input.z * 42}px)`; });
  const lift = e => { fingers.delete(e.pointerId); spread = 0; if (stick && e.pointerId === stick.id) letGo(); }; el.addEventListener('pointerup', lift); el.addEventListener('pointercancel', lift); el.addEventListener('contextmenu', e => e.preventDefault()); el.addEventListener('wheel', e => { e.preventDefault(); zoom(Math.exp(clamp(e.deltaY, -60, 60) * .003)); }, { passive: false });
  addEventListener('blur', () => { for (const k in keys) keys[k] = false; }); document.addEventListener('keyup', e => { keys[e.code] = false; });
  document.addEventListener('keydown', e => {
    if (/^(INPUT|SELECT)$/.test(e.target.tagName) && e.key !== 'Escape' && e.key !== 'Tab') return;
    if ($('veil').hidden) { if (/^(Arrow|Key[WASD])/.test(e.code) && !e.metaKey && !e.ctrlKey) { keys[e.code] = true; SOUND.wake(); e.preventDefault(); } return; }
    if (e.key === 'Escape' && document.querySelector('.x')) return close();
    if (job) { if (/^\d$/.test(e.key)) key(e.key); else if (e.key === 'Backspace') key(''); else if (e.key === 'Enter' && e.target === $('sheet')) check(); } else if (pad && /^\d$|^Backspace$/.test(e.key)) pinKey(e.key.length > 1 ? '' : e.key);
    if (e.key === 'Tab') { const f = [...$('sheet').querySelectorAll('button:not(:disabled),input')], a = f[0], z = f[f.length - 1]; if (!a) return; if (e.shiftKey && (document.activeElement === a || document.activeElement === $('sheet'))) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } }
  });
  $('veil').addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (b && !b.disabled) { SOUND.wake(); ACT[b.dataset.act](b.dataset, b); } });
  $('veil').addEventListener('submit', familySubmit); $('veil').addEventListener('input', familyInput); $('veil').addEventListener('change', familyInput);
  for (const [id, f] of [['mapBtn', map], ['bookBtn', () => album()], ['menuBtn', menu], ['shopBtn', () => shop('gear')], ['pack', () => shop('gear')]]) $(id).onclick = () => { SOUND.wake(); if (id === 'pack' && S.tut < 9) return; SOUND.play('button'); f(); };
  $('homeBtn').onclick = () => { SOUND.wake(); if (Math.hypot(hero.x - CAMP.x, hero.z - CAMP.z) < 3.4) openJob(); else homeward = true; };
  document.addEventListener('visibilitychange', () => { if (document.hidden) save(); }); addEventListener('pagehide', save);
}
// The graphics chip prepares every surface behind the loading sign, so that the first steps are smooth.
let settled = Infinity;
async function warmUp() {
  const spare = model('coin'); spare.material = GHOST; spare.scale.setScalar(.0001); scene.add(spare);
  try { if (renderer.extensions.has('KHR_parallel_shader_compile')) await Promise.race([renderer.compileAsync(scene, camera), new Promise(r => setTimeout(r, 9000))]); else renderer.compile(scene, camera); } catch { /* it is prepared while playing */ }
  requestAnimationFrame(t => {
    last = t; draw(.016); const gl = renderer.getContext(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); scene.remove(spare);   // waits for the first picture
    requestAnimationFrame(n => { last = n; frame(n); settled = n + 2500; $('fade').classList.remove('on'); });
  });
}
function boot() {
  const old = store.get(FIRSTKEY); loadFamily(old?.v === 1 ? old : null); $('fade').innerHTML = icon('snow');
  if (!renderer) { S = fresh(); S.lang = F.lang; T = { ...TEXT[F.lang], ...TEXT[F.lang].on[0], ...FAMILY[F.lang] }; $('fade').classList.remove('on'); sheet(`<p>${T.noGl}</p>`, '', true); return; }
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1; SOUND.set(F.sound, F.sounds);
  begin(upgrade(store.get(kid().key))); controls(); saveF();
  warmUp();
  if (F.kids.length > 1) askWho(); else if (!F.spoke && native !== 'en' && $('veil').hidden) askTongue();
}
// The first picture shows the loading sign; the work starts right after it.
requestAnimationFrame(() => setTimeout(boot, 30));
