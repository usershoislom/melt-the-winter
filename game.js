{
const $ = id => document.getElementById(id);
const KEY = 'melt-1', N = 200, SIZE = 100, CELL = SIZE / N, V = N + 1, CAMP = { x: 0, z: 7 };
// Balance. TOOL: sweeping radius and metres per second. TANK: how much fits, and what a full load pays.
const TOOL = [[1.3, 3.2], [1.7, 3.3], [2.15, 3.5], [2.7, 3.9], [3.4, 4.7]], TANK = [80, 170, 300, 480, 720], BOOTS = [6, 7.2, 8.6, 10.4];
const OWN = 30, MASTER = 50, FEVER = 14;
let W = ISLES[0], SITES = W.sites, LOOT = W.loot, PRICE = W.price, PAY = W.pay;
// What belongs to one island; everything else in the state goes with Pip.
const freshIsle = () => ({ fill: 0, tool: 0, pack: 0, house: 0, mill: 0, light: 0, found: [], got: [], heat: 0, time: 0, work: 0, won: 0, half: 0, near: 0, snow: '', grain: 80, x: null, z: null, clean: [], bonus: 0 });
const fresh = () => ({ v: 1, lang: 'en', spoke: 0, sound: true, isle: 0, open: 0, saves: [], coins: 0, met: [], quest: null, asked: 0, shopped: 0, boots: 0, look: 0, jobs: 0, caught: 0, goals: ['add20', 'groups', 'sub20'], own: [], reward: '', limit: 30, day: { d: '', s: 0, extra: 0, jobs: 0, coins: 0 }, days: [], n: 0, prev: null, miss: [], log: [], sk: {}, style: 'in', ...freshIsle() });
// English comes first. A device set to another language we have gets one question about it, and the choice stays in the settings.
const LANGS = { en: ['English', 'en-US'], es: ['Español', 'es-US'], fr: ['Français', 'fr-FR'], pt: ['Português', 'pt-BR'], ru: ['Русский', 'ru-RU'] };
const native = (navigator.languages || [navigator.language || 'en']).map(l => l.slice(0, 2).toLowerCase()).find(l => LANGS[l]) || 'en';
let S, T;
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, smooth = t => { t = clamp(t); return t * t * (3 - 2 * t); };

const SKY = [0, 0].map(() => new THREE.Color()), SEA = [0, 0].map(() => new THREE.Color()), WARM = [0, 0].map(() => new THREE.Color());
// Land and snow live on one grid.
const shore = (x, z) => W.shore(Math.atan2(z, x)), pondAt = (x, z) => W.pond ? Math.hypot(x - W.pond[0], z - W.pond[1]) / W.pond[2] : 9;
function ground(x, z) {
  const r = Math.hypot(x, z), k = r / shore(x, z), flat = smooth((Math.hypot(x - CAMP.x, z - CAMP.z) - 4) / 6);
  const p = pondAt(x, z), hill = 1.1 + W.hill(x, z) * flat * smooth((1 - k) * 4) * smooth((p - 1) * 1.5);
  return k < .86 ? hill - .8 * smooth((1.08 - p) * 3) : mix(hill, -1.6, smooth((k - .86) / .3));
}
const at = (i, j) => j * V + i, wx = i => i * CELL - SIZE / 2;
const J = Float32Array.from({ length: V * V * 2 }, (_, i) => (Math.sin(i * 127.1 + 3.7) * 43758.5453 % 1) * .3 * CELL);
const G = new Float32Array(V * V), D = new Float32Array(V * V);
let volume0 = 0, volume = 0;
function layFreshSnow() {
  for (let j = 0; j < V; j++) for (let i = 0; i < V; i++) {
    const x = wx(i), z = wx(j), k = Math.hypot(x, z) / shore(x, z), c = Math.hypot(x - CAMP.x, z - CAMP.z);
    let d = (.95 + .3 * Math.sin(x * .5 + z * .23) * Math.cos(z * .41) + 1.4 * smooth(c / 36) + .1 * Math.sin(x * 1.9 + Math.sin(z * 1.1) * 1.4) * Math.sin(z * 1.6 + x * .4)) * smooth((.97 - k) * 9) * smooth((c - 3.9) / 2.2) * smooth((pondAt(x, z) - 1.02) * 4);
    if (W.deep > 1 && d > .1) d *= W.deep + .16 * Math.sin(i * 2.7 + j * 1.3) * Math.cos(j * 2.1 - i * .9);
    for (const [kind, lx, lz] of LOOT) if (kind !== 'pile') d += .5 * Math.exp(-((x - lx) ** 2 + (z - lz) ** 2) / 1.6) * (k < .97 ? 1 : 0);
    D[at(i, j)] = d < .06 ? 0 : d;
  }
}
// The island is divided into nine meadows, each with its own progress.
const ZONES = 9, Z = new Uint8Array(V * V), zoneFull = new Float64Array(ZONES), zoneLeft = new Float64Array(ZONES); let spots = [];
function layZones() {
  spots = [[CAMP.x, CAMP.z]]; for (let i = 0; i < 8; i++) { const a = i * .7854 + W.turn, q = i % 2 ? 27 : 20; spots.push([Math.cos(a) * q, Math.sin(a) * q]); }
  for (let j = 0; j < V; j++) for (let i = 0; i < V; i++) { const x = wx(i) + Math.sin(j * .21) * 1.4, z = wx(j) + Math.sin(i * .19) * 1.4; let best = 1e9, k = 0; spots.forEach((p, n) => { const d = (x - p[0]) ** 2 + (z - p[1]) ** 2; if (d < best) { best = d; k = n; } }); Z[at(i, j)] = k; }
}
function sumZones(into) { into.fill(0); for (let a = 0; a < D.length; a++) if (D[a]) into[Z[a]] += D[a]; for (let k = 0; k < ZONES; k++) into[k] *= CELL * CELL; return into.reduce((p, q) => p + q, 0); }
const zoneDone = k => clamp(1 - zoneLeft[k] / zoneFull[k]);
const cellAt = (x, z) => at(clamp(Math.round((x + SIZE / 2) / CELL), 0, N), clamp(Math.round((z + SIZE / 2) / CELL), 0, N));
const depth = (x, z) => D[cellAt(x, z)];
const left = () => volume / volume0;

// Scene
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas: $('view'), antialias: true, powerPreference: 'high-performance' }); } catch { renderer = null; }
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(42, 1, .5, 220);
scene.fog = new THREE.Fog('#c3d8e8', 46, 130);
const hemi = new THREE.HemisphereLight('#dfefff', '#9dbbd6', 1.5), sun = new THREE.DirectionalLight('#fff1dc', 2.2);
sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -.0006; sun.shadow.normalBias = .05;
Object.assign(sun.shadow.camera, { left: -19, right: 19, top: 19, bottom: -19, near: 1, far: 70 });
scene.add(hemi, sun, sun.target);

// The grid is cut into tiles, so that only what the camera sees is drawn.
const TILE = 25, TILES = N / TILE;
function gridMesh(material) {
  const attrs = ['position', 'normal', 'color'].map(k => [k, new THREE.BufferAttribute(new Float32Array(V * V * 3), 3)]), g = new THREE.Group(); g.attrs = Object.fromEntries(attrs); attrs.forEach(([, a]) => a.setUsage(THREE.DynamicDrawUsage)); g.tiles = [];
  for (let q = 0; q < TILES; q++) for (let p = 0; p < TILES; p++) {
    const ix = []; for (let j = q * TILE; j < (q + 1) * TILE; j++) for (let i = p * TILE; i < (p + 1) * TILE; i++) { const a = at(i, j), b = a + 1, c = a + V, d = c + 1; ix.push(a, c, b, b, c, d); }
    const t = new THREE.BufferGeometry(); attrs.forEach(([k, a]) => t.setAttribute(k, a)); t.setIndex(ix); t.boundingSphere = new THREE.Sphere(new Vector3(wx((p + .5) * TILE), 1, wx((q + .5) * TILE)), TILE * CELL * .74 + 3);
    const m = new THREE.Mesh(t, material); m.receiveShadow = true; m.q = q; m.p = p; g.add(m); g.tiles.push(m);
  }
  scene.add(g); return g;
}
// A bare tile needs no snow, and a fully covered one needs no ground.
let tileCheck = 0;
function hideBare() { const t = snow.tiles[tileCheck = (tileCheck + 1) % snow.tiles.length]; let any = false, bare = false; for (let j = t.q * TILE; j <= (t.q + 1) * TILE && !(any && bare); j++) for (let i = t.p * TILE; i <= (t.p + 1) * TILE; i++) if (D[at(i, j)]) any = true; else bare = true; t.visible = any; land.tiles[tileCheck].visible = bare; }
const land = gridMesh(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95 }));
const snow = gridMesh(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .62 }));
snow.tiles.forEach(t => { t.castShadow = true; });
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
const snowTop = a => D[a] > 0 ? G[a] + D[a] : G[a] - .35;
const SNOWA = new Color(), SNOWB = new Color();
const LEAVES = LEAF.map(c => new Color(c)), MULCH = new Color('#a8522a');
const paintSnow = (c, a) => W.litter ? c.copy(LEAVES[(a * 7919 >> 3) % 6]).lerp(LEAVES[(a % 13 + (a / V | 0) % 7) % 6], .45).lerp(MULCH, .5).multiplyScalar(.6 + .4 * smooth(D[a] / .8)) : c.copy(SNOWA).lerp(SNOWB, smooth(D[a] / .85));
let GRASS = W.grass.map(c => new Color(c));
const SAND = new Color(), PATH = new Color('#e9c98a');
function paintLand(c, a, i, j) {
  const x = wx(i), z = wx(j), k = Math.hypot(x, z) / shore(x, z), w = Math.sin(x * .7 + Math.sin(z * .5) * 2) * Math.cos(z * .6);
  c.copy(GRASS[0]).lerp(w > 0 ? GRASS[2] : GRASS[1], Math.abs(w)).lerp(PATH, .85 * (1 - smooth((Math.hypot(x - CAMP.x, z - CAMP.z) - 2.9) / 1.6))).lerp(SAND, Math.max(smooth((k - .83) / .06), smooth((1.3 - pondAt(x, z)) * 6)));
}
const sea = new THREE.Mesh(new THREE.CircleGeometry(220, 48).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#9cc4d8', roughness: .35 }));
sea.position.y = -.35; sea.receiveShadow = true; scene.add(sea);
const foam = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .5 })); foam.frustumCulled = false; scene.add(foam);
function layFoam() { const p = [], ix = []; for (let i = 0; i <= 96; i++) { const a = i / 96 * Math.PI * 2, r = W.shore(a > Math.PI ? a - Math.PI * 2 : a); for (const k of [1.0, 1.075]) p.push(Math.cos(a) * r * k, -.3, Math.sin(a) * r * k); if (i < 96) { const b = i * 2; ix.push(b, b + 2, b + 1, b + 1, b + 2, b + 3); } } foam.geometry.dispose(); foam.geometry = new THREE.BufferGeometry(); foam.geometry.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); foam.geometry.setIndex(ix); }

