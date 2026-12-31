// Everything that stands on the islands, put together from the figures of art.js, and a few simple shapes made on the spot.
const C = { fox: '#ef7d2c', cream: '#fff3e0', ink: '#22303f', red: '#ee4b3a', sun: '#ffc531', blue: '#3a7be0', leaf: '#4fae4a', gold: '#ffbe2e', white: '#ffffff', pink: '#ff8f9c' };
const LEAF = ['#e8641b', '#f7a11f', '#d63a1e', '#ffc93c', '#b8481a', '#f08326'], STAR = ['#ffe27a', '#ff9fd0', '#8ff0e0', '#b79cff'];
const { Vector3, Color, Matrix4, Euler, Quaternion } = THREE;
const PAINT = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .78 }), GLOW = new THREE.MeshBasicMaterial({ vertexColors: true }), SKYPAINT = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false });
const GREY = surfaced(new THREE.MeshStandardMaterial({ vertexColors: true, color: '#8ba0b2' }));
const GREYLIT = STILLS({ color: '#8ba0b2' });
const GHOST = surfaced(new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, opacity: .38, depthWrite: false }));

// One painted solid. s, r: size and rotation as [x,y,z].
function part(geo, color, p = [0, 0, 0], s = 1, r = [0, 0, 0]) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone(); g.deleteAttribute('uv');
  g.applyMatrix4(new Matrix4().compose(new Vector3(...p), new Quaternion().setFromEuler(new Euler(...r)), Array.isArray(s) ? new Vector3(...s) : new Vector3(s, s, s)));
  const c = new Color(color), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.toArray(a, i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g;
}
function solid(parts, mat = PAINT) { const m = new THREE.Mesh(THREE.mergeGeometries(parts), mat); m.castShadow = m.receiveShadow = true; return m; }
const ball = new THREE.SphereGeometry(1, 24, 16), bead = new THREE.SphereGeometry(1, 10, 8), cone = (n = 18) => new THREE.ConeGeometry(1, 1, n), rod = (top = 1, n = 18) => new THREE.CylinderGeometry(top, 1, 1, n);
const rnd01 = seed => { let a = seed; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
const at3 = (m, x, y, z) => { m.position.set(x, y, z); return m; };
const group = (...list) => { const g = new THREE.Group(); g.add(...list); return g; };

// Fire and lamps shine by themselves.
const flame = (s, x, y, z) => { const m = model('flame'); m.scale.setScalar(s); m.position.set(x, y, z); m.castShadow = false; m.flick = s; return m; };
// What Pip holds: island, level. Whirls spin, flames flicker.
function makeTool(isle, lv) {
  const list = [model(`tool.${isle}.${lv}`)];
  if (!isle && lv < 2) list.push(lv ? flame(.17, 0, .44, 0) : flame(.075, 0, .25, 0));
  if (isle && lv === 4) list[0].twirl = true;
  return list;
}
const makePack = (isle, lv) => [model(lv ? `pack.${isle}.${lv}` : 'pack.0')];
// A building and its moving parts: where they are fixed comes from the figures.
const JOINT = { 'mill.spin': [0, 2.85, 1.02], 'dish.spin': [0, 2, 0] };
function build(name, extra) {
  const g = group(model(name));
  for (const k of ['spin', 'fly', 'top']) if (MODEL_HEAD[`${name}.${k}`]) { const p = at3(group(model(`${name}.${k}`)), ...(JOINT[`${name}.${k}`] || [0, 0, 0])); g[k] = p; (k === 'top' ? g.fly : g).add(p); }
  extra?.(g); return g;
}
const beam = g => {
  const b = at3(new THREE.Group(), 0, 4.22, 0), m = new THREE.Mesh(new THREE.ConeGeometry(1.7, 9, 24, 1, true), new THREE.MeshBasicMaterial({ color: '#fff0a0', transparent: true, opacity: .26, depthWrite: false, side: THREE.DoubleSide }));
  m.rotation.x = -1.72; m.position.set(0, -.65, 4.5); b.add(m); g.add(b); g.beam = b;
};
const camp = i => { const g = group(model('camp.' + i)); g.fire = flame(.34, 0, .16, 0); g.add(g.fire); return g; };
const glassy = (geo, color, opacity) => new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, transparent: true, opacity, roughness: .06, depthWrite: false }));
const makeIce = () => at3(glassy(new THREE.RoundedBoxGeometry(1.3, 1.7, 1.3, 3, .18), '#a9e2f5', .5), 0, .75, 0);
const makeBubble = () => at3(glassy(new THREE.SphereGeometry(1, 28, 20), '#b7a4ff', .45), 0, .85, 0);
const makeChest = () => { const g = group(model('chest')), l = at3(group(model('chest.lid')), 0, .6, -.35); g.add(l); g.lid = l; return g; };
const makeGift = () => { const g = group(model('gift')), l = at3(group(model('gift.lid')), 0, .72, 0); g.add(l); g.lid = l; return g; };
const makeFlag = () => { const g = group(model('flag')), f = at3(group(model('flag.cloth')), 0, 1.55, 0); g.add(f); g.cloth = f; return g; };
const makeSwing = () => { const g = group(model('decor.swing')), s = at3(group(model('decor.swing.swing')), 0, 1.9, 0); g.add(s); g.sway = s; return g; };
const makeGlobe = () => group(model('decor.globe'), at3(glassy(new THREE.SphereGeometry(.68, 28, 20), '#dff4ff', .3), 0, .86, 0));
const makeDecor = k => k === 'swing' ? makeSwing() : k === 'globe' ? makeGlobe() : group(model('decor.' + k));

