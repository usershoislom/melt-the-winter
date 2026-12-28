// Everything that stands on the island and inside the house, and what flies through the air.
const mat4 = new Matrix4(), quat = new Quaternion(), v1 = new Vector3(), v2 = new Vector3(), up = new Vector3(0, 1, 0);
const setTo = (m, x, z, a = 0, s = 1) => { m.position.set(x, ground(x, z), z); m.rotation.y = a; m.scale.setScalar(s); return m; };

// Pip
const fox = makeFox(), hero = { x: START[0], z: START[1], a: Math.PI, v: 0, y: 1 }; isle.add(fox);
const TOOLS = { axe: model('home.axe'), broom: model('tool.1.1'), can: model('home.can') };
for (const k in TOOLS) { TOOLS[k].visible = false; fox.hand.add(TOOLS[k]); }
TOOLS.axe.scale.setScalar(1.25); TOOLS.axe.position.set(0, .16, .05); TOOLS.can.position.set(0, .1, .12);

// Sparks and puffs: one pool each. A spark can fly to a moving place.
const BITS = 260, bits = [], bitMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), new THREE.MeshStandardMaterial({ roughness: .6 }), BITS), PUFFS = 70, puffs = [], puffMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), new THREE.MeshStandardMaterial({ roughness: 1, transparent: true, opacity: .75, depthWrite: false }), PUFFS);
for (const m of [bitMesh, puffMesh]) { m.frustumCulled = false; m.setColorAt(0, new Color('#fff')); m.count = 0; isle.add(m); }
const paint = new Color();
function bit(color, size, p, v, to = null, life = .8) { if (bits.length >= BITS) bits.shift(); bits.push({ c: color, s: size, p: p.clone(), v, to, t: 0, life }); }
function puff(color, size, x, y, z, vx = 0, vy = 1, vz = 0, life = .9) { if (puffs.length >= PUFFS) puffs.shift(); puffs.push({ c: color, s: size, x, y, z, vx, vy, vz, t: 0, life }); }
const spray = (k = 1) => new Vector3((Math.random() - .5) * 6 * k, 4 + Math.random() * 4 * k, (Math.random() - .5) * 6 * k), toPack = () => new Vector3(hero.x, hero.y + 1, hero.z);
function burst(x, y, z, colors, n = 30, k = 1) { if (calm) n = Math.ceil(n / 3); for (let i = 0; i < n; i++) bit(colors[i % colors.length], .06 + Math.random() * .07, v1.set(x, y, z), spray(k), null, 1 + Math.random() * .6); }
function cloud(x, y, z, n, r, color = '#f3e4c8') { for (let i = 0; i < n; i++) { const a = i / n * 6.283; puff(color, .5 + Math.random() * .4, x + Math.sin(a) * r * .6, y + Math.random() * .5, z + Math.cos(a) * r * .6, Math.sin(a) * r * .8, .6 + Math.random(), Math.cos(a) * r * .8, 1.1); } }
function moveBits(dt) {
  for (let i = bits.length - 1; i >= 0; i--) { const b = bits[i]; b.t += dt; if (b.t > b.life) { bits.splice(i, 1); continue; } if (b.to && b.t > b.life * .4) { const k = (b.t / b.life - .4) / .6; b.p.lerp(b.to(), k * k * .5 + .04); } else { b.v.y -= 15 * dt; b.p.addScaledVector(b.v, dt); const f = inside ? 0 : ground(b.p.x, b.p.z); if (b.p.y < f + .04) { b.p.y = f + .04; b.v.y *= -.35; b.v.x *= .6; b.v.z *= .6; } } }
  bits.forEach((b, i) => { const s = b.s * Math.min(1, (b.life - b.t) * 5); bitMesh.setMatrixAt(i, mat4.makeScale(s, s, s).setPosition(b.p)); bitMesh.setColorAt(i, paint.set(b.c)); }); bitMesh.count = bits.length; bitMesh.instanceMatrix.needsUpdate = bitMesh.instanceColor.needsUpdate = true;
  for (let i = puffs.length - 1; i >= 0; i--) { const p = puffs[i]; p.t += dt; if (p.t > p.life) { puffs.splice(i, 1); continue; } const k = 1 - dt * 2.2; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.vx *= k; p.vy *= k; p.vz *= k; }
  puffs.forEach((p, i) => { const k = p.t / p.life, s = p.s * Math.sin(Math.min(1, k * 1.6 + .25) * Math.PI * .5) * (1 - Math.max(0, k - .55) / .45); puffMesh.setMatrixAt(i, mat4.makeScale(s, s, s).setPosition(p.x, p.y, p.z)); puffMesh.setColorAt(i, paint.set(p.c)); }); puffMesh.count = puffs.length; puffMesh.instanceMatrix.needsUpdate = puffMesh.instanceColor.needsUpdate = true;
}
// Whole things that fly in an arc, for example logs to Pip and carrots to a neighbour.
const flyers = [];
function fly(id, from, to, delay = 0, size = 1, end) { const m = model(id, TINTS[id]); m.visible = false; m.castShadow = false; (inside ? room : isle).add(m); flyers.push({ m, from: from.clone(), to, t: -delay, size, end }); }
function moveFlyers(dt) { for (let i = flyers.length - 1; i >= 0; i--) { const f = flyers[i]; f.t += dt; if (f.t < 0) continue; const k = Math.min(1, f.t / .6), to = f.to(); f.m.visible = true; f.m.position.lerpVectors(f.from, to, k); f.m.position.y += Math.sin(k * Math.PI) * 2.2; f.m.rotation.set(f.t * 5, f.t * 7, 0); f.m.scale.setScalar(f.size * (1 - k * k * .55)); if (k >= 1) { f.m.parent.remove(f.m); flyers.splice(i, 1); f.end?.(); } } }