// Everything that stands on the island lives in one group, so that sailing away can throw it out.
let flags = [], sweeps = [], ending = null;
let world = new THREE.Group(), floes = [], bumps = [], pines = [], plants = [], beds = [], litter = null, builds = {}, camp, boat, R;
scene.add(world);
// Trees keep a white cap until the snow around them has gone; the rest of the plants pop up on bare ground.
const free = (x, z, d) => Math.hypot(x, z) < shore(x, z) * .84 && Math.hypot(x - CAMP.x, z - CAMP.z) > 5.4 && pondAt(x, z) > 1.35 && Object.values(SITES).every(s => Math.hypot(x - s[0], z - s[1]) > 3.4) && LOOT.every(l => Math.hypot(x - l[1], z - l[2]) > d) && bumps.every(b => Math.hypot(x - b.x, z - b.z) > d);
function growTrees() {
  if (W.floe) for (let i = 0; i < 40; i++) { const a = R() * 6.28, r = 49 + R() * 36, s = 1.2 + R() * 2.6; const m = solid([part(new THREE.CylinderGeometry(1, .92, .5, 7), W.floe[i % 2], [0, 0, 0], [s, 1, s * (.7 + R() * .4)], [0, R() * 3, 0])]); m.position.set(Math.cos(a) * r, -.25, Math.sin(a) * r); m.phase = R() * 6; m.castShadow = false; floes.push(m); world.add(m); }
  for (let t = 0; pines.length < 48 && t < 2500; t++) {
    const x = (R() - .5) * 78, z = (R() - .5) * 78; if (!free(x, z, 2)) continue;
    const h = .85 + R() * .65, m = W.make.stand(h, pines.length); m.position.set(x, ground(x, z), z); if (S.isle) m.rotation.y = R() * 6;
    pines.push(m); bumps.push({ x, z, r: .55 }); world.add(m);
  }
  for (let t = 0; plants.length < 40 && t < 2500; t++) {
    const x = (R() - .5) * 74, z = (R() - .5) * 74; if (!free(x, z, 2.4)) continue;
    const tree = plants.length < 30, m = tree ? W.make.tree(plants.length) : W.make.rock();
    m.position.set(x, ground(x, z), z); m.rotation.y = R() * 6; m.tree = tree; m.grow = tree ? 0 : 1; m.size = .8 + R() * .5; m.scale.setScalar(tree ? .001 : m.size); plants.push(m); bumps.push({ x, z, r: .6 }); world.add(m);
  }
}
function sowBeds() {
  beds = W.beds.map(([geo, n]) => {
    const m = new THREE.InstancedMesh(geo(), MAT, n); m.frustumCulled = false; m.receiveShadow = true; m.spots = [];
    while (m.spots.length < n) { const a = R() * 6.28, r = Math.sqrt(R()) * 36, x = Math.cos(a) * r, z = Math.sin(a) * r; if (r < shore(x, z) * .84 && Math.hypot(x - CAMP.x, z - CAMP.z) > 3 && pondAt(x, z) > 1.15) m.spots.push({ x, z, y: ground(x, z), s: .9 + R() * .9, a: R() * 6, g: 0 }); }
    world.add(m); return m;
  });
  // Single leaves lying on the heaps. They sink with the heap and go when it has gone.
  litter = null; if (!W.litter) return;
  const m = new THREE.InstancedMesh(leafShape.clone(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8 }), 8500); m.frustumCulled = false; m.receiveShadow = true; m.spots = [];
  const list = []; while (list.length < 8500) { const a = R() * 6.28, r = Math.sqrt(R()) * 41, x = Math.cos(a) * r, z = Math.sin(a) * r; if (r > shore(x, z) * .95) continue; list.push({ x, z, a: cellAt(x, z), c: Math.floor(R() * 6), y: ground(x, z), s: .45 + R() * .5, q: new Quaternion().setFromEuler(new Euler((R() - .5) * .9, R() * 6, (R() - .5) * .9)), d: -1 }); }
  // Sorted by place, so that a swept patch is a short stretch of the list.
  m.spots = list.sort((p, q) => p.a - q.a); m.first = new Int32Array(V * V + 1); for (let a = 0, i = 0; a <= V * V; a++) { while (i < list.length && list[i].a < a) i++; m.first[a] = i; } list.forEach((l, i) => m.setColorAt(i, LEAVES[l.c]));
  world.add(m); litter = m;
}
function dropLitter(i0 = 0, i1 = N, j0 = 0, j1 = N) {
  if (!litter) return; const { first, spots: list } = litter; let lo = 1e9, hi = -1;
  for (let j = j0; j <= j1; j++) for (let i = first[at(i0, j)], e = first[at(i1, j) + 1]; i < e; i++) { const l = list[i], d = D[l.a]; if (d === l.d) continue; l.d = d; mat4.compose(v1.set(l.x, l.y + d + .05, l.z), l.q, v2.setScalar(d ? l.s : .0001)); litter.setMatrixAt(i, mat4); if (i < lo) lo = i; if (i > hi) hi = i; }
  if (hi >= 0) { litter.instanceMatrix.addUpdateRange(lo * 16, (hi - lo + 1) * 16); litter.instanceMatrix.needsUpdate = true; }
}
const mat4 = new Matrix4(), quat = new Quaternion(), turn = new Euler(), up = new Vector3(0, 1, 0), v1 = new Vector3(), v2 = new Vector3();
function plantBeds(dt, all) {
  for (const m of beds) {
    let hit = false;
    m.spots.forEach((s, i) => { if (!all && (s.g >= 1 || depth(s.x, s.z) > 0)) return; if (s.g < 1) s.g = Math.min(1, s.g + dt * 2.5); const k = s.g * s.s * (1 + .35 * Math.sin(s.g * Math.PI)); mat4.compose(v1.set(s.x, s.y, s.z), quat.setFromAxisAngle(up, s.a), v2.setScalar(k || .0001)); m.setMatrixAt(i, mat4); hit = true; });
    if (hit) m.instanceMatrix.needsUpdate = true;
  }
}

const place = (m, x, z, r = 0) => { m.position.set(x, ground(x, z), z); m.rotation.y = r; world.add(m); return m; };
const GREY = new THREE.MeshStandardMaterial({ vertexColors: true, color: '#8ba0b2', roughness: .95 }), PONDS = new THREE.MeshStandardMaterial({ color: '#35b3d6', roughness: .25 });
const BOATX = 5; let boatZ = 0, built = -1;
function buildWorld(i) {
  if (built >= 0) { scene.remove(world); world.traverse(o => { if (o.geometry && o.geometry !== bead) o.geometry.dispose(); if (o.dispose) o.dispose(); }); world = new THREE.Group(); scene.add(world); }
  built = i; W = ISLES[i]; SITES = W.sites; LOOT = W.loot; PRICE = W.price; PAY = W.pay; GRASS = W.grass.map(c => new Color(c)); R = rnd01(W.seed);
  if (!W.litter) { SNOWA.set(W.low); SNOWB.set(W.high); } SAND.set(W.seaside);
  for (const [l, k] of [[SKY, 'sky'], [SEA, 'sea'], [WARM, 'warm']]) W[k].forEach((c, n) => l[n].set(c));
  floes = []; bumps = []; pines = []; plants = []; loot = []; snow.tiles[0].material.roughness = W.rough;
  for (let j = 0; j < V; j++) for (let n = 0; n < V; n++) { const a = at(n, j); G[a] = ground(wx(n) + J[a * 2], wx(j) + J[a * 2 + 1]); }
  shape(land, a => G[a], paintLand); layFoam(); layZones(); if (ending) scene.remove(ending); ending = W.make.end?.() || W.end(); ending.visible = false; scene.add(ending); foam.visible = i < 3; growTrees(); sowBeds();
  camp = place(W.make.camp(), CAMP.x, CAMP.z); bumps.push({ x: CAMP.x - 2.9, z: CAMP.z - 1.2, r: 1.3 }, { x: CAMP.x + 2.8, z: CAMP.z - 1, r: 1.05 }, { x: CAMP.x, z: CAMP.z, r: .6 });
  builds = Object.fromEntries(Object.entries(SITES).map(([k, [x, z, r]]) => { const m = place(W.make[k](), x, z, r); m.scale.setScalar(1.15); m.traverse(o => { if (o.isMesh) o.own = o.material; }); bumps.push({ x, z, r: 1.6 }); return [k, m]; }));
  if (W.pond) { const [x, z, r] = W.pond, m = new THREE.Mesh(new THREE.CircleGeometry(r * 1.12, 40).rotateX(-Math.PI / 2), PONDS); m.position.set(x, .66, z); m.receiveShadow = true; world.add(m); for (let n = 0; n < 7; n++) { const a = n * 2.4, d = r * (.25 + n % 3 * .25), p = solid([part(rod(1, 9), n % 2 ? '#4f9e46' : '#6cb858', [0, 0, 0], [.55, .05, .5]), ...(n % 3 ? [] : [part(dot, '#ff9fc0', [0, .12, 0], [.2, .16, .2])])]); p.position.set(x + Math.cos(a) * d, .7, z + Math.sin(a) * d); world.add(p); } bumps.push({ x, z, r: r * 1.02 }); }
  boat = makeBoat(); boatZ = Math.sqrt(1600 - 25); for (let n = 0; n < 4; n++) boatZ = Math.sqrt((shore(BOATX, boatZ) * 1.02) ** 2 - BOATX ** 2); boat.position.set(BOATX, -.1, boatZ); boat.rotation.y = 1.2; world.add(boat);
  flags = spots.map(([x, z], k) => { let fx = x, fz = z; for (let t = 0; t < 20 && !bumps.every(b => Math.hypot(fx - b.x, fz - b.z) > b.r + .7); t++) { fx = x + Math.cos(t * 1.3) * (1 + t * .25); fz = z + Math.sin(t * 1.3) * (1 + t * .25); } if (!k) { fx = CAMP.x - 1.9; fz = CAMP.z - 3.4; } const f = place(makeFlag(), fx, fz); f.visible = false; return f; });
  guest = null; guestIn = 55; sweeps = [];
}
function dressBuild(k) { const on = S[k] > 0, m = builds[k]; m.traverse(o => { if (o.isMesh) o.material = on ? o.own : o.own === MAT ? GREY : o.own; }); m.rotation.z = on ? 0 : .13; m.position.y = ground(...SITES[k]) - (on ? 0 : .25); if (m.beam) m.beam.visible = on; if (m.fly) { m.fly.position.set(0, 0, 0); if (m.top) { m.top.scale.set(1, on ? 1 : .22, 1); m.top.position.y = on ? 0 : -.1; } } }
let loot = [];
function layLoot() {
  loot.forEach(l => world.remove(l.m)); loot = [];
  LOOT.forEach(([kind, x, z], id) => {
    const taken = S.got.includes(id), pet = kind in ANIMALS;
    if (taken && !pet) return;
    const m = new THREE.Group(), body = kind === 'chest' ? makeChest() : kind === 'heat' ? W.make.gem() : kind === 'pile' ? W.make.pile(id) : ANIMALS[kind]();
    m.add(body); place(m, x, z, kind === 'chest' ? .4 : 0);
    if (pet && !taken) { m.ice = W.make.cover(); m.add(m.ice); }
    loot.push({ id, kind, x, z, m, body, pet, free: taken, tx: x, tz: z, wait: 0 });
  });
}
const fox = makeFox(); scene.add(fox); fox.scale.setScalar(1.12);
const hero = { x: CAMP.x, z: CAMP.z + 2.4, a: 0, v: 0, hop: 0 };
function dressFox() {
  for (const [g, list] of [[fox.hand, W.tools[S.tool]()], [fox.pack, W.packs[S.pack]()], [fox.extra, LOOK_ART[S.look]()]]) { g.clear(); list.forEach(m => g.add(m)); }
  fox.legs.forEach(l => l.children[0].scale.setScalar(1 + S.boots * .13));
  fox.bootMesh?.forEach(b => b.parent.remove(b)); air[0].material.color.set(W.air[1] || '#fff'); fox.bootMesh = S.boots ? fox.legs.map(l => { const b = solid([part(box(), [C.red, C.blue, C.gold][S.boots - 1], [0, -.17, .06], [.3, .26, .42])]); l.add(b); return b; }) : [];
}
const arrow = solid([part(cone(4), C.red, [0, 0, .55], [.42, .7, .16], [1.57, 0, 0]), part(box(), C.red, [0, 0, 0], [.34, .13, .6])]); arrow.castShadow = false; scene.add(arrow);
// Snowflakes or leaves in the air: fewer and fewer as the island clears.
const AIR = 90, air = [new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.07, 0), new THREE.MeshBasicMaterial({ color: '#ffffff' }), AIR), new THREE.InstancedMesh(leafShape, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8 }), AIR)], flakes = Array.from({ length: AIR }, () => ({ x: (Math.random() - .5) * 34, y: Math.random() * 14, z: (Math.random() - .5) * 34, a: Math.random() * 6, v: .8 + Math.random() }));
air.forEach(m => { m.frustumCulled = false; scene.add(m); }); flakes.forEach((f, i) => air[1].setColorAt(i, LEAVES[i % 6]));
function moveAir(dt, p) {
  const leafy = W.air[0] === 'leaf'; air.forEach((m, k) => { m.visible = k === +leafy && !S.won && !calm; }); const m = air[+leafy]; if (!m.visible) return; m.count = Math.round(AIR * (1 - p) ** .7);
  for (let i = 0; i < m.count; i++) { const f = flakes[i]; f.y -= f.v * dt * W.air[2]; f.a += dt * f.v; if (f.y < 0) f.y += 14; const x = ((f.x + Math.sin(f.a) * .8 - hero.x) % 34 + 51) % 34 - 17 + hero.x, z = ((f.z + Math.cos(f.a * .7) * .8 - hero.z) % 34 + 51) % 34 - 17 + hero.z; mat4.compose(v1.set(x, f.y + 1, z), quat.setFromEuler(turn.set(f.a, f.a * 1.3, f.a * .6)), v2.setScalar(leafy ? .42 : 1)); m.setMatrixAt(i, mat4); }
  m.instanceMatrix.needsUpdate = true;
}