// The wardrobe. slot: where it is worn, so that a hat goes with a scarf and a cape.
const WEAR = { scarf: ['neck', 20], bow: ['neck', 25], party: ['head', 40], glasses: ['face', 50], hat: ['head', 60], pumpkin: ['head', 80], cape: ['back', 110], wizard: ['head', 140], crown: ['head', 170], wings: ['back', 200], hero: ['back', 230], helmet: ['head', 260] };
const DECOR = { lamp: 20, flowers: 25, bench: 35, picnic: 45, swing: 60, well: 70, slide: 85, trampoline: 100, globe: 115, train: 140, statue: 165, treehouse: 200 };
const FINDS = ['mitten', 'star', 'shell', 'key', 'bell', 'horn', 'duck', 'acorn', 'fish', 'cup', 'kite', 'diamond'];
function dress(fox, wear, boots) {
  fox.extra.clear(); fox.top.clear();
  for (const slot in wear) if (wear[slot]) { const k = wear[slot], onHead = ['head', 'face'].includes(slot) && k !== 'helmet'; (onHead ? fox.top : fox.extra).add(model('wear.' + k)); if (k === 'helmet') fox.extra.add(at3(glassy(new THREE.SphereGeometry(.74, 32, 22), '#cfeeff', .26), 0, 1.33, .02)); }
  fox.shoes?.forEach(b => b.parent.remove(b)); fox.shoes = boots ? (fox.feet || fox.legs).map(l => { const b = model('boot.' + (boots - 1)); l.add(b); return b; }) : [];
}

// The last picture of every island, far behind Pip.
const skyward = m => { m.material = SKYPAINT; m.castShadow = m.receiveShadow = false; return m; };
const makeSunrise = () => skyward(solid([part(ball, '#ffd34a', [0, 0, 0], 5), ...Array.from({ length: 12 }, (_, i) => part(cone(6), '#ffb52e', [Math.sin(i * .5236) * 6.4, Math.cos(i * .5236) * 6.4, 0], [.9, 2, .9], [0, 0, -i * .5236]))]));
const makeEarth = () => { const q = rnd01(9); return skyward(solid([part(new THREE.SphereGeometry(1, 48, 32), '#3a9be8', [0, 0, 0], 8), ...Array.from({ length: 16 }, (_, i) => { const a = q() * 6.28, b = q() * 2 - 1, r = Math.sqrt(1 - b * b), s = 1.6 + q() * 1.8; return part(ball, i % 4 ? '#5cbf4a' : '#ffffff', [Math.cos(a) * r * 7.4, b * 7.4, Math.sin(a) * r * 7.4], [s, s * .7, s]); })])); };
const NOFOG = surfaced(new THREE.MeshStandardMaterial({ vertexColors: true, fog: false }));
// Kites over the autumn islands: each one sways on its own (see draw in game.js).
const makeKites = () => {
  const g = new THREE.Group(); g.kites = [['#f4503f', '#ffd34a', -11, 3, 0, 1.25], ['#3a9be0', '#ffffff', -4.5, 8, -3, 1.05], ['#ffc531', '#f4503f', 1, 1, 2, 1.5], ['#58b04a', '#ffe27a', 7, 8.5, -4, 1.1], ['#b06ae0', '#ffd0f0', 12, 3, 0, 1.3]].map(([a, b, x, y, z, k]) => {
    const wing = (c, sx, top, d) => { const s = new THREE.Shape(); s.moveTo(0, top ? 2.1 : -2.9); s.lineTo(sx * 1.75, 0); s.lineTo(0, 0); s.closePath(); return part(new THREE.ExtrudeGeometry(s, { depth: .12, bevelEnabled: false }), c, [0, 0, d]); };
    const m = new THREE.Group(), body = skyward(solid([wing(a, -1, 1, 0), wing(b, 1, 1, 0), wing(b, -1, 0, 0), wing(a, 1, 0, 0), part(new THREE.BoxGeometry(.14, 5, .16), '#8a5a32', [0, -.4, .02]), part(new THREE.BoxGeometry(3.5, .14, .16), '#8a5a32', [0, 0, .02])]));
    m.tail = Array.from({ length: 5 }, (_, i) => { const t = skyward(solid([part(new THREE.BoxGeometry(.75, .34, .1), i % 2 ? a : b, [-.32, 0, 0], 1, [0, 0, .35]), part(new THREE.BoxGeometry(.75, .34, .1), i % 2 ? a : b, [.32, 0, 0], 1, [0, 0, -.35])])); m.add(t); return t; });
    m.add(body); m.position.set(x, y, z); m.home = [x, y]; m.scale.setScalar(k); g.add(m); return m;
  }); return g;
};
function flyKites(g, t) { g.kites.forEach((m, n) => { const a = t * (1.1 + n * .13) + n * 2; m.position.x = m.home[0] + Math.sin(a * .8) * 1.1; m.position.y = m.home[1] + Math.sin(a) * .9; m.rotation.z = Math.sin(a * .8 + .6) * .32; m.tail.forEach((b, i) => { b.position.set(Math.sin(t * 3.4 - i * .9 + n) * (.18 + i * .17), -3.3 - i * .85, 0); b.rotation.z = Math.cos(t * 3.4 - i * .9 + n) * .35; }); }); }
const makeBalloons = () => { const g = new THREE.Group(); [[-6, 1.5, 0], [.5, 4, -4], [6, .5, 2]].forEach(p => { const b = build('balloon').fly; b.position.set(...p); g.add(b); }); g.scale.setScalar(2.1); g.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = false; o.material = NOFOG; } }); return g; };