// Trees. Every tree of the island can be chopped; a seedling grows in its place. The first six stand on the plot and do not come back.
const TREES = [[-3.7, -8.6], [.3, -9.2], [3.9, -8.2], [-2.6, -4.7], [1.4, -5.6], [4.2, -3.9],
  [-13, -3.5], [-10.6, -7.4], [-15.6, -7], [-12.8, -11], [-17.6, -1.6], [-14.6, 1.4], [-18, 3.6], [-8.6, -12], [-4.6, -14.6], [.6, -15], [5.6, -14], [9.4, -11.4], [13.2, -9.2], [10.4, -7], [16.4, -5.4], [13.4, -3.6], [18.4, -1.4], [-15.4, 6.6], [-13, 11], [8.4, 13], [12.6, 12.4], [18.6, 5.6]];
const PLOTTREES = 6, REGROW = 6 * 60e3, HITS = 3, PERTREE = 4, trees = TREES.map(([x, z], id) => {
  const q = rnd01(id * 7 + 3), kind = id < PLOTTREES ? ['tree', 'birch', 'tree'][id % 3] : ['pine', 'tree', 'birch', 'tree'][id % 4], tint = ['#5fb84a', '#4ea53f', '#79c455'][id % 3], g = new THREE.Group(), m = model(kind, kind === 'tree' ? tint : ''), size = (kind === 'pine' ? 1.35 : 1.25) * (.9 + q() * .25), stump = model('home.stump');
  stump.visible = false; stump.scale.setScalar(1.05); g.add(m, stump); setTo(g, x, z, q() * 6.28); isle.add(g); return { id, x, z, g, m, stump, size, kind, hits: 0, shake: 0, fall: 0, r: .55, leaf: kind === 'pine' ? '#3f8f4a' : tint, grown: 1, rich: m.geometry };
});
const treeUp = t => t.grown >= 1 && !t.fall;