// Drops, coins and sparks share one pool.
const BITS = 150, bitsMesh = new THREE.InstancedMesh(bead, new THREE.MeshStandardMaterial({ roughness: .3 }), BITS), bits = Array.from({ length: BITS }, () => ({ t: 1, life: 0 }));
bitsMesh.frustumCulled = false; scene.add(bitsMesh); let nextBit = 0;
function bit(color, size, from, vel, home, life = .7) { const b = bits[nextBit], i = nextBit; nextBit = (nextBit + 1) % BITS; Object.assign(b, { t: 0, life, size, flat: color === C.gold, leaf: W.litter && LEAF.includes(color), spin: Math.random() * 6, p: from.clone(), v: vel, home }); bitsMesh.setColorAt(i, new Color(color)); bitsMesh.instanceColor.needsUpdate = true; }
const spray = () => new Vector3((Math.random() - .5) * 6, 4 + Math.random() * 4, (Math.random() - .5) * 6);
function burst(x, z, colors, n = 26, h = 1) { for (let i = 0; i < n; i++) bit(colors[i % colors.length], .1 + Math.random() * .09, new Vector3(x, ground(x, z) + h, z), spray(), null, 1); }
function moveBits(dt) {
  bits.forEach((b, i) => {
    if (b.t < 1) { b.t = Math.min(1, b.t + dt / b.life); b.v.y -= 14 * dt; b.p.addScaledVector(b.v, dt); if (b.home) b.p.lerp(v1.copy(b.home()), b.t ** 3); }
    const s = b.t < 1 ? b.size * (b.home ? 1 : 1 - b.t * b.t) : .0001;
    if (b.leaf) quat.setFromEuler(turn.set(b.spin + b.t * 7, b.spin * 2, b.t * 5)); else quat.identity();
    mat4.compose(b.p || v1.set(0, -9, 0), quat, b.leaf ? v2.set(s * 1.5, s * .3, s * 2.3) : v2.set(s, b.flat ? s * .45 : s, s)); bitsMesh.setMatrixAt(i, mat4);
  });
  bitsMesh.instanceMatrix.needsUpdate = true;
}
const toPack = () => new Vector3(fox.position.x, fox.position.y + 1, fox.position.z);

// Sound
let ac, hiss;
function wakeSound() {
  if (ac || !S.sound) return;
  try {
    ac = new (window.AudioContext || window.webkitAudioContext)();
    const b = ac.createBuffer(1, ac.sampleRate, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(); hiss = ac.createGain(); s.buffer = b; s.loop = true; f.type = 'bandpass'; f.frequency.value = 1500; f.Q.value = .6; hiss.gain.value = 0; s.connect(f).connect(hiss).connect(ac.destination); s.start();
  } catch { ac = null; }
}
function beep(...notes) { if (!ac || !S.sound) return; notes.forEach((f, i) => { const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + i * .09; o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(.13, t); g.gain.exponentialRampToValueAtTime(.001, t + .24); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + .26); }); }

// Melting. Returns how much snow went away.
function melt(x, z, r, rate, dt) {
  const i0 = clamp(Math.floor((x - r + SIZE / 2) / CELL), 1, N - 1), i1 = clamp(Math.ceil((x + r + SIZE / 2) / CELL), 1, N - 1), j0 = clamp(Math.floor((z - r + SIZE / 2) / CELL), 1, N - 1), j1 = clamp(Math.ceil((z + r + SIZE / 2) / CELL), 1, N - 1);
  let sum = 0;
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
    const a = at(i, j); if (!D[a]) continue;
    const q = 1 - ((wx(i) - x) ** 2 + (wx(j) - z) ** 2) / (r * r); if (q <= 0) continue;
    let k = Math.min(D[a], rate * dt * Math.sqrt(q)); if (D[a] - k < .05) k = D[a];
    D[a] -= k; sum += k; zoneLeft[Z[a]] -= k * CELL * CELL;
  }
  if (sum) touch(i0, i1, j0, j1, sum);
  return sum * CELL * CELL;
}
function touch(i0, i1, j0, j1, sum) { shape(snow, snowTop, paintSnow, Math.max(0, i0 - 1), Math.min(N, i1 + 1), Math.max(0, j0 - 1), Math.min(N, j1 + 1)); dropLitter(i0, i1, j0, j1); volume = Math.max(0, volume - sum * CELL * CELL); }
// The mill works on one strip of the island at a time, so that no frame has to redraw everything.
let strip = 0;
function breeze(dt) { const h = 8, j0 = strip * h, j1 = Math.min(N, j0 + h - 1), loss = .0006 * dt * Math.ceil(V / h); let sum = 0; for (let a = at(0, j0); a <= at(N, j1); a++) if (D[a]) { const k = D[a] - loss < .05 ? D[a] : loss; D[a] -= k; sum += k; zoneLeft[Z[a]] -= k * CELL * CELL; } if (sum) touch(0, N, j0, j1, sum); strip = (strip + 1) % Math.ceil(V / h); }

// A meadow that is almost clear finishes itself: the last bits run away from the flag in a wave.
function checkZones() {
  for (let k = 0; k < ZONES; k++) if (!S.clean.includes(k) && zoneFull[k] && zoneLeft[k] < zoneFull[k] * .1) {
    S.clean.push(k); const f = flags[k], n = Math.max(5, Math.round(PAY[S.pack] * (.6 + S.clean.length * .06) / 5) * 5); f.visible = true; f.pop = 1; earn(n); toast(T.meadow(T.zones[k], n)); beep(523, 659, 784, 1047); buzz(40);
    burst(f.position.x, f.position.z, [C.sun, C.red, C.white, C.blue], 44, 1.6); fly(f.position, 10); let i0 = N, i1 = 0, j0 = N, j1 = 0; for (let j = 0; j < V; j++) for (let i = 0; i < V; i++) if (Z[at(i, j)] === k && D[at(i, j)]) { i0 = Math.min(i0, i); i1 = Math.max(i1, i); j0 = Math.min(j0, j); j1 = Math.max(j1, j); }
    if (i1 >= i0) sweeps.push({ k, i0, i1, j0, j1, r: 0, x: f.position.x, z: f.position.z }); did('meadow'); hud();
  }
  return S.clean.length;
}
function runSweeps(dt) {
  for (const w of sweeps) { w.r += dt * 26; let sum = 0, more = false; for (let j = w.j0; j <= w.j1; j++) for (let i = w.i0; i <= w.i1; i++) { const a = at(i, j); if (!D[a] || Z[a] !== w.k) continue; if (Math.hypot(wx(i) - w.x, wx(j) - w.z) > w.r) { more = true; continue; } const k = D[a] < .1 ? D[a] : Math.min(D[a], 5 * dt); D[a] -= k; sum += k; if (D[a]) more = true; } if (sum) { zoneLeft[w.k] -= sum * CELL * CELL; touch(w.i0, w.i1, w.j0, w.j1, sum); } w.done = !more; }
  if (sweeps.some(w => w.done)) { sweeps.filter(w => w.done).forEach(w => { zoneLeft[w.k] = 0; }); sweeps = sweeps.filter(w => !w.done); }
}
const earn = n => { S.coins += n; S.day.coins += n; };
const fly = (p, n) => { for (let i = 0; i < n; i++) bit(C.gold, .17, new Vector3(p.x, ground(p.x, p.z) + 1.6, p.z), spray(), toPack, .8 + Math.random() * .5); };
const buzz = ms => { try { if (S.sound) navigator.vibrate?.(ms); } catch { /* no motor */ } };

// Pip's wishes: one small thing to do at a time. No clock, no loss, and the next one comes when this one is done.
const WISH = { meadow: [1, 1], chest: [2, 0], pet: [1, 1], pile: [2, 0], guest: [1, 1], job: [3, 0] };
function nextWish() {
  if (S.won) { S.quest = null; return; }
  const left1 = k => loot.filter(l => !l.free && (k === 'pet' ? l.pet : l.kind === k)).length, can = { meadow: S.clean.length < ZONES - 1, chest: left1('chest') > 1, pet: left1('pet') > 0, pile: left1('pile') > 1, guest: S.asked > 2, job: true }, order = ['job', 'meadow', 'chest', 'pet', 'pile', 'guest'];
  let k; do k = order[S.asked++ % order.length]; while (!can[k]); S.quest = { k, isle: S.isle, n: 0, of: k === 'job' && S.asked < 3 ? 1 : WISH[k][0] };
}
function did(k) {
  const q = S.quest; if (!q || q.k !== k || q.over) return; q.n++;
  if (q.n >= q.of) { q.over = 1; const n = Math.max(5, Math.round(PAY[S.pack] * .5 / 5) * 5); setTimeout(() => { if (S.quest !== q) return; earn(n); toast(T.wishDone(n)); beep(659, 784, 988); fly(hero, 6); fox.spin = .5; nextWish(); hud(); save(); }, 1900); }
  hud();
}
const paidRate = () => 1 + .1 * S.look + .25 * S.house;
const worth = () => Math.max(1, Math.round(PAY[S.pack] * S.fill / TANK[S.pack] * paidRate()));

