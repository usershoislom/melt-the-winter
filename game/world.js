// The game: the state, what stands on the island, Pip, melting, finds, one step and one picture.
// Balance. TOOL: radius and metres per second. TANK: how much fits; W.pay says what a full load pays.
const TOOL = [[1.3, 3.2], [1.65, 3.4], [2.05, 3.7], [2.55, 4.1], [3.2, 4.8]], TANK = [60, 105, 175, 265, 390], BOOTS = [6.3, 7.6, 9, 10.9];
// MAGNET: how far coins come from by themselves, and how far they come even from under the snow.
const MAGNET = [[1.35, 0], [4.5, 2.6], [7, 4], [10, 5.5]];
const OWN = 30, MASTER = 40, FEVER = 14, SETPRIZE = 60, FIRSTLOAD = 20, ZONEPRIZE = 10, CHESTPRIZE = 8, DAYPRIZE = 20;
// What belongs to one island; everything else in the state goes with Pip.
const freshIsle = () => ({ fill: 0, by: {}, house: 0, mill: 0, light: 0, found: [], got: [], coin: [], decor: {}, heat: 0, time: 0, work: 0, won: 0, half: 0, snow: '', x: null, z: null, clean: [], redo: 0, last: 0 });
const fresh = () => ({ v: 2, lay: 3, fold: false, isle: 0, open: 0, boat: 0, saves: [], sets: [], tool: 0, pack: 0, mates: {}, coins: 0, met: [], finds: {}, closet: [], wear: {}, hero: 'fox', boots: 0, magnet: 0, jobs: 0, puzzles: 0, caught: 0, tut: 0, zoom: 1, plan: [], focus: [], goal: 0, owed: [], own: [], reward: '', limit: 60, day: { d: '', s: 0, extra: 0, jobs: 0, coins: 0 }, days: [], n: 0, prev: null, miss: [], log: [], sk: {}, ...freshIsle() });
const cap = () => S.tut < 3 ? FIRSTLOAD : TANK[S.pack], full = () => S.fill >= cap();
const SKY = [0, 0].map(() => new Color()), SEA = [0, 0].map(() => new Color()), WARM = [0, 0].map(() => new Color());
const LEAVES = LEAF.map(c => new Color(c));