// The rope around the plot
const fence = new THREE.Group(); isle.add(fence);
{ const { x, z, w, d } = PLOT, pts = [[-1, 1], [-.36, 1], [.36, 1], [1, 1], [1, .3], [1, -.35], [1, -1], [.33, -1], [-.33, -1], [-1, -1], [-1, -.35], [-1, .3]].map(([a, b]) => [x + a * w, z + b * d]), parts = [];
  pts.forEach(([a, b], i) => { fence.add(setTo(model('home.stake'), a, b)); if (i === 1) return; const [c, e] = pts[(i + 1) % pts.length], y0 = ground(a, b) + .82, y1 = ground(c, e) + .82, curve = new THREE.QuadraticBezierCurve3(new Vector3(a, y0, b), new Vector3((a + c) / 2, (y0 + y1) / 2 - .35, (b + e) / 2), new Vector3(c, y1, e)); parts.push(part(new THREE.TubeGeometry(curve, 10, .035, 5), '#efdcae')); });
  fence.add(solid(parts)); }
const plan = setTo(model('home.plan'), PLAN[0], PLAN[1], -.35, 1.15); isle.add(plan);

// The store: bundles and single logs, as many as there are.
const store = new THREE.Group(); isle.add(store); setTo(store, STORE[0], STORE[1], .35); let stored = -1;
function fillStore() { if (stored === S.logs) return; stored = S.logs; store.clear(); const b = Math.min(6, Math.floor(S.logs / 10)), r = S.logs % 10; for (let i = 0; i < b; i++) store.add(at3(model('home.bundle'), (i % 2) * 1.75 - .8, i > 3 ? 1.2 : 0, -(Math.floor(i / 2) % 2) * 1.7 - (i > 3 ? .85 : 0))); for (let i = 0; i < r; i++) { const m = at3(model('home.log'), 1 + (i % 2 ? .03 : -.03), .18 + (i > 3 ? i > 6 ? .62 : .31 : 0), 1.1 + (i < 4 ? i : i < 7 ? i - 3.5 : i - 6) * .36); store.add(m); } }

// The house, and how it is built. The walls grow from the ground: a clone of the figure is cut off at a height that rises; above it a blue drawing shows the rest.
const HOUSE = [null, { id: 'home.hut', size: 2, high: 6.1, ms: 60e3, coins: 20, logs: 20, r: 2.9 }, { id: 'house', size: 2.75, high: 9, ms: 8 * 3600e3, coins: 60, logs: 40, r: 3.6 }];
const cutTop = new THREE.Plane(new Vector3(0, -1, 0), 0), cutLow = new THREE.Plane(new Vector3(0, 1, 0), 0);
const CUTMAT = surfaced(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .78, side: THREE.DoubleSide, clippingPlanes: [cutTop], clipShadows: true })), BLUEMAT = new THREE.MeshBasicMaterial({ color: '#4aa3f0', transparent: true, opacity: .2, depthWrite: false, clippingPlanes: [cutLow] });
const base = ground(PLOT.x, PLOT.z), homes = [null]; for (const n of [1, 2]) { const m = setTo(model(HOUSE[n].id), PLOT.x, PLOT.z - .4, 0, HOUSE[n].size); m.visible = false; isle.add(m); homes[n] = m; }
const site = new THREE.Group(), bow = model('home.bow'); site.visible = false; isle.add(site); bow.visible = false; isle.add(bow);
const rising = new THREE.Mesh(homes[1].geometry, CUTMAT), drawing = new THREE.Mesh(homes[1].geometry, BLUEMAT); rising.castShadow = true; site.add(rising, drawing);
const scaffolds = [0, 1, 2, 3].map(() => { const m = model('home.scaffold'); site.add(m); return m; });
const builders = ['bear', 'raccoon'].map((k, i) => { const g = group(model('pet.' + k)), hat = model('home.hat'), h = group(model('home.hammer')); hat.scale.setScalar(.85); hat.position.set(0, k === 'bear' ? 1.24 : 1.02, .06); h.position.set(.42, .62, .3); g.add(hat, h); g.hammer = h; g.i = i; g.scale.setScalar(1.15); g.x = 0; g.z = 0; g.t = i * 1.3; isle.add(g); g.visible = false; return g; });