// One step of the world.
const input = { x: 0, z: 0 }, keys = {};
let guest = null, guestIn = 55, bedtime = false, warned = false, boatLatch = false, jump = 0;
let flow = 0, homeward = false;
const halo = new THREE.Mesh(new THREE.RingGeometry(.9, 1, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#fff3b0', transparent: true, opacity: 0, depthWrite: false })); scene.add(halo);
let clock = 0, campLatch = false, finale = 0, show = null, meltGlow = 0, wasFull = false;
function step(dt) {
  clock += dt; if (!S.won) S.time += dt;
  let ix = input.x + (keys.ArrowRight || keys.KeyD ? 1 : 0) - (keys.ArrowLeft || keys.KeyA ? 1 : 0), iz = input.z + (keys.ArrowDown || keys.KeyS ? 1 : 0) - (keys.ArrowUp || keys.KeyW ? 1 : 0);
  let il = Math.hypot(ix, iz);
  // The campfire button lets Pip run home by himself.
  if (il > .08) homeward = false; else if (homeward) { const hx = CAMP.x - hero.x, hz = CAMP.z + 2.2 - hero.z, h = Math.hypot(hx, hz); if (h < .6) homeward = false; else { ix = hx / h; iz = hz / h; il = 1; } }
  if (il > 1) { ix /= il; iz /= il; }
  if (finale > 0 && finale < 4.5) ix = iz = 0;
  const full = S.fill >= TANK[S.pack], sink = depth(hero.x, hero.z), sp = BOOTS[S.boots] * (1 - .62 * clamp(sink / .7)) * Math.min(1, il);
  if (il > .08) {
    const want = Math.atan2(ix, iz); let da = want - hero.a; da = Math.atan2(Math.sin(da), Math.cos(da)); hero.a += da * Math.min(1, dt * 12);
    const u = Math.min(1, il); let nx = hero.x + ix / u * sp * dt, nz = hero.z + iz / u * sp * dt;
    for (const b of bumps) { const dx = nx - b.x, dz = nz - b.z, d = Math.hypot(dx, dz), m = b.r + .42; if (d < m && d > 0) { const side = dx * iz - dz * ix >= 0 ? 1 : -1, slide = sp * dt * .75; nx = b.x + dx / d * m - dz / d * side * slide; nz = b.z + dz / d * m + dx / d * side * slide; } }
    const r = Math.hypot(nx, nz), lim = shore(nx, nz) * .93; if (r > lim) { nx *= lim / r; nz *= lim / r; }
    hero.x = nx; hero.z = nz;
  }
  hero.v = mix(hero.v, il > .08 ? sp : 0, Math.min(1, dt * 10));
  if (S.heat > 0) S.heat -= dt;
  const hot = S.heat > 0 ? 1.6 : 1;
  let got = 0;
  if (!S.won) { const [r, rate] = TOOL[S.tool], rr = r * (hot > 1 ? 1.45 : 1) * (1 + .2 * flow); got = melt(hero.x + Math.sin(hero.a) * rr * .55, hero.z + Math.cos(hero.a) * rr * .55, rr, rate / W.hard * hot * (1 + .35 * flow) * (full ? .3 : 1), dt); }
  // Clearing without a break warms Pip up: wider and faster.
  flow = clamp(flow + (got && !full ? dt / 5 : -dt / 1.6));
  if (got && !full) {
    gather(got);
    if (Math.random() < dt * 26) { const a = hero.a + (Math.random() - .5) * 1.4, r = TOOL[S.tool][0] * (.6 + Math.random() * .6); bit(W.spark[Math.floor(Math.random() * W.spark.length)], .07 + Math.random() * .07, new Vector3(hero.x + Math.sin(a) * r, ground(hero.x, hero.z) + .7, hero.z + Math.cos(a) * r), new Vector3((Math.random() - .5) * 3, 4, (Math.random() - .5) * 3), toPack); }
  }
  meltGlow = mix(meltGlow, got ? 1 : 0, Math.min(1, dt * 8));
  if (S.fill >= TANK[S.pack] && !wasFull) { toast(T.full); beep(523, 392); } wasFull = S.fill >= TANK[S.pack];
  // Helpers
  if (S.mill && !S.won) breeze(dt);
  const mv = W.mover; if (S.light && (!S.won || mv)) { const [x, z] = SITES.light, a = clock * (mv ? mv.v : .5), r = mv ? mv.r + mv.dr * Math.sin(clock * .11) : 6 + 3.5 * Math.sin(clock * .13); if (mv) { const b = builds.light, px = x + Math.sin(a) * r, pz = z + Math.cos(a) * r; b.fly.position.set(Math.sin(a) * r, 0, Math.cos(a) * r).applyAxisAngle(up, -b.rotation.y).divideScalar(1.15); b.fly.position.y = mv.y ? mv.y + Math.sin(clock) * .3 : (ground(px, pz) + depth(px, pz) * .5 - b.position.y) / 1.15; b.fly.rotation.y = mv.face ? a + 1.57 - b.rotation.y : mv.spin ? clock : 0; } if (!S.won) melt(x + Math.sin(a) * r, z + Math.cos(a) * r, 1.6, .5, dt); }
  for (const l of loot) if (l.pet && l.free) movePet(l, dt);
  // Finds
  for (const l of loot) if (!l.free && (l.kind === 'pile' || depth(l.x, l.z) < .25) && Math.hypot(hero.x - l.x, hero.z - l.z) < (l.kind === 'pile' ? 2.7 : 2.1)) take(l);
  if (jump > 0) jump = Math.max(0, jump - dt * 1.5);
  moveGuest(dt);
  for (const k in SITES) if (!S.found.includes(k) && Math.hypot(hero.x - SITES[k][0], hero.z - SITES[k][1]) < 4.2) { S.found.push(k); toast(T.found[k]); beep(392, 523, 659); }
  // Camp
  const home = Math.hypot(hero.x - CAMP.x, hero.z - CAMP.z) < 3.4;
  if (!home) campLatch = false;
  if (home && !campLatch && S.won && (!finale || finale > 10)) { campLatch = true; S.fill = TANK[S.pack] * .4; openJob(); }
  if (home && !campLatch && S.fill >= TANK[S.pack] * .4 && !finale) { campLatch = true; openJob(); }
  // Another island
  const pier = S.open && Math.hypot(hero.x - BOATX, hero.z - boatZ) < 4.4; if (!pier) boatLatch = false; else if (!boatLatch && (!finale || finale > 5)) { boatLatch = true; map(); }
  // The end of the day comes at the campfire, or a little later wherever Pip is.
  const rest = remain(); if (rest < 120 && !warned) { warned = true; toast(T.soon, 6000); }
  if (rest <= 0 && (!finale || finale > 9) && $('veil').hidden && (home || rest < -60)) evening();
  // Milestones
  const p = left();
  runSweeps(dt); const clear = S.won ? 0 : checkZones();
  if (p < .5 && !S.half) { S.half = 1; toast(T.half); beep(523, 659, 784); }
  if (clear === ZONES - 1 && !S.near) { S.near = 1; toast(T.almost); }
  if ((clear === ZONES && !sweeps.length || p < .004) && !S.won) { S.won = 1; S.quest = null; S.clean = spots.map((_, k) => k); flags.forEach(f => { f.visible = true; }); S.open = Math.min(ISLES.length - 1, Math.max(S.open, S.isle + 1)); finale = .001; D.fill(0); volume = 0; shape(snow, snowTop, paintSnow); dropLitter(); beep(392, 523, 659, 784, 1047); save(); }
  if (finale) { const f = finale; finale += dt; if (finale < 8 && Math.floor(f * 3) !== Math.floor(finale * 3)) burst(hero.x + (Math.random() - .5) * 14, hero.z + (Math.random() - .5) * 10, [C.red, C.sun, C.blue, C.pink, C.white], 20, 4); if (f < 4.5 && finale >= 4.5) winSheet(); }
}
// Now and then somebody runs away with the coins. Catching them is a bonus; if they get away, nothing is lost.
function moveGuest(dt) {
  if (S.won) { if (guest) { world.remove(guest.m); guest = null; } return; }
  if (!guest) {
    guestIn -= dt; if (guestIn > 0 || S.fill >= TANK[S.pack] || remain() < 60) return;
    let x, z, t = 0; do { const a = Math.random() * 6.28; x = hero.x + Math.sin(a) * 8; z = hero.z + Math.cos(a) * 8; } while (t++ < 30 && !(Math.hypot(x, z) < shore(x, z) * .8 && bumps.every(b => Math.hypot(x - b.x, z - b.z) > b.r + .8)));
    guest = { x, z, a: 0, t: 26, m: W.make.guest() }; world.add(guest.m); toast(T.guest, 4500); beep(784, 659, 784, 659); return;
  }
  guest.t -= dt; const dx = guest.x - hero.x, dz = guest.z - hero.z, d = Math.hypot(dx, dz) || 1;
  if (d < 1.9) { const n = Math.max(5, Math.round(PAY[S.pack] * .7 / 5) * 5); earn(n); S.caught++; meet('g' + S.isle); did('guest'); buzz(30); toast(T.caught(n)); beep(523, 659, 784, 1047, 1319); gather(melt(guest.x, guest.z, 3.6, 40, .1)); burst(guest.x, guest.z, [C.gold, C.white, C.red, C.sun], 46, 1.2); for (let i = 0; i < 14; i++) bit(C.gold, .17, new Vector3(guest.x, ground(guest.x, guest.z) + 1, guest.z), spray(), toPack, .9 + Math.random() * .4); }
  if (d < 1.9 || guest.t <= 0) { if (d >= 1.9) toast(T.away); world.remove(guest.m); guest = null; guestIn = 110 + Math.random() * 50; hud(); return; }
  // It runs from Pip a little slower than Pip can run, and turns back from the shore.
  if (d < 11) { const r = Math.hypot(guest.x, guest.z), edge = smooth((r / shore(guest.x, guest.z) - .6) * 5) * 1.6; let ux = dx / d - guest.x / (r || 1) * edge + Math.sin(clock * 1.3) * .5, uz = dz / d - guest.z / (r || 1) * edge + Math.cos(clock * 1.1) * .5; for (const b of bumps) { const bx = guest.x - b.x, bz = guest.z - b.z, q = Math.hypot(bx, bz); if (q < b.r + 1.3) { ux += bx / q * 2; uz += bz / q * 2; } } const u = Math.hypot(ux, uz) || 1, v = BOOTS[S.boots] * (guest.t > 14 ? .52 : .32); guest.x += ux / u * v * dt; guest.z += uz / u * v * dt; guest.a = Math.atan2(ux, uz); }
}
// Snow or leaves that Pip has picked up.
function gather(n) { S.fill = Math.min(TANK[S.pack], S.fill + n); }
function movePet(l, dt) {
  l.wait -= dt;
  if (l.wait <= 0) {
    let best = 1e9; for (let t = 0; t < 14; t++) { const a = Math.random() * 6.28, r = Math.random() * 36, x = Math.cos(a) * r, z = Math.sin(a) * r, d = Math.hypot(x - l.x, z - l.z) + (depth(x, z) ? 0 : 60); if (d < best) { best = d; l.tx = x; l.tz = z; } }
    l.wait = 4 + Math.random() * 4;
  }
  const dx = l.tx - l.x, dz = l.tz - l.z, d = Math.hypot(dx, dz), deep = depth(l.x + dx / (d || 1) * .7, l.z + dz / (d || 1) * .7);
  l.go = d > .5; if (l.go) { const v = deep ? .7 : 2.6; l.x += dx / d * v * dt; l.z += dz / d * v * dt; l.m.rotation.y = Math.atan2(dx, dz); }
  if (!S.won) melt(l.x + dx / (d || 1) * .6, l.z + dz / (d || 1) * .6, 1, .3, dt);
}
const meet = k => { if (!S.met.includes(k)) S.met.push(k); };
function take(l) {
  S.got.push(l.id); l.free = true;
  if (l.kind === 'chest') { const n = Math.round(PAY[S.pack] * .8 / 5) * 5 || 5; earn(n); did('chest'); l.open = .01; toast(T.chest(n)); beep(523, 659, 784, 1047); for (let i = 0; i < 16; i++) bit(C.gold, .17, new Vector3(l.x, ground(l.x, l.z) + .8, l.z), spray(), toPack, .9 + Math.random() * .4); }
  else if (l.kind === 'pile') { world.remove(l.m); jump = 1; did('pile'); buzz(30); gather(melt(l.x, l.z, 4.6, 60, .1)); toast(T.pile); beep(330, 440, 587, 784); burst(l.x, l.z, W.spark, 80, 1.4); }
  else if (l.kind === 'heat') { S.heat = FEVER; world.remove(l.m); toast(T.heat); beep(659, 880, 1175); burst(l.x, l.z, [C.sun, '#ff8a1f', C.white]); }
  else { did('pet'); meet(l.kind); l.m.remove(l.m.ice); toast(T.free(l.kind)); beep(784, 988, 1175); burst(l.x, l.z, W.spark, 40); }
  hud(); save();
}

// Drawing one frame
const DUSK = ['#e79a78', '#7d83b8', '#ff9d5c'].map(c => new Color(c)); let dusk = 0;
const eye = new Vector3(), aim = new Vector3(); let eyeSet = false;
function draw(dt) {
  const p = smooth(1 - left()), wide = $('app').clientWidth, H = $('app').clientHeight;
  fox.position.set(hero.x, ground(hero.x, hero.z) + Math.min(.3, depth(hero.x, hero.z) * .3) + Math.sin(jump * Math.PI) * 1.9, hero.z); fox.rotation.y = hero.a;
  const run = clamp(hero.v / 5), ph = clock * (7 + S.boots * 1.6);
  if (fox.spin > 0) { fox.spin = Math.max(0, fox.spin - dt); fox.rotation.y += fox.spin * 9; }
  fox.legs.forEach((l, i) => { l.rotation.x = Math.sin(ph + i * Math.PI) * .9 * run; }); fox.body.position.y = Math.abs(Math.sin(ph)) * .13 * run + Math.sin(clock * 2.4) * .012; fox.body.rotation.x = .1 * run; fox.tail.rotation.y = Math.sin(clock * 3 + ph * .3) * .35; fox.head.rotation.z = Math.sin(clock * 1.7) * .05;
  fox.hand.children.forEach(m => { if (m.flick) m.scale.y = 1 + Math.sin(clock * 17) * .08 + meltGlow * .25; if (m.twirl) m.rotation.y = clock * 9; }); fox.hand.rotation.y = !S.isle ? 0 : Math.sin(clock * 11) * .55 * meltGlow; camp.fire.scale.set(1, 1 + Math.sin(clock * 13) * .1, 1);
  for (const t of pines) if (t.cap) { const d = depth(t.position.x + .9, t.position.z + .9) + depth(t.position.x - .9, t.position.z + .9); if (!d && t.cap.visible) { t.cap.scale.multiplyScalar(1 - dt * 1.8); if (t.cap.scale.x < .72) t.cap.visible = false; } }
  for (const t of plants) if (t.grow < 1 && !depth(t.position.x, t.position.z)) { t.grow = Math.min(1, t.grow + dt * 1.7); t.scale.setScalar(Math.max(.001, t.size * t.grow * (1 + .4 * Math.sin(t.grow * Math.PI)))); }
  for (const t of [pines, plants]) for (const m of t) { const dz = m.position.z - hero.z, on = dz > -.1 && dz < 4.2 && Math.abs(m.position.x - hero.x) < 1.9 && !finale; if (on !== !!m.ghost) { m.ghost = on; m.material = on ? GHOST : MAT; if (m.cap) m.cap.material = m.material; } }
  plantBeds(dt); moveAir(dt, p); hideBare();
  flags.forEach((f, i) => { if (!f.visible) return; f.cloth.rotation.y = Math.sin(clock * 3 + i) * .35; if (f.pop > 0) { f.pop = Math.max(0, f.pop - dt * 1.2); f.scale.setScalar(1 + Math.sin(f.pop * 14) * f.pop * .5); } });
  { const rr = TOOL[S.tool][0] * (S.heat > 0 ? 1.45 : 1) * (1 + .2 * flow); halo.visible = flow > .05 && !S.won; halo.material.opacity = flow * .65; halo.scale.setScalar(rr * (1 + Math.sin(clock * 6) * .03 * flow)); halo.position.set(hero.x + Math.sin(hero.a) * rr * .55, ground(hero.x, hero.z) + .14, hero.z + Math.cos(hero.a) * rr * .55); }
  if (guest) { const y = Math.abs(Math.sin(clock * 7)); guest.m.position.set(guest.x, ground(guest.x, guest.z) + depth(guest.x, guest.z) * .8 + y * .7, guest.z); guest.m.rotation.y = d2(guest.m.rotation.y, guest.a, dt * 9); guest.m.scale.set(1.15 - y * .1, 1 + y * .18, 1.15 - y * .1); }
  boat.position.y = -.1 + Math.sin(clock * 1.4) * .08; boat.rotation.z = Math.sin(clock * 1.1) * .05;
  for (const l of loot) { if (l.kind === 'chest' && l.open) { l.open = Math.min(3, l.open + dt); l.body.lid.rotation.x = -1.9 * smooth(l.open * 3); if (l.open > 2) l.m.scale.setScalar(Math.max(.001, 3 - l.open)); } else if (l.kind === 'heat') l.body.rotation.y = clock; if (l.pet) { l.m.position.set(l.x, ground(l.x, l.z) + (l.free && l.go ? Math.abs(Math.sin(clock * 9 + l.id)) * .22 : 0) + (l.free ? Math.min(.35, depth(l.x, l.z)) : 0), l.z); } }
  if (S.mill) builds.mill.spin.rotation[W.axis] -= dt * (S.isle ? .9 : 1.6); if (S.light && !W.mover) builds.light.beam.rotation.y = clock * .5 - builds.light.rotation.y;
  for (const k in builds) { const m = builds[k]; if (m.pop > 0) { m.pop = Math.max(0, m.pop - dt); m.scale.setScalar(1.15 * (1 + .25 * Math.sin(m.pop * 9) * m.pop)); } }
  floes.forEach(f => { f.position.y = -.25 - p * 1.4 + Math.sin(clock + f.phase) * .04; f.visible = p < .8; });
  foam.scale.setScalar(1 + Math.sin(clock * 1.1) * .006); foam.material.opacity = .25 + p * .35;
  scene.background = scene.fog.color; scene.fog.color.copy(SKY[0]).lerp(SKY[1], p); sea.material.color.copy(SEA[0]).lerp(SEA[1], p); sun.color.copy(WARM[0]).lerp(WARM[1], p); sun.intensity = mix(2.3, 2.7, p); hemi.intensity = mix(1.75, 1.7, p);
  dusk = mix(dusk, finale ? 0 : bedtime ? 1 : clamp(1 - remain() / 120) * .75, Math.min(1, dt * 2)); if (dusk > .01) { scene.fog.color.lerp(DUSK[0], dusk); sea.material.color.lerp(DUSK[1], dusk * .7); sun.color.lerp(DUSK[2], dusk); sun.intensity *= 1 - .35 * dusk; hemi.intensity *= 1 - .4 * dusk; }
  const goal = pointAt(); arrow.visible = !!goal && (!finale || finale > 6);
  if (goal) { arrow.position.set(hero.x, fox.position.y + 2.75 + Math.sin(clock * 5) * .1, hero.z); arrow.rotation.y = Math.atan2(goal[0] - hero.x, goal[1] - hero.z); }
  moveBits(dt);
  // Camera
  const asp = wide / H, far = (asp < .75 ? 23 : 17) + S.tool * 1.1; let tx = hero.x, tz = hero.z, dist = far, ang = 0, pitch = .83;
  if (show) { show.t -= dt; tx = show.x; tz = show.z; dist = far * .72; if (show.t <= 0) show = null; }
  if (finale && !show) { dist = far * (finale > 9 ? 1 : 1.35); ang = calm ? 0 : Math.sin(finale * .25) * .5; pitch = .17; if (finale > 9) { ang = 0; pitch = .83; } }
  aim.lerp(v1.set(tx, ground(tx, tz) + 1, tz - .6), eyeSet ? Math.min(1, dt * 5) : 1);
  v2.set(tx + Math.sin(ang) * Math.cos(pitch) * dist, ground(tx, tz) + 1 + Math.sin(pitch) * dist, tz + Math.cos(ang) * Math.cos(pitch) * dist);
  eye.lerp(v2, eyeSet ? Math.min(1, dt * 5) : 1); eyeSet = true; camera.position.copy(eye); camera.lookAt(aim);
  ending.visible = finale > 0 && finale < 10; if (ending.visible) { const t = smooth(finale / 4), bow = S.isle === 1; ending.position.set(hero.x - Math.sin(ang) * 46, bow ? mix(-19, -4, t) : mix(-16, 13, t), hero.z - Math.cos(ang) * 46); ending.rotation[S.isle ? 'y' : 'z'] = bow ? ang : S.isle === 2 ? ang : clock * .2; }
  sun.position.set(hero.x - 13, 24, hero.z + 10); sun.target.position.set(hero.x, 0, hero.z);
  if (camera.aspect !== asp || draw.w !== wide || draw.h !== H || draw.q !== quality) { draw.w = wide; draw.h = H; draw.q = quality; camera.aspect = asp; camera.updateProjectionMatrix(); renderer.setPixelRatio(Math.min(devicePixelRatio || 1, quality)); renderer.setSize(wide, H, false); }
  renderer.render(scene, camera);
}
// The arrow shows the way home with a full tank, and to the last snow at the end.
let snowGoal = null, snowAt = -9;
// The next island that is open and not finished yet, or -1.
const nextIsle = () => { for (let i = 0; i <= S.open; i++) if (i !== S.isle && !S.saves[i]?.won) return i; return -1; };
const d2 = (a, b, t) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * Math.min(1, t);
function pointAt() {
  if (guest) return [guest.x, guest.z];
  if (remain() <= 0) return [CAMP.x, CAMP.z];
  const next = nextIsle(); if (S.won && next >= 0) return Math.hypot(hero.x - BOATX, hero.z - boatZ) > 5 ? [BOATX, boatZ] : null;
  if (S.fill >= TANK[S.pack]) return [CAMP.x, CAMP.z];
  const here = Z[cellAt(hero.x, hero.z)], finish = !S.clean.includes(here) && zoneDone(here) > .5;
  if (left() > .2 && !finish || S.won) return null;
  if (clock - snowAt > 1.2) { snowAt = clock; let best = 1e9; snowGoal = null; for (let j = 0; j < V; j += 2) for (let i = 0; i < V; i += 2) if (D[at(i, j)] && (!finish || Z[at(i, j)] === here)) { const d = Math.hypot(wx(i) - hero.x, wx(j) - hero.z); if (d < best) { best = d; snowGoal = [wx(i), wx(j)]; } } }
  return snowGoal && Math.hypot(snowGoal[0] - hero.x, snowGoal[1] - hero.z) > 3 ? snowGoal : null;
}

// Labels, workshop and jobs
const COIN = '<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="17" r="13" fill="#c98500"/><circle cx="16" cy="15" r="13" fill="#ffc02e"/><circle cx="16" cy="15" r="7" fill="#fff3c4"/></svg>';
let toastT = 0;
function toast(s, ms = 3200) { $('toast').textContent = s; $('toast').classList.remove('off'); clearTimeout(toastT); toastT = setTimeout(() => $('toast').classList.add('off'), ms); }
const price = k => PRICE[k][S[k]], canBuy = k => price(k) !== undefined && S.coins >= price(k) && (!(k in SITES) || S.found.includes(k));
let shown = {};
function hud() {
  const set = (k, v, f) => { if (shown[k] !== v) { shown[k] = v; f(v); } };
  set('coins', S.coins, (v, p = $('coins')) => { p.textContent = v; const c = p.parentNode; if (!calm) { c.classList.remove('bump'); void c.offsetWidth; c.classList.add('bump'); } });
  const k = Z[cellAt(hero.x, hero.z)], clean = S.clean.includes(k), pc = clean ? 100 : Math.min(99, Math.floor(zoneDone(k) / .9 * 100));
  set('zone', k + (clean ? '+' : ''), () => { $('progName').textContent = T.zones[k]; $('prog').classList.toggle('done', clean); });
  set('pc', pc, v => { $('progNum').textContent = v + '%'; $('progBar').style.width = v + '%'; });
  set('dots', S.clean.join() + '/' + k, () => { $('dots').innerHTML = spots.map((_, i) => `<i class="${S.clean.includes(i) ? 'on' : ''}${i === k ? ' me' : ''}"></i>`).join(''); $('dots').setAttribute('aria-label', T.meadows(S.clean.length, ZONES)); });
  set('fill', Math.round(S.fill / TANK[S.pack] * 86), v => $('tankFill').setAttribute('y', 101 - v));
  set('new', Object.keys(PRICE).some(canBuy), v => $('shopBtn').classList.toggle('new', v));
  set('home', S.fill >= TANK[S.pack] && Math.hypot(hero.x - CAMP.x, hero.z - CAMP.z) > 6, v => { $('homeBtn').hidden = !v; });
  const q = S.quest; set('wish', q ? q.k + q.n + (q.over || '') + S.asked : '', () => { $('wish').hidden = !q; if (q) { $('wish').innerHTML = `<b>${T.wish[q.k]}</b><span>${q.over ? '✓' : `${q.n} / ${q.of}`}</span>`; $('wish').classList.toggle('done', !!q.over); } });
}
function labels() {
  T = { ...TEXT[S.lang], ...TEXT[S.lang].on[S.isle] }; $('tankFill').setAttribute('fill', W.fill); document.documentElement.lang = S.lang; document.title = T.title; shown = { coins: S.coins }; $('coins').textContent = S.coins;
  $('shopBtn').textContent = T.shop; $('homeBtn').lastChild.textContent = T.toCamp; for (const [id, t] of [['mapBtn', T.map], ['bookBtn', T.album], ['menuBtn', T.menu], ['view', T.title]]) $(id).setAttribute('aria-label', t); hud();
}
function sheet(html, wide, fixed) {
  input.x = input.z = 0; $('stick').hidden = true; stick = null; for (const k in keys) keys[k] = false;
  $('sheet').className = wide ? 'wide' : ''; $('sheet').innerHTML = (fixed ? '' : `<button class="x" data-act="close" aria-label="${T.close}">×</button>`) + html;
  $('veil').hidden = false; $('sheet').scrollTop = 0; $('sheet').focus({ preventScroll: true });
}
function close() { gateThen = null; hush(); if (bedtime && remain() <= 0) return evening(); bedtime = false; $('veil').hidden = true; $('sheet').innerHTML = ''; job = null; hud(); $('view').focus({ preventScroll: true }); }

// Little portraits for the workshop, drawn by the same renderer.
const studio = new THREE.Scene(), lens = new THREE.PerspectiveCamera(30, 1.5, .1, 60), shots = {};
{ const a = new THREE.DirectionalLight('#fff4e0', 2.8); a.position.set(-3, 6, 6); studio.add(new THREE.HemisphereLight('#ffffff', '#a8c4b4', 1.7), a); }
const GHOST = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .78, transparent: true, opacity: .38, depthWrite: false });
const SHADE = new THREE.MeshBasicMaterial({ color: '#6f8f86' });
function portrait(kind, lv, of, dark) {
  const at0 = of ?? S.isle, id = kind + lv + at0 + (dark ? 'd' : ''), M = ISLES[at0].make; if (shots[id]) return shots[id];
  const g = new THREE.Group(), turn = new THREE.Group(); g.add(turn);
  if (kind === 'tool') W.tools[lv]().forEach(m => turn.add(m)); else if (kind === 'pack') { W.packs[lv]().forEach(m => turn.add(m)); turn.rotation.y = 3.6; }
  else if (kind === 'boots') [-.24, .24].forEach(x => turn.add(solid([part(box(), [C.red, C.blue, C.gold][lv - 1], [x, .16, .1], [.34, .3, .56]), part(rod(), [C.red, C.blue, C.gold][lv - 1], [x, .38, -.04], [.15, .4, .15]), part(rod(), C.white, [x, .56, -.04], [.18, .1, .18])])));
  else if (kind === 'look') { const f = makeFox(); LOOK_ART[lv]().forEach(m => f.extra.add(m)); turn.add(f); } else if (kind === 'isle') { const o = ISLES[lv].make, m = o.guest(), p = o.stand(1, 1), h = o.pile(4); m.position.set(2.2, 0, .6); m.scale.setScalar(1.2); h.scale.setScalar(.55); h.position.set(-.4, 0, 1.1); turn.add(p, m, h); }
  else if (kind === 'pet') turn.add(ANIMALS[lv]()); else if (kind === 'guest') turn.add(M.guest());
  else { const m = M[kind](); if (m.beam) m.beam.visible = false; turn.add(m); }
  if (kind !== 'pack' && kind !== 'isle') turn.rotation.y = -.45;
  studio.add(g); g.updateMatrixWorld(true);
  const b = new THREE.Box3().setFromObject(g), c = b.getCenter(new Vector3()), r = b.getSize(new Vector3()).length() / 2;
  lens.position.set(c.x, c.y + r * .7, c.z + r * 3.7); lens.lookAt(c); studio.background = new Color('#cfe9d8');
  const w = 240, h = 160, pr = renderer.getPixelRatio(), old = [renderer.domElement.width / pr, renderer.domElement.height / pr];
  renderer.setPixelRatio(1); renderer.setSize(w, h, false); studio.overrideMaterial = dark ? SHADE : null; renderer.render(studio, lens);
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; cv.getContext('2d').drawImage(renderer.domElement, 0, 0); shots[id] = cv.toDataURL();
  renderer.setPixelRatio(pr); renderer.setSize(...old, false); studio.remove(g); return shots[id];
}
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const stars = n => `<span role="img" aria-label="${n} / 8">${Array.from({ length: 8 }, (_, i) => `<svg viewBox="0 0 24 24"><path d="M12 1.500l3.200 6.800 7.300.9-5.400 5.100 1.400 7.400L12 18.100l-6.500 3.600 1.400-7.400L1.500 9.200l7.300-.9z" fill="${i < n ? '#ffc02e' : '#e6d6b4'}"/></svg>`).join('')}</span>`;
function shop() {
  const card = k => {
    const b = k in SITES, p = price(k), lv = b ? 0 : S[k] + (p === undefined ? 0 : 1), name = b ? T.tabs[k] : T[k][lv], hidden = b && !S.found.includes(k);
    return `<div class="card"><img alt="" src="${portrait(k, b ? 0 : lv, S.isle, hidden)}"><b>${name}</b><span>${hidden ? T.hidden : T.why[k]}</span>${p === undefined ? `<em>${T.max}</em>` : `<button data-act="buy" data-k="${k}"${canBuy(k) ? '' : ' disabled'} aria-label="${b ? T.build : T.buy}: ${name}, ${p}">${COIN}${p}</button>`}</div>`;
  };
  sheet(`<h2>${T.shop}</h2><div class="pill" style="width:max-content;background:var(--sand);box-shadow:none">${COIN}${S.coins}</div><h3>${T.hero}</h3><div class="cards">${['tool', 'pack', 'boots', 'look'].map(card).join('')}</div><h3>${T.island}</h3><div class="cards">${Object.keys(SITES).map(card).join('')}</div><h3>${T.stars}</h3><p>${S.reward ? `${T.reward}: ${esc(S.reward)}. ` : ''}${T.starsNote}</p>${S.goals.map(k => `<div class="star"><b>${T.skills[k]}</b>${stars(S.sk[k]?.planks || 0)}</div>`).join('')}`, true);
}
function buy(k) {
  if (!canBuy(k)) return; if (k in SITES) meet(k + S.isle);
  S.coins -= price(k); S[k]++; beep(392, 523, 659, 784); close();
  if (k in SITES) { const [x, z] = SITES[k]; dressBuild(k); builds[k].pop = 1.4; show = { x, z, t: 2.2 }; burst(x, z, [C.sun, C.red, C.white, C.blue], 34, 2.5); }
  else { dressFox(); fox.spin = .7; burst(hero.x, hero.z, [C.sun, C.white, C.red], 24, 1.4); if (k === 'pack') wasFull = false; }
  hud(); save();
}