// Everything that stands on the island lives in one group, so that sailing away can throw it out.
let flags = [], posts = [], sweeps = [], ending = null, world = new THREE.Group(), floes = [], bumps = [], pines = [], plants = [], beds = [], builds = {}, decor = {}, loot = [], camp0, boat, R, boatZ = 0;
const BOATX = 6;
scene.add(world);
const mat4 = new Matrix4(), quat = new Quaternion(), turn = new Euler(), up = new Vector3(0, 1, 0), v1 = new Vector3(), v2 = new Vector3();
const place = (m, x, z, r = 0) => { m.position.set(x, ground(x, z), z); m.rotation.y = r; world.add(m); return m; };
const clearOf = (x, z, d) => bumps.every(b => Math.hypot(x - b.x, z - b.z) > b.r + d), inland = (x, z, k = .86) => Math.hypot(x, z) < shore(x, z) * k;
// Trees keep a white cap until the snow around them has gone; the rest of the plants come up on bare ground.
const free = (a, d) => { const x = PX[a], z = PZ[a]; return K[a] === GRASS_ && inland(x, z, .87) && Math.hypot(x - CAMP.x, z - CAMP.z) > 5.4 && pondAt(x, z) > 1.35 && Object.values(SITES).every(s => Math.hypot(x - s[0], z - s[1]) > 4) && LOOT.every(l => Math.hypot(x - l[1], z - l[2]) > d) && clearOf(x, z, d - .5) && !(Math.abs(x - BOATX * z / boatZ) < 2.2 && z > CAMP.z); };
function growTrees() {
  if (W.floe) for (let i = 0; i < 44; i++) { const a = R() * 6.28, r = W.wide + 9 + R() * 38, s = 1.2 + R() * 2.6, m = solid([part(new THREE.CylinderGeometry(1, .92, .5, 6), W.floe[i % 2], [0, 0, 0], [s, 1, s * (.7 + R() * .4)], [0, R() * 3, 0])]); m.position.set(Math.cos(a) * r, -.25, Math.sin(a) * r); m.phase = R() * 6; m.castShadow = false; floes.push(m); world.add(m); }
  const many = (W.r / 50) ** 2, spot = d => { for (let t = 0; t < 300; t++) { const a = Math.floor(R() * TILES); if (free(a, d)) return a; } return -1; };
  for (let n = Math.round(84 * many); n > 0; n--) { const a = spot(2.1); if (a < 0) break; const m = W.make.stand(pines.length); m.scale.setScalar(.8 + R() * .55); place(m, PX[a], PZ[a], R() * 6); pines.push(m); bumps.push({ x: PX[a], z: PZ[a], r: .45 }); }
  for (let n = Math.round(76 * many); n > 0; n--) { const a = spot(2.5); if (a < 0) break; const tree = n % 4 !== 0, m = tree ? W.make.tree(plants.length) : W.make.rock(); place(m, PX[a], PZ[a], R() * 6); m.tree = tree; m.grow = tree ? 0 : 1; m.size = .75 + R() * .5; m.scale.setScalar(tree ? .001 : m.size); plants.push(m); bumps.push({ x: PX[a], z: PZ[a], r: .5 }); }
}
// Flowers and grass: many small plants in a few big batches, one batch for every ninth of the island. They sway in the wind.
const SWAY = surfaced(new THREE.MeshStandardMaterial({ vertexColors: true }), s => { s.vertexShader = s.vertexShader.replace('vAt=position;', 'vAt=position;\n#ifdef USE_INSTANCING\nfloat wd=uTime*1.7+instanceMatrix[3].x*.6+instanceMatrix[3].z*.45;transformed.xz+=vec2(sin(wd),cos(wd*.8))*.11*position.y*position.y*3.;\n#endif'); });
function sowBeds() {
  beds = []; const third = W.r * .62, many = (W.r / 50) ** 2 * 1.35;
  for (const [name, tint, most] of W.beds) {
    const n = Math.round(most * many), cells = Array.from({ length: 9 }, () => []);
    for (let k = 0, t = 0; k < n && t < n * 30; t++) {
      const a = Math.floor(R() * TILES), x = PX[a] + (R() - .5) * .7, z = PZ[a] + (R() - .5) * .7; if (K[a] !== GRASS_ || cellAt(x, z) !== a || name !== 'grass' && noiseAt(x, z, most) < .42) continue; k++;
      cells[clamp(Math.floor((x + third * 1.5) / third), 0, 2) + 3 * clamp(Math.floor((z + third * 1.5) / third), 0, 2)].push({ x, z, y: G[a] - .02, s: (name === 'grass' ? .75 : .95) + R() * .7, a: R() * 6, g: 0, w: (W.wet ? 1.7 : .3) + R() * 1.6 });
    }
    for (const list of cells) if (list.length) { const m = new THREE.InstancedMesh(MODELS(name, tint || undefined), SWAY, list.length); m.receiveShadow = true; m.visible = false; m.spots = list; const c = list.reduce((p, s) => [p[0] + s.x / list.length, p[1] + s.z / list.length], [0, 0]); m.boundingSphere = new THREE.Sphere(new Vector3(c[0], 1, c[1]), Math.max(...list.map(s => Math.hypot(s.x - c[0], s.z - c[1]))) + 2); world.add(m); beds.push(m); }
  }
}
const noiseAt = (x, z, k) => .5 + .5 * Math.sin(x * .33 + k) * Math.cos(z * .29 + k * 1.7);   // flowers grow in patches
let bedTurn = 0;
function plantBeds(dt, all) {
  // One batch out of three in every frame; a batch that has fully grown costs nothing.
  bedTurn = (bedTurn + 1) % 3; beds.forEach((m, q) => {
    if (!all && (m.done || q % 3 !== bedTurn)) return; let hit = false, rest = 0;
    m.spots.forEach((s, i) => { if (s.g < 1 && (all || bareFor(s.x, s.z) > s.w)) { s.g = Math.min(1, s.g + dt * 4.5); hit = true; } else if (!all) { if (s.g < 1) rest++; return; } if (s.g < 1) rest++; const k = s.g * s.s * (1 + .45 * Math.sin(s.g * Math.PI)); mat4.compose(v1.set(s.x, s.y, s.z), quat.setFromAxisAngle(up, s.a), v2.setScalar(k || .0001)); m.setMatrixAt(i, mat4); });
    m.done = !rest && !all; if (hit || all) { m.instanceMatrix.needsUpdate = true; m.visible = m.spots.some(s => s.g > 0); }
  });
}
// A post marks every part of the island: its sign, its colour, and a ring that fills while the part is cleared.
const EMBLEM = {};
function makePost(k) {
  const g = group(model('sign')), cv = document.createElement('canvas'); cv.width = cv.height = 192; const map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
  const face = at3(new THREE.Mesh(new THREE.CircleGeometry(.52, 40), new THREE.MeshLambertMaterial({ map, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .32 })), 0, 1.62, .125); g.add(face); g.cv = cv; g.map = map; g.k = k; g.pc = -1; return g;
}
function paintPost(g, pc) {
  if (g.pc === pc) return; g.pc = pc; const x = g.cv.getContext('2d'), [name, color] = SIGNS[g.k], done = pc >= 100;
  x.clearRect(0, 0, 192, 192); x.fillStyle = '#fffaf0'; x.beginPath(); x.arc(96, 96, 96, 0, 7); x.fill(); x.lineWidth = 17; x.strokeStyle = '#d9cba8'; x.beginPath(); x.arc(96, 96, 82, 0, 7); x.stroke();
  x.strokeStyle = done ? '#3f9a48' : color; x.beginPath(); x.arc(96, 96, 82, -1.571, -1.571 + pc / 100 * 6.283); x.stroke();
  const im = EMBLEM[name] ||= Object.assign(new Image(), { src: 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="192" height="192" viewBox="0 0 32 32">${ICON[name]}</svg>`) });
  const stamp = () => { x.drawImage(im, 40, 40, 112, 112); g.map.needsUpdate = true; }; if (im.complete && im.naturalWidth) stamp(); else im.addEventListener('load', stamp, { once: true }); g.map.needsUpdate = true;
}
const percent = k => S.clean.includes(k) ? 100 : Math.min(99, Math.floor(zoneDone(k) * 100));
let built = -1;
function makeLock() { const g = solid([part(new THREE.RoundedBoxGeometry(1, 1, 1, 2, .2), C.sun, [0, 0, 0], [.34, .28, .14]), part(new THREE.TorusGeometry(.1, .032, 10, 20, Math.PI), '#8fa3b3', [0, .13, 0]), part(ball, C.ink, [0, .01, .07], [.04, .04, .02]), part(new THREE.BoxGeometry(.03, .1, .03), C.ink, [0, -.05, .065])]); return at3(g, 0, .42, .42); }
function buildWorld(i) {
  if (built >= 0) { scene.remove(world); world.traverse(o => { if (o.geometry && !o.geometry.keep && o.geometry !== bead) o.geometry.dispose(); if (o.isInstancedMesh) o.dispose(); o.map?.dispose?.(); }); world = new THREE.Group(); scene.add(world); }
  built = i; W = ISLES[i]; SITES = W.sites; LOOT = W.loot; PRICE = W.price; PAY = W.pay; R = rnd01(W.seed);
  for (const [l, k] of [[SKY, 'sky'], [SEA, 'sea'], [WARM, 'warm']]) W[k].forEach((c, n) => l[n].set(c));
  floes = []; bumps = []; pines = []; plants = []; loot = []; decor = {}; drops = []; gift = null; layLand(); paintCover(); layFoam();
  if (ending) scene.remove(ending); ending = W.end(); ending.visible = false; scene.add(ending); foam.visible = W.w < 3;
  camp0 = place(camp(W.w), CAMP.x, CAMP.z); camp0.add(model('camp.pot')); camp0.soup = new THREE.Mesh(new THREE.CircleGeometry(.36, 24).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ roughness: .1 })); camp0.soup.position.y = 1.2; camp0.soup.material.color.set(W.fill); camp0.add(camp0.soup);
  bumps.push({ x: CAMP.x - 2.9, z: CAMP.z - 1.2, r: 1.3 }, { x: CAMP.x + 2.8, z: CAMP.z - 1, r: 1.05 }, { x: CAMP.x, z: CAMP.z, r: .7 });
  builds = Object.fromEntries(Object.entries(SITES).map(([k, [x, z, r]]) => { const m = place(W.make[k](), x, z, r); m.scale.setScalar(1.2); m.traverse(o => { if (o.isMesh) o.own = o.material; }); bumps.push({ x, z, r: 1.7 }); return [k, m]; }));
  if (W.pond) { const [x, z, r] = W.pond; for (let a = 0; a < TILES; a++) if (K[a] === POND && R() < .3) { const p = solid([part(new THREE.CylinderGeometry(1, .92, 1, 20, 1, false, .4, 5.7), a % 2 ? '#4f9e46' : '#6cb858', [0, 0, 0], [.42, .05, .38])]); p.position.set(PX[a], G[a] + .03, PZ[a]); p.rotation.y = R() * 6; world.add(p); if (R() < .4) { const f = model('tulip', '#ff9fc0'); f.position.copy(p.position); f.position.y -= .2; world.add(f); } } bumps.push({ x, z, r: r * .95 }); }
  // Every post stands where a path comes nearest to the campfire.
  posts = spots.map((s, k) => { let best = 1e9, a = 0; if (!k) return place(makePost(k), CAMP.x + 1.9, CAMP.z - 3.3); for (let n = 0; n < TILES; n++) if (K[n] === GRASS_ && Z[n] === k && NEAR.subarray(n * 6, n * 6 + 6).some(b => K[b] === PATH_)) { const d = Math.hypot(PX[n] - CAMP.x, PZ[n] - CAMP.z) + Math.hypot(PX[n] - s[0], PZ[n] - s[1]) * .5; if (d < best && clearOf(PX[n], PZ[n], .8)) { best = d; a = n; } } return place(makePost(k), PX[a], PZ[a]); });
  posts.forEach(p => { p.scale.setScalar(1.15); bumps.push({ x: p.position.x, z: p.position.z, r: .3 }); });
  boatZ = CAMP.z; while (Math.hypot(BOATX, boatZ) < shore(BOATX, boatZ) * 1.045) boatZ += .1; growTrees(); sowBeds();
  boat = new THREE.Group(); boat.position.set(BOATX, -.1, boatZ + 1); boat.rotation.y = 1.2; world.add(boat);
  flags = posts.map(p => { const f = place(makeFlag(), p.position.x + .75, p.position.z - .1); f.visible = false; return f; });
  hideCoins(); guest = null; guestIn = 55; sweeps = []; steam = 0; LIGHT.lay(i);
}
function dressBoat() { boat.clear(); boat.add(model('boat'), ...PARTS.slice(0, S.boat).map(p => model('boat.' + p[0]))); }
function dressBuild(k) { const on = S[k] > 0, m = builds[k]; m.traverse(o => { if (o.isMesh) o.material = on ? o.own : o.own === MAT ? GREY : o.own === MATLIT ? GREYLIT : o.own; }); m.rotation.z = on ? 0 : .13; m.position.y = ground(...SITES[k]) - (on ? 0 : .25); if (m.beam) m.beam.visible = on; if (m.fly) { m.fly.position.set(0, 0, 0); if (m.top) { m.top.scale.set(1, on ? 1 : .22, 1); m.top.position.y = on ? 0 : -.1; } } }
function layLoot() {
  loot.forEach(l => world.remove(l.m)); loot = []; let chests = 0;
  LOOT.forEach(([kind, x, z], id) => {
    const taken = S.got.includes(id), pet = isPet(kind), lock = kind === 'chest' && ++chests % 3 === 0; if (taken && !pet) return;
    const m = new THREE.Group(), body = kind === 'chest' ? makeChest() : model(kind === 'heat' ? W.looks.gem : kind === 'pile' ? W.looks.heap : 'pet.' + kind);
    if (kind === 'chest') body.scale.setScalar(1.35); m.add(body); if (lock) body.add(makeLock()); place(m, x, z, kind === 'chest' ? .4 : 0);
    if (pet && !taken) { m.ice = W.make.cover(); m.add(m.ice); }
    loot.push({ id, kind, x, z, m, body, pet, lock, free: taken, tx: x, tz: z, wait: 0, quiet: 0 });
  });
}
// What the child has bought for the island. A thing stands where Pip was looking and can be moved later.
function layDecor() {
  play = null; for (const k in decor) world.remove(decor[k]); decor = {};
  for (const k in S.decor) { let [x, z, r, lit] = S.decor[k]; for (let t = 0; t < 60 && !(inland(x, z) && pondAt(x, z) > 1.3 && clearOf(x, z, .8)); t++) { x = x * .97 + (Math.random() - .5); z = z * .97 + (Math.random() - .5); } S.decor[k][0] = +x.toFixed(2); S.decor[k][1] = +z.toFixed(2); decor[k] = place(makeDecor(k), x, z, r); decor[k].scale.setScalar(1.1); if (k === 'lamp' && lit !== 0) lightLamp(decor[k], true); }
}
function setDecor(k) {
  let best = null; for (let t = 0; t < 40 && !best; t++) { const a = hero.a + (t % 2 ? 1 : -1) * Math.ceil(t / 2) * .35, d = 3.2 + Math.floor(t / 18) * 1.4, x = hero.x + Math.sin(a) * d, z = hero.z + Math.cos(a) * d; if (inland(x, z) && Math.hypot(x - CAMP.x, z - CAMP.z) > 4.6 && pondAt(x, z) > 1.3 && clearOf(x, z, 1.2) && loot.every(l => l.free || Math.hypot(x - l.x, z - l.z) > 2) && Object.entries(decor).every(([q, m]) => q === k || Math.hypot(x - m.position.x, z - m.position.z) > 2.6)) best = [x, z, (Math.random() - .5) * .7]; }   // its face to the child
  if (!best) best = [hero.x, hero.z + .1, 0]; S.decor[k] = best.map(v => +v.toFixed(2)); layDecor(); decor[k].pop = 1; close(); melt(best[0], best[1], 2.2, 60, .1); burst(best[0], best[1], [C.sun, C.pink, C.white, C.blue], 34, 1); SOUND.play('jump'); hud(); save();
}

const fox = makeFox(); scene.add(fox); fox.scale.setScalar(1.16);
const standOn = (x, z) => { const a = cellAt(x, z); return G[a] + Math.max(0, D[a] - .45) * .9; }, gait = GAIT(fox, standOn, (x, z, v) => footfall(x, z, v));
const hero = { x: CAMP.x, z: CAMP.z + 2.4, y: 1, a: 0, v: 0 };
function dressPip() { face3(); fox.become(S.hero); fox.hand.clear(); fox.pack.clear(); fox.hand.add(...makeTool(W.w, S.tool)); fox.pack.add(...makePack(W.w, S.pack)); dress(fox, S.wear, S.boots); fox.magnet?.removeFromParent(); fox.magnet = S.magnet ? at3(model('magnet.' + (S.magnet - 1)), -.03, -.37, .1) : null; if (S.magnet) fox.arms[0].add(fox.magnet); const back = ['cape', 'wings', 'hero'].includes(S.wear.back); fox.pack.position.z = back ? -.42 : -.34; }
const marsh = model('marsh'); marsh.visible = false;
const arrow = solid([part(cone(4), C.red, [0, 0, .55], [.42, .7, .16], [1.57, 0, 0]), part(new THREE.RoundedBoxGeometry(1, 1, 1, 2, .2), C.red, [0, 0, 0], [.34, .13, .6])]); arrow.castShadow = false; scene.add(arrow);
// A ring on the ground marks the place to go to.
const glow = (geo, color, opacity) => { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide })); m.visible = false; scene.add(m); return m; };
const goalRing = glow(new THREE.RingGeometry(1.7, 2.05, 56).rotateX(-Math.PI / 2), '#ff7a3a', .8);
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