// The garden: a carrot bed takes twelve plants, pumpkins need more room.
const CROP = { carrot: { ms: 2 * 60e3, plant: 'home.greens', fruit: 'home.carrot', size: .95, sizes: [[3, 4], [2, 5], [3, 3], [2, 4], [3, 5]] }, gourd: { ms: 12 * 3600e3, plant: 'home.vine', fruit: 'gourd', size: 1, sizes: [[2, 3], [2, 2], [2, 4]] } };
const beds = BEDS.map(([x, z], i) => { const g = setTo(new THREE.Group(), x, z); g.add(model('home.bed')); const crops = new THREE.Group(); crops.position.y = .26; g.add(crops); isle.add(g); return { i, x, z, g, crops, wet: 0, key: '' }; });
const ripeness = b => b ? clamp((now() - b.at) / CROP[b.crop].ms) : 0;
function showBed(bed) {
  const s = S.beds[bed.i], k = ripeness(s), step = !s ? '' : k >= 1 ? 'ripe' : k < .3 ? 'seed' : 'grow', key = s ? s.crop + s.r + s.c + step : ''; if (bed.key !== key) { bed.key = key; bed.crops.clear();
    if (s) for (let r = 0; r < s.r; r++) for (let c = 0; c < s.c; c++) { const p = new THREE.Group(), C0 = CROP[s.crop]; p.add(step === 'seed' ? model('sprout') : model(C0.plant)); if (step === 'seed') p.children[0].scale.setScalar(1.8); if (step === 'ripe' && s.crop === 'gourd') p.add(at3(model('gourd'), 0, .05, .1)), p.children[1].scale.setScalar(1.7); p.position.set((c - (s.c - 1) / 2) * 2.7 / s.c, 0, (r - (s.r - 1) / 2) * 2 / s.r); p.rotation.y = r * 2 + c; bed.crops.add(p); } }
  if (s) bed.crops.children.forEach((p, i) => { p.scale.setScalar(CROP[s.crop].size * (step === 'seed' ? .6 + k * 2 : step === 'grow' ? .35 + .6 * k : 1 + Math.sin(clock * 3 + i) * .05)); });
}

// The stall and the two neighbours
isle.add(setTo(model('home.stall'), STALL[0], STALL[1], .12, 1.15)); { const m = model('home.carrot'); m.position.set(STALL[0] - .45, ground(...STALL) + 1.2, STALL[1]); m.rotation.z = 1.2; isle.add(m); }
const folk = [['bunny', -10.4, 9.2, .35], ['hedgehog', -5.2, 9, -.15]].map(([k, x, z, a], i) => { const m = setTo(model('pet.' + k), x, z, a, 1.25); isle.add(m); return { i, k, x, z, a, m, hop: 0 }; });

// The boat that goes to the snowy islands
const boat = group(model('boat')); boat.position.set(PIER[0] + 2.8, -.1, PIER[1] + 4); boat.rotation.y = 1.9; boat.scale.setScalar(1.3); isle.add(boat);