let job = null;
const bin = (x, y, s, kind = 0) => `<g transform="translate(${x} ${y}) scale(${s / 20})"${kind === 2 ? ' opacity=".4"' : ''}>${S.isle === 2 ? '<circle cy="-3" r="8" fill="#ffd98a"/>' : '<circle cx="-4" cy="-3" r="5" fill="#e8641b"/><circle cx="4" cy="-3" r="5" fill="#ffc93c"/><circle cy="-5.500" r="5" fill="#d63a1e"/>'}<path d="M-9-2H9l-2.200 12H-6.800z" fill="${kind === 1 ? '#58a04a' : S.isle === 2 ? '#ee4b3a' : '#b97a45'}"/><path d="M-10-3.500h20v4h-20z" fill="${kind === 1 ? '#3f7d36' : S.isle === 2 ? '#c2331f' : '#8a5426'}"/>${kind === 2 ? '<path d="M-9-9L9 9M9-9L-9 9" stroke="#14324a" stroke-width="3.5"/>' : ''}</g>`;
const glass = (x, y, s, kind = 0) => `<g transform="translate(${x} ${y}) scale(${s / 20})"${kind === 2 ? ' opacity=".4"' : ''}><path d="M-6-9H6v3q2 1 2 4v8q0 4-4 4h-8q-4 0-4-4v-8q0-3 2-4z" fill="#fff"/><path d="M-7-1H7v7q0 3-3 3h-8q-3 0-3-3z" fill="${kind === 1 ? '#ffb02e' : W.fill}"/><path d="M-6-10H6v3H-6z" fill="#f4503f"/>${kind === 2 ? '<path d="M-9-9L9 9M9-9L-9 9" stroke="#14324a" stroke-width="3.5"/>' : ''}</g>`;
const jar = (...a) => (S.isle === 1 || S.isle === 2 ? bin : glass)(...a);
const word = (x, y, s, size = 30) => `<text x="${x}" y="${y}" text-anchor="middle" font-size="${size}" font-weight="700" fill="#14324a">${s}</text>`;
const cask = (x, n, w = 92) => S.isle === 1 || S.isle === 2 ? `<g transform="translate(${x} 85)"><path d="M${-w / 2}-30h${w}l-7 56H${7 - w / 2}z" fill="#b97a45"/><path d="M${-w / 2 - 4}-36h${w + 8}v11H${-w / 2 - 4}z" fill="#ffc02e"/><circle cx="${-w / 4}" cy="32" r="13" fill="#6d4326"/><circle cx="${w / 4}" cy="32" r="13" fill="#6d4326"/><circle r="23" fill="#fffaf0"/><text y="10" text-anchor="middle" font-size="27" font-weight="700" fill="#14324a">${n}</text></g>` : `<g transform="translate(${x} 85)"><path d="M${-w / 2 + 6}-46h${w - 12}q14 46 0 92h${12 - w}q-14-46 0-92z" fill="#b97a45"/><path d="M${-w / 2}-26h${w}v9h${-w}zM${-w / 2} 17h${w}v9h${-w}z" fill="#7f8c99"/><circle r="25" fill="#fffaf0"/><text y="10" text-anchor="middle" font-size="27" font-weight="700" fill="#14324a">${n}</text></g>`;
function picture(t, help) {
  let d = '';
  if (t.op === 'mul') {
    const rh = Math.min(46, 156 / t.a), s = Math.min(34, rh - 2, 290 / t.b - 4), gap = Math.min(s + 13, 290 / t.b), x0 = 240 - t.b * gap / 2 - (help ? 24 : 0);
    for (let r = 0; r < t.a; r++) { const y = 85 - t.a * rh / 2 + rh * (r + .5); for (let c = 0; c < t.b; c++) d += jar(x0 + gap * (c + .5), y, s); if (help) d += word(x0 + t.b * gap + 32, y + 8, r === t.a - 1 ? '?' : (r + 1) * t.b, Math.min(26, rh)); }
  } else if (help || t.lv === 1) {
    const total = t.op === 'sub' ? t.a : t.a + t.b, wide = total > 10, x0 = wide ? 90 : 165;
    for (let i = 0; i < (wide ? 20 : 10); i++) {
      const x = x0 + i % 5 * 30 + Math.floor(i / 10) * 165 - (wide ? 7 : 0), y = 74 + Math.floor(i % 10 / 5) * 40;
      d += `<rect x="${x - 14}" y="${y - 19}" width="28" height="38" rx="6" fill="#fff" stroke="#b5d8e6" stroke-width="2"/>`;
      if (i < total) d += t.op === 'need' && i >= t.a ? word(x, y + 8, '?', 23) : jar(x, y, 25, t.op === 'sub' ? (i >= t.a - t.b ? 2 : 0) : i >= t.a ? 1 : 0);
    }
    d += word(240, 38, t.op === 'need' ? signs(t) : `${signs(t)} = ?`, 24);
  } else if (t.op === 'need') d = cask(110, t.a) + word(184, 95, '+') + cask(248, '?', 80) + word(314, 95, '=') + cask(384, t.a + t.b);
  else d = cask(155, t.a) + word(240, 95, t.op === 'sub' ? '−' : '+') + cask(325, t.b);
  return `<svg class="pic" viewBox="0 0 480 170" aria-hidden="true">${d}</svg>`;
}
// Learned skills come back only now and then.
function pickGoal() { const open = S.goals.filter(k => !S.sk[k]?.done), done = S.goals.filter(k => S.sk[k]?.done); return !open.length ? S.goals[S.jobs % S.goals.length] : done.length && S.jobs % 4 === 3 ? done[S.jobs % done.length] : open[S.jobs % open.length]; }
// Reading aloud needs a voice for the chosen language: a wrong one would garble the words. An app wrapper may bring its own
// voice as window.meltSpeak(text, tag), with window.meltHush() to stop it.
const voice = window.speechSynthesis;
const voices = () => { try { return voice ? voice.getVoices() : []; } catch { return []; } };
function speaker() { const tag = LANGS[S.lang][1], own = voices().filter(v => v.lang.slice(0, 2).toLowerCase() === S.lang); return own.find(v => v.lang.replace('_', '-') === tag) || own[0]; }
const canRead = () => !!window.meltSpeak || !!voice && (!voices().length || !!speaker());
function hush() { try { window.meltHush?.(); voice?.cancel(); } catch { /* no voice */ } }
function read(text) { hush(); try { if (window.meltSpeak) return void window.meltSpeak(text, LANGS[S.lang][1]); const u = new SpeechSynthesisUtterance(text), v = speaker(); u.lang = LANGS[S.lang][1]; if (v) u.voice = v; u.rate = .9; voice.speak(u); } catch { /* no voice */ } }
function openJob() {
  const t = nextTask(S, pickGoal());
  job = { t, v: '', bad: 0, at: Date.now() };
  sheet(`<h2>${T.barrel}</h2><div id="pic">${picture(t)}</div><div class="ask">${canRead() ? `<button class="round say" data-act="read" aria-label="${T.read}"><svg viewBox="0 0 32 32" aria-hidden="true"><path d="M4 12h6l8-7v22l-8-7H4z" fill="#14324a"/><path d="M22 11q4 5 0 10M25.500 7q7 9 0 18" fill="none" stroke="#14324a" stroke-width="3" stroke-linecap="round"/></svg></button>` : ''}<p class="q">${T.story[t.op](t.a, t.b)}</p><output id="ans"></output></div><p id="msg" aria-live="polite"></p>
    <div class="keys">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map(n => `<button data-act="key" data-i="${n}">${n}</button>`).join('')}<button class="del" data-act="del">${T.del}</button><button class="ok" id="ok" data-act="check" disabled>${T.ok}</button></div>`);
}
function key(n) { if (!job || job.done) return; job.v = n === '' ? job.v.slice(0, -1) : job.v.length < 3 ? String(+(job.v + n)) : job.v; $('ans').textContent = job.v; $('ok').disabled = !job.v; }
function check() {
  if (!job || job.done || !job.v) return;
  const t = job.t;
  if (+job.v !== t.ans) { job.bad++; job.v = ''; $('ans').textContent = ''; $('ok').disabled = true; beep(294, 262); $('pic').innerHTML = picture(t, true); $('msg').textContent = job.bad > 1 ? T.wrong2 : T.wrong1; return; }
  job.done = true; hush(); const n = worth(), first = !job.bad, had = S.sk[t.k]?.planks || 0, learned = record(S, t, first, Math.min(300000, Date.now() - job.at)), now = S.sk[t.k].planks;
  S.jobs++; S.work++; S.day.jobs++; S.coins += n + (learned ? MASTER : 0); S.day.coins += n; S.fill = 0; wasFull = false; beep(523, 659, 784);
  close(); did('job'); fox.spin = .5; const p = { x: CAMP.x + 2.8, z: CAMP.z - 1 }; fly(p, Math.min(16, 7 + S.pack * 2)); buzz(20);
  if (learned) { burst(hero.x, hero.z, [C.sun, C.red, C.white, C.blue], 60, 2); beep(523, 659, 784, 1047, 1319); sheet(`<h2>${T.mastered}</h2><div class="star"><b>${T.skills[t.k]}</b>${stars(8)}</div><p class="q">${T.gift(MASTER)}</p>${S.reward ? `<p class="gift">${T.reward}: <b>${esc(S.reward)}</b></p>` : '<p></p>'}<button class="big" data-act="close">${T.go}</button>`); return; }
  toast(now > had ? `${T.earned(n)}. ${T.star(now)}` : T.earned(n));
  // The workshop opens by itself only once, to show that it exists.
  if (!S.shopped && Object.keys(PRICE).some(canBuy)) { S.shopped = 1; shop(); }
}
// Three stars for an island: clear it, find everything, fix every building.
function isleStars(i) { const s = i === S.isle ? S : S.saves[i], L = ISLES[i].loot; return !s ? [0, 0, 0] : [s.won, L.every((l, n) => l[0] === 'heat' || l[0] === 'pile' || s.got.includes(n)), s.house && s.mill && s.light].map(v => v ? 1 : 0); }
const starRow = i => `<div class="three" role="img" aria-label="${isleStars(i).reduce((a, b) => a + b)} / 3">${isleStars(i).map(v => `<svg viewBox="0 0 24 24"><path d="M12 1.500l3.200 6.800 7.300.9-5.400 5.100 1.400 7.400L12 18.100l-6.500 3.600 1.400-7.400L1.500 9.200l7.300-.9z" fill="${v ? '#ffc02e' : '#e6d6b4'}"/></svg>`).join('')}</div>`;
function winSheet() {
  const next = nextIsle(), st = isleStars(S.isle);
  sheet(`<h2>${T.win}</h2>${starRow(S.isle)}<p class="q">${T.winText(Math.max(1, Math.round(S.time / 60)), S.work, S.got.filter(i => LOOT[i][0] === 'chest').length, LOOT.filter(l => l[0] === 'chest').length)}</p><p>${st[1] ? '' : T.starFind} ${st[2] ? '' : T.starFix}</p>${next >= 0 ? `<button class="big" data-act="sail" data-i="${next}">${T.sail(T.names[next])}</button>` : `<p class="q">${T.allDone}</p>`}<button class="soft" data-act="close">${T.stay}</button>`);
}

// The map: what is clear, where Pip is, and question marks where something is still hidden.
function map() {
  const m = 280, k = m / 92, X = v => (v * k + m / 2).toFixed(1), mark = (x, z, s) => `<g transform="translate(${X(x)} ${X(z)})">${s}</g>`;
  sheet(`<h2>${T.names[S.isle]}</h2><div class="mapbox"><div class="map"><canvas id="mapCv" width="${m}" height="${m}"></canvas><svg viewBox="0 0 ${m} ${m}" role="img" aria-label="${T.meadows(S.clean.length, ZONES)}">
    ${loot.filter(l => !l.free && (l.pet || l.kind === 'chest')).map(l => mark(l.x, l.z, `<circle r="8" fill="${l.pet ? '#f4503f' : '#ffc02e'}"/><text y="5" text-anchor="middle" font-size="14" font-weight="700" fill="${l.pet ? '#fff' : '#14324a'}">?</text>`)).join('')}
    ${flags.map((f, i) => S.clean.includes(i) ? mark(f.position.x, f.position.z, '<path d="M0 6V-9" stroke="#fff" stroke-width="3"/><path d="M0-10l11 4.500-11 4.500z" fill="#f4503f"/>') : '').join('')}
    ${mark(CAMP.x, CAMP.z, '<path d="M-9 7L0-9 9 7z" fill="#14324a"/>')}${S.found.map(b => mark(SITES[b][0], SITES[b][1], `<path d="M-8 7V-2L0-9l8 7v9z" fill="${S[b] ? '#2f7a3a' : '#7f8c99'}" stroke="#fff" stroke-width="1.500"/>`)).join('')}
    ${mark(hero.x, hero.z, '<circle r="9" fill="#fff"/><path d="M-6-6l3 2h6l3-2v6q-2 5-6 6-4-1-6-6z" fill="#ef7d2c"/>')}</svg></div>
    <div class="legend"><p><b>${T.meadows(S.clean.length, ZONES)}</b></p>${starRow(S.isle)}<ul class="ticks"><li class="${isleStars(S.isle)[0] ? 'on' : ''}">${T.starClear}</li><li class="${isleStars(S.isle)[1] ? 'on' : ''}">${T.starFind}</li><li class="${isleStars(S.isle)[2] ? 'on' : ''}">${T.starFix}</li></ul></div></div>
    ${S.won ? `<button class="soft" data-act="again">${T.again}</button>` : ''}<h3>${T.isles}</h3><div class="cards isles">${ISLES.map((_, i) => `<div class="card${i > S.open && !S.saves[i] && i !== S.isle ? ' shut' : ''}"><img alt="" src="${portrait('isle', i, i)}"><b>${T.level(i + 1)}</b><span>${T.names[i]}</span>${starRow(i)}${i === S.isle ? `<em>${T.here}</em>` : i > S.open ? `<em class="lock">${T.locked}</em>` : `<button data-act="sail" data-i="${i}">${T.go2}</button>`}</div>`).join('')}</div>`, true);
  const c = $('mapCv').getContext('2d'), top = new Color(), low = new Color(), im = c.createImageData(m, m);
  for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) { const wxx = (x - m / 2) / k, wzz = (y - m / 2) / k, e = Math.hypot(wxx, wzz) / shore(wxx, wzz), a = cellAt(wxx, wzz), o = (y * m + x) * 4; if (e > 1) continue; const d = D[a], edge = Z[a] !== Z[Math.min(D.length - 1, a + 1)] || Z[a] !== Z[Math.min(D.length - 1, a + V)]; if (d) top.set(W.litter ? '#e07a2a' : W.high); else top.set(e > .84 ? W.seaside : pondAt(wxx, wzz) < 1 ? '#35b3d6' : W.grass[0]); if (edge && e < .84) top.multiplyScalar(.82); low.copy(top).convertLinearToSRGB(); im.data[o] = low.r * 255; im.data[o + 1] = low.g * 255; im.data[o + 2] = low.b * 255; im.data[o + 3] = 255; }
  c.putImageData(im, 0, 0);
}
// Everybody and everything Pip has met. The unknown ones are only shadows.
function album() {
  const total = ISLES.length * 9;
  sheet(`<h2>${T.album}</h2><p>${T.albumNote(S.met.length, total)}</p>${ISLES.map((w, i) => i > S.open && i !== S.isle ? '' : `<h3>${T.names[i]}</h3><div class="stickers">${[...w.loot.filter(l => l[0] in ANIMALS).map(l => [l[0], 'pet', l[0]]), ['g' + i, 'guest', 0], ...['house', 'mill', 'light'].map(b => [b + i, b, 0])].map(([id, kind, lv]) => { const on = S.met.includes(id), n = kind === 'pet' ? T.pets[lv] : kind === 'guest' ? T.guests[i] : TEXT[S.lang].on[i].tabs?.[kind] || TEXT[S.lang].tabs[kind]; return `<div class="${on ? 'on' : ''}"><img alt="" src="${portrait(kind, lv, i, !on)}"><b>${on ? n : '?'}</b></div>`; }).join('')}</div>`).join('')}`, true);
}
const tongues = () => `<div class="picks langs">${Object.keys(LANGS).map(k => `<button data-act="speak" data-k="${k}" lang="${k}" aria-pressed="${S.lang === k}"><b>${LANGS[k][0]}</b></button>`).join('')}</div>`;
function askTongue() { S.spoke = 1; save(); page = 'ask'; sheet(`<h2>${T.langs} / <span lang="${native}">${TEXT[native].langs}</span></h2>${tongues()}`); }
let page = '';
function menu() { page = 'menu'; sheet(`<h2>${T.menu}</h2><button class="soft" data-act="mute" aria-pressed="${S.sound}">${S.sound ? T.soundOn : T.soundOff}</button><button class="soft" data-act="grown">${T.grown}</button><h3>${T.langs}</h3>${tongues()}`); }
const ofIsle = s => Object.fromEntries(Object.keys(freshIsle()).map(k => [k, s[k]]));
function sail(i) {
  if (i === S.isle) return;
  $('veil').hidden = true; $('sheet').innerHTML = ''; $('fade').classList.add('on'); beep(392, 494, 587);
  setTimeout(() => {
    const saves = S.saves.slice(), { pc, ...next } = S.saves[i] || {}; saves[i] = null; saves[S.isle] = { ...ofIsle(state()), pc: Math.round(100 - left() * 100) };
    begin({ ...S, ...freshIsle(), ...next, saves, isle: i }); save(); $('fade').classList.remove('on');
  }, calm ? 0 : 420);
}