// Small things: flowers, grass, stones
{ const q = rnd01(21), free = ([x, z], m) => !inPlot(x, z, .8) && wayTo(x, z) > 1.5 && !BEDS.some(b => Math.abs(b[0] - x) < 2.6 && Math.abs(b[1] - z) < 2) && Math.hypot(x - STALL[0], z - STALL[1]) > 3.6 && Math.hypot(x - STORE[0], z - STORE[1]) > 3 && !TREES.some(t => Math.hypot(t[0] - x, t[1] - z) < m);
  const strew = (id, tint, n, s) => { const list = []; for (let t = 0; t < 900 && list.length < n; t++) { const p = grassy[Math.floor(q() * grassy.length)]; if (free(p, 1)) list.push(p); } const m = new THREE.InstancedMesh(MODELS(id, tint), MAT, list.length); list.forEach((p, i) => m.setMatrixAt(i, mat4.compose(v1.set(p[0] + q() * .3, p[2] - .02, p[1] + q() * .3), quat.setFromAxisAngle(up, q() * 6.28), v2.setScalar(s * (.8 + q() * .5))))); m.receiveShadow = true; m.frustumCulled = false; isle.add(m); };
  strew('grass', '#58a83e', 170, 1.1); strew('flower', '#ff7f92', 34, 1.2); strew('flower', '#ffd34a', 30, 1.2); strew('tulip', '#b48bff', 24, 1.2); strew('mushroom', '', 12, 1.1);
  for (const [x, z, s] of [[-19, -4.4, .9], [6.6, -11.6, .8], [19.6, 1.8, 1], [-10.4, 13.6, .8], [4.6, 15.8, .7]]) isle.add(setTo(model('rock'), x, z, x, s)); for (const [x, z] of [[-3, 17.6], [6.4, 17.4]]) isle.add(setTo(model('starfish'), x, z, x)); isle.add(setTo(model('decor.lamp'), 3.4, 2.2, -.5, 1.1), setTo(model('decor.bench'), -3.8, 3.4, .5, 1.1)); }

// What Pip cannot walk through
const bumps = [{ x: STALL[0], z: STALL[1], r: 1.5 }, { x: STORE[0], z: STORE[1] - .5, r: 1.7 }, { x: PLAN[0], z: PLAN[1], r: .7 }, { x: 3.4, z: 2.2, r: .3 }, { x: -3.8, z: 3.4, r: .7 }, ...folk.map(f => ({ x: f.x, z: f.z, r: .6 }))];

// Inside: two shells, the mat at the door, and the things that were bought.
const ROOMS = [null, [9, 7], [12.5, 8.5]], shells = [null, model('home.room.0'), model('home.room.1')], mat = model('home.mat'); shells.forEach(m => { if (m) { m.castShadow = false; room.add(m); } }); room.add(mat);
const THINGS = { bed: { cost: 0, r: .95 }, rug: { cost: 6, r: 0 }, chair: { cost: 5, r: .5 }, table: { cost: 9, r: .95 }, lamp: { cost: 7, r: .35 }, plant: { cost: 5, r: .4 }, toys: { cost: 8, r: .6 }, shelf: { cost: 10, r: .7 }, sofa: { cost: 14, r: .95, big: 1 }, stove: { cost: 18, r: .8, big: 1 } };
const inRoom = new Map(), finds = [];
const shine = new THREE.Mesh(new THREE.CircleGeometry(2.6, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffe7a0', transparent: true, opacity: .28, depthWrite: false, blending: THREE.AdditiveBlending })); shine.visible = false; room.add(shine);
const chosen = new THREE.Mesh(new THREE.RingGeometry(.92, 1.04, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .85, depthWrite: false })); chosen.visible = false; room.add(chosen);
function showThings() { for (const [k, g] of inRoom) if (!S.things[k] || S.things[k].off) { room.remove(g); inRoom.delete(k); } for (const k in S.things) { const t = S.things[k]; if (t.off || inRoom.has(k)) continue; const g = group(model('home.f.' + k)); g.k = k; g.scale.setScalar(1.12); g.pop = 1; room.add(g); inRoom.set(k, g); } }

// An arrow over Pip that shows the next step
const arrow = solid([part(cone(4), '#ffc02e', [0, 0, .42], [.3, .55, .16], [Math.PI / 2, 0, 0]), part(new THREE.BoxGeometry(1, 1, 1), '#ffc02e', [0, 0, -.02], [.2, .1, .5])]); arrow.castShadow = false; isle.add(arrow);