// The day: minutes count only while the game is open and seen.
function newDay() { const d = dayKey(); if (S.day.d === d) return false; S.day = { d, s: 0, extra: 0, jobs: 0, coins: 0 }; if (!S.days.includes(d)) S.days.push(d); warned = false; return true; }
const remain = () => S.limit ? (S.limit + S.day.extra) * 60 - S.day.s : Infinity;
function evening() {
  bedtime = true; save(); const own = S.own.map((g, i) => [g, i]).filter(([g]) => g.last !== dayKey());
  sheet(`<h2>${T.evening}</h2><p class="q">${T.eveningText}</p><p>${T.today(S.day.jobs, S.day.coins)}</p><div class="gift"><b>${T.mission}</b><br>${T.missions[S.days.length % T.missions.length]}</div>${own.length ? `<h3>${T.ownKid}</h3><ul>${own.map(([g]) => `<li>${esc(g.t)}</li>`).join('')}</ul>` : ''}<button class="soft" data-act="grown">${T.grown}</button>`, false, true);
}
function tick(dt) {
  if (newDay() && bedtime) { bedtime = false; $('veil').hidden = true; $('sheet').innerHTML = ''; toast(T.morning, 6000); save(); }
  if (!bedtime && !document.hidden) S.day.s += Math.min(dt, .5);
}

// Grown-ups: a two-digit multiplication keeps children of this age out.
let gateThen = null, gateSum = 0;
function gate(then) {
  const a = rnd(13, 19), b = rnd(6, 9); sheet(`<h2>${T.gate}</h2><p>${T.gateText}</p><form id="gate" class="row"><label for="gateIn" class="q">${a} × ${b} =</label><input id="gateIn" type="text" inputmode="numeric" autocomplete="off" maxlength="4"><button class="soft">${T.ok}</button></form>`);
  gateThen = then; gateSum = a * b; $('gateIn').focus();
}
const pct = n => Math.round(n * 100) + '%';
function hardOnes() { const seen = {}; S.log.filter(l => !l.ok).forEach(l => { seen[l.q] = (seen[l.q] || 0) + 1; }); return S.miss.map(m => signs(m)).concat(Object.keys(seen).sort((a, b) => seen[b] - seen[a])).filter((q, i, l) => l.indexOf(q) === i).slice(0, 5); }
function reportText() {
  return [T.title, `${T.days}: ${S.days.length}. ${T.solved}: ${S.jobs}`, ...SKILLS.filter(k => S.sk[k]?.solved).map(k => { const s = S.sk[k]; return `${T.skills[k]}: ${T.solved.toLowerCase()} ${s.solved}, ${T.first.toLowerCase()} ${pct(s.first / s.solved)}, ${s.done ? T.learned : `${s.planks}/8`}`; }), hardOnes().length ? `${T.hard}: ${hardOnes().join(';  ')}` : ''].filter(Boolean).join('\n');
}
function parents(keep) {
  page = 'parents';
  const top = keep ? $('sheet').scrollTop : 0, rows = SKILLS.filter(k => S.sk[k]?.solved), spent = Math.round(S.day.s / 60), all = S.goals.every(k => S.sk[k]?.done);
  sheet(`<h2>${T.grown}</h2>
  <h3>${T.goals}</h3><p>${T.goalsNote}</p>${all ? `<p class="gift">${T.goalsDone}</p>` : ''}<div class="picks">${SKILLS.map(k => `<button data-act="goal" data-k="${k}" aria-pressed="${S.goals.includes(k)}"><b>${T.skills[k]}</b><span>${T.ages[k]}${S.sk[k]?.done ? `. ${T.learned}` : ''}</span></button>`).join('')}</div>
  <h3>${T.reward}</h3><label for="rewardIn">${T.rewardNote}</label><input id="rewardIn" type="text" maxlength="60" autocomplete="off" placeholder="${T.rewardPh}" value="${esc(S.reward)}">
  <h3>${T.own}</h3><p>${T.ownNote(OWN)}</p>${S.own.map((g, i) => `<div class="row own"><span>${esc(g.t)}</span>${g.last === dayKey() ? `<em>${T.confirmed}</em>` : `<button class="soft" data-act="ownYes" data-i="${i}">${T.yes}</button>`}<button class="soft" data-act="ownDel" data-i="${i}">${T.remove}</button></div>`).join('')}<form id="ownForm" class="row"><input id="ownIn" type="text" maxlength="60" autocomplete="off" placeholder="${T.ownPh}" aria-label="${T.ownPh}"><button class="soft">${T.add}</button></form>
  <h3>${T.limit}</h3><p>${T.limitNote}</p><div class="picks five">${[15, 20, 30, 45, 0].map(n => `<button data-act="limit" data-i="${n}" aria-pressed="${S.limit === n}"><b>${n ? T.mins(n) : T.nolimit}</b></button>`).join('')}</div><div class="row"><span class="grow">${T.spent(spent)}${S.day.extra ? ` ${T.extra(S.day.extra)}` : ''}</span>${S.limit ? `<button class="soft" data-act="more">${T.more}</button>` : ''}</div>
  <h3>${T.report}</h3>${rows.length ? `<div class="scroll"><table><thead><tr><th>${T.skill}</th><th>${T.solved}</th><th>${T.first}</th><th>${T.stars}</th></tr></thead><tbody>${rows.map(k => { const s = S.sk[k]; return `<tr><td>${T.skills[k]}</td><td>${s.solved}</td><td>${pct(s.first / s.solved)}</td><td>${s.done ? T.learned : `${s.planks} / 8`}</td></tr>`; }).join('')}</tbody></table></div><p>${T.starsNote}</p>${hardOnes().length ? `<p><b>${T.dinner}:</b> ${hardOnes().map(esc).join(';  ')}</p>` : ''}<p>${T.days}: ${S.days.length}</p><button class="soft" data-act="copy">${T.copy}</button><pre id="copyOut" hidden></pre>` : `<p>${T.noTasks}</p>`}
  <h3>${T.langs}</h3>${tongues()}
  <h3>${T.tools}</h3>${S.open > ISLES.length - 2 ? '' : `<button class="soft" data-act="peek">${T.peek}</button>`}<button class="soft" data-act="reset">${T.reset}</button><p class="small">${T.store}</p>`, true);
  $('sheet').scrollTop = top;
}
let sure = false;
const twice = (b, text) => { if (sure) { sure = false; return true; } sure = true; b.textContent = text; return false; };
const ACT = {
  close, check, del: () => key(''), key: d => { key(d.i); beep(660); }, buy: d => buy(d.k), read: () => read(document.querySelector('.ask .q').textContent), sail: d => sail(+d.i), grown: () => gate(() => parents()), mute: () => { S.sound = !S.sound; wakeSound(); save(); menu(); },
  again: (d, b) => { if (!twice(b, T.sure)) return; close(); begin({ ...S, ...freshIsle() }); save(); },
  goal: d => { const on = S.goals.includes(d.k); if (on ? S.goals.length > 1 : S.goals.length < 3) S.goals = on ? S.goals.filter(k => k !== d.k) : [...S.goals, d.k]; else return toast(on ? T.oneGoal : T.threeGoals); save(); parents(true); },
  limit: d => { S.limit = +d.i; warned = false; save(); parents(true); }, more: () => { S.day.extra += 10 + Math.max(0, Math.ceil(-remain() / 60)); warned = false; save(); parents(true); },
  ownYes: d => { const g = S.own[+d.i]; g.last = dayKey(); S.coins += OWN; save(); parents(true); }, ownDel: d => { S.own.splice(+d.i, 1); save(); parents(true); },
  speak: d => { S.lang = d.k; S.spoke = 1; $('toast').className = 'off'; labels(); save(); if (page === 'ask') { close(); hello(); } else if (page === 'menu') menu(); else parents(true); }, peek: () => { S.open = ISLES.length - 1; save(); map(); },
  copy: async (d, b) => { const t = reportText(); try { await navigator.clipboard.writeText(t); b.textContent = T.copied; } catch { b.textContent = T.copyFail; const o = $('copyOut'); o.textContent = t; o.hidden = false; } },
  reset: (d, b) => { if (!twice(b, T.resetSure)) return; const keep = { lang: S.lang, spoke: 1, sound: S.sound }; bedtime = false; begin({ ...fresh(), ...keep }); save(); close(); }
};

// Saving: the snow is packed to one byte a cell. Older saves used 80 steps a metre.
const GRAIN = 50;
const bytes = new Uint8Array(V * V);
function pack() { for (let i = 0; i < D.length; i++) bytes[i] = D[i] ? clamp(Math.round(D[i] * GRAIN), 1, 255) : 0; let s = ''; for (let i = 0; i < bytes.length; i += 8192) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 8192)); return btoa(s); }
const state = () => ({ ...S, grain: GRAIN, snow: S.won ? '' : pack(), x: hero.x, z: hero.z });
function save() { try { localStorage.setItem(KEY, JSON.stringify(state())); } catch { /* play without saving */ } }
const hello = () => S.won ? toast(T.win) : toast(matchMedia('(pointer:fine)').matches ? T.startKeys : T.start, 7000);
function begin(s) {
  S = s; newDay(); if (built !== S.isle) buildWorld(S.isle); layFreshSnow(); volume0 = sumZones(zoneFull);
  if (S.won) D.fill(0); else if (S.snow) { const b = atob(S.snow); for (let i = 0; i < D.length; i++) D[i] = b.charCodeAt(i) / S.grain; }
  volume = Math.min(volume0, sumZones(zoneLeft)); sweeps = []; homeward = false; flow = 0;
  // Older saves know nothing about meadows: the ones that are already clear get their flag quietly.
  spots.forEach((_, k) => { if (S.won || zoneLeft[k] < zoneFull[k] * .01) { if (!S.clean.includes(k)) S.clean.push(k); } }); S.clean = S.clean.filter(k => S.won || zoneLeft[k] < zoneFull[k] * .1); flags.forEach((f, k) => { f.visible = S.clean.includes(k); });
  if (S.won) S.open = Math.min(ISLES.length - 1, Math.max(S.open, S.isle + 1)); S.got.forEach(i => { if (LOOT[i]?.[0] in ANIMALS) meet(LOOT[i][0]); }); for (const k in SITES) if (S[k]) meet(k + S.isle); hero.x = s.x ?? CAMP.x; hero.z = s.z ?? CAMP.z + 2.4; hero.a = 0; finale = 0; show = null; eyeSet = false; campLatch = boatLatch = true; bedtime = warned = false; jump = 0; if (guest) { world.remove(guest.m); guest = null; } guestIn = 55; wasFull = S.fill >= TANK[S.pack];
  shape(snow, snowTop, paintSnow); layLoot(); Object.keys(SITES).forEach(dressBuild); dressFox();
  pines.forEach(t => { if (t.cap) { t.cap.visible = true; t.cap.scale.setScalar(1); } }); plants.forEach(t => { if (t.tree) { t.grow = 0; t.scale.setScalar(.001); } }); beds.forEach(m => m.spots.forEach(f => { f.g = 0; })); plantBeds(0, true);
  dropLitter(); if (!S.quest || S.quest.over || S.quest.isle !== S.isle) nextWish(); labels(); hello();
  if (remain() <= 0) evening();
}

let pace = .016, last = 0, saved = 0, quality = 2, frames = 0, spent = 0;
function frame(now) {
  const raw = (now - last) / 1000; last = now; tick(raw);
  // Uneven frame times are evened out a little, so that running looks steady.
  pace = mix(pace, clamp(raw, .004, .05), raw > .1 ? 1 : .25); const dt = pace;
  if ($('veil').hidden) { step(dt); hud(); if (clock - saved > 12) { saved = clock; (window.requestIdleCallback || setTimeout)(save); } } else clock += dt;
  if (hiss) hiss.gain.setTargetAtTime(S.sound && $('veil').hidden ? meltGlow * .05 : 0, ac.currentTime, .08);
  draw(dt);
  // Slower phones get a lighter picture.
  if (raw < .5) { frames++; spent += raw; if (frames === 90) { const f = spent / frames; if (f > .03 && quality > 1) quality = Math.max(1, quality - .5); else if (f > .03 && snow.tiles[0].castShadow) snow.tiles.forEach(t => { t.castShadow = false; }); else if (f > .036 && sun.castShadow) { sun.castShadow = false; } frames = spent = 0; } }
  requestAnimationFrame(frame);
}
let stick = null;
function boot(savedState) {
  let s = savedState?.v === 1 ? savedState : null;
  if (!s) try { s = JSON.parse(localStorage.getItem(KEY)); } catch { /* start fresh */ }
  T = TEXT.en;
  if (!renderer) { S = fresh(); labels(); sheet(`<p class="q">${T.noGl}</p>`, false, true); return; }
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1;
  // Saves from the one-island version become the snowy island.
  if (s?.v === 1) { if (s.work === undefined) { s.work = s.jobs; s.open = s.won; } s.saves ||= []; }
  // Before the language could be chosen, the device chose it: such a save starts in English and asks.
  if (s?.v === 1 && !s.spoke) s.lang = 'en';
  begin({ ...fresh(), ...(s?.v === 1 ? s : {}) }); if (!S.spoke && native !== 'en' && $('veil').hidden) askTongue();
  window.claude?.hot?.snapshot?.(state);
  const view = $('view');
  view.addEventListener('pointerdown', e => { wakeSound(); view.setPointerCapture(e.pointerId); stick = { id: e.pointerId, x: e.clientX, y: e.clientY }; $('stick').hidden = false; $('stick').style.left = e.clientX + 'px'; $('stick').style.top = e.clientY + 'px'; $('stick').firstChild.style.transform = ''; });
  view.addEventListener('pointermove', e => { if (!stick || e.pointerId !== stick.id) return; const dx = e.clientX - stick.x, dy = e.clientY - stick.y, d = Math.hypot(dx, dy), k = Math.min(1, d / 42); input.x = d > 6 ? dx / d * k : 0; input.z = d > 6 ? dy / d * k : 0; $('stick').firstChild.style.transform = `translate(${input.x * 42}px,${input.z * 42}px)`; });
  const drop = e => { if (stick && e.pointerId === stick.id) { stick = null; input.x = input.z = 0; $('stick').hidden = true; } };
  view.addEventListener('pointerup', drop); view.addEventListener('pointercancel', drop); view.addEventListener('contextmenu', e => e.preventDefault());
  addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
  document.addEventListener('keyup', e => { keys[e.code] = false; });
  document.addEventListener('keydown', e => {
    if (/^(INPUT|SELECT)$/.test(e.target.tagName) && e.key !== 'Escape' && e.key !== 'Tab') return;
    if ($('veil').hidden) { if (/^(Arrow|Key[WASD])/.test(e.code) && !e.metaKey && !e.ctrlKey) { keys[e.code] = true; wakeSound(); e.preventDefault(); } return; }
    if (e.key === 'Escape' && document.querySelector('.x')) return close();
    if (job && !job.done) { if (/^\d$/.test(e.key)) key(e.key); else if (e.key === 'Backspace') key(''); else if (e.key === 'Enter' && e.target === $('sheet')) check(); }
    if (e.key === 'Tab') { const f = [...$('sheet').querySelectorAll('button:not(:disabled),input')], a = f[0], z = f[f.length - 1]; if (e.shiftKey && (document.activeElement === a || document.activeElement === $('sheet'))) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } }
  });
  $('veil').addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (b && !b.disabled) { wakeSound(); ACT[b.dataset.act](b.dataset, b); } });
  $('shopBtn').onclick = () => { wakeSound(); shop(); };
  $('veil').addEventListener('submit', e => { e.preventDefault(); if (e.target.id === 'gate') { if (+$('gateIn').value === gateSum) { const f = gateThen; gateThen = null; f(); } else gate(gateThen); } else { const v = $('ownIn').value.trim(); if (v && S.own.length < 8) { S.own.push({ t: v, last: '' }); save(); parents(true); } } });
  $('veil').addEventListener('input', e => { if (e.target.id === 'rewardIn') { S.reward = e.target.value.trim(); save(); } });
  for (const [id, f] of [['mapBtn', map], ['bookBtn', album], ['menuBtn', menu]]) $(id).onclick = () => { wakeSound(); f(); };
  $('homeBtn').onclick = () => { homeward = true; };
  document.addEventListener('visibilitychange', () => { if (document.hidden) { save(); hush(); } });
  requestAnimationFrame(t => { last = t; frame(t); });
}
const hot = window.claude?.hot;
if (hot?.ready) hot.ready(boot); else boot(hot?.data);
/*test*/
}
