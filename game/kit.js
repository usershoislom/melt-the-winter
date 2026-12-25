// 3D drawings: every prop is built from simple solids and merged into one mesh with painted corners.
const C = { fox: '#ef7d2c', foxDark: '#c95a17', cream: '#fff3e0', ink: '#22303f', wood: '#9a6238', woodDark: '#6d4326', stone: '#a9b4bf', stoneDark: '#7f8c99', red: '#ee4b3a', sun: '#ffc531', blue: '#3a7be0', leaf: '#4fae4a', leafDark: '#357f3d', pine: '#2f7a5a', gold: '#ffbe2e', ice: '#a9e2f5', white: '#ffffff', pink: '#ff8f9c', wall: '#fff0d2' };
const { Vector3, Color, Matrix4, Euler, Quaternion } = THREE;
const MAT = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .78, metalness: 0 });
const GLOW = new THREE.MeshBasicMaterial({ vertexColors: true });

// One painted solid. s, r: size and rotation as [x,y,z].
function part(geo, color, p = [0, 0, 0], s = 1, r = [0, 0, 0]) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  g.deleteAttribute('uv');
  g.applyMatrix4(new Matrix4().compose(new Vector3(...p), new Quaternion().setFromEuler(new Euler(...r)), Array.isArray(s) ? new Vector3(...s) : new Vector3(s, s, s)));
  const c = new Color(color), n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) c.toArray(a, i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return g;
}
function solid(parts, mat = MAT) { const m = new THREE.Mesh(THREE.mergeGeometries(parts), mat); m.castShadow = m.receiveShadow = true; return m; }
const ball = new THREE.SphereGeometry(1, 18, 12), dot = new THREE.IcosahedronGeometry(1, 0), bead = new THREE.SphereGeometry(1, 8, 6), lump = new THREE.IcosahedronGeometry(1, 1);
const cone = (n = 18) => new THREE.ConeGeometry(1, 1, n), rod = (top = 1, n = 18) => new THREE.CylinderGeometry(top, 1, 1, n);
const box = (r = .12) => new THREE.RoundedBoxGeometry(1, 1, 1, 2, r);
const rnd01 = seed => { let a = seed; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };

// The hero. Parts that move are separate: legs, tail, head, and what Pip carries.
function makeFox() {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body); g.body = body;
  body.add(solid([part(ball, C.fox, [0, .62, 0], [.36, .42, .33]), part(ball, C.cream, [0, .58, .13], [.25, .32, .24])]));
  const head = new THREE.Group(); head.position.y = 1.2; body.add(head); g.head = head;
  head.add(solid([
    part(ball, C.fox, [0, 0, 0], [.47, .4, .4]), part(ball, C.cream, [-.2, -.1, .19], [.24, .2, .22]), part(ball, C.cream, [.2, -.1, .19], [.24, .2, .22]),
    part(ball, C.cream, [0, -.12, .36], [.15, .11, .17]), part(ball, C.ink, [0, -.07, .53], [.065, .05, .05]),
    part(cone(), C.fox, [-.28, .42, 0], [.17, .36, .11], [0, 0, .25]), part(cone(), C.fox, [.28, .42, 0], [.17, .36, .11], [0, 0, -.25]),
    part(cone(), C.ink, [-.3, .52, 0], [.09, .18, .075], [0, 0, .25]), part(cone(), C.ink, [.3, .52, 0], [.09, .18, .075], [0, 0, -.25]),
    part(ball, C.ink, [-.17, .06, .355], [.062, .08, .045]), part(ball, C.ink, [.17, .06, .355], [.062, .08, .045]),
    part(ball, C.white, [-.15, .095, .39], .022), part(ball, C.white, [.19, .095, .39], .022)]));
  g.legs = [-.17, .17].map(x => { const l = new THREE.Group(); l.position.set(x, .3, 0); l.add(solid([part(ball, C.ink, [0, -.16, .03], [.12, .16, .15])])); body.add(l); return l; });
  const tail = new THREE.Group(); tail.position.set(0, .5, -.26); tail.add(solid([part(ball, C.fox, [0, .2, -.28], [.2, .2, .4], [.6, 0, 0]), part(ball, C.cream, [0, .43, -.52], [.15, .15, .2], [.6, 0, 0])])); body.add(tail); g.tail = tail;
  g.hand = new THREE.Group(); g.hand.position.set(.34, .66, .2); body.add(g.hand);
  g.pack = new THREE.Group(); g.pack.position.set(0, .72, -.34); body.add(g.pack);
  g.extra = new THREE.Group(); body.add(g.extra);
  return g;
}
// What melts the snow, from a candle to a small sun.
const TOOL_ART = [
  () => [solid([part(rod(), C.cream, [0, .1, 0], [.07, .3, .07]), part(rod(), C.gold, [0, -.06, 0], [.13, .05, .13])]), flame(.1, .36)],
  () => [solid([part(rod(), C.wood, [0, 0, 0], [.05, .75, .05]), part(rod(1.2), C.stoneDark, [0, .4, 0], [.12, .16, .12])]), flame(.19, .66)],
  () => [solid([part(rod(), C.red, [0, .1, .12], [.17, .5, .17], [1.57, 0, 0]), part(rod(1.25), C.sun, [0, .1, .42], [.19, .14, .19], [1.57, 0, 0]), part(box(), C.ink, [0, -.14, 0], [.12, .34, .14])]), glowBall(.13, [0, .1, .47])],
  () => [solid([part(rod(), C.blue, [0, .14, .1], [.24, .6, .24], [1.57, 0, 0]), part(rod(1.7), C.gold, [0, .14, .52], [.24, .3, .24], [1.57, 0, 0]), part(ball, C.red, [0, .42, 0], .15)]), glowBall(.3, [0, .14, .6])],
  () => [solid([part(rod(), C.gold, [0, 0, 0], [.06, 1.1, .06]), part(new THREE.TorusGeometry(1, .16, 8, 24), C.gold, [0, .95, 0], .42)]), glowBall(.33, [0, .95, 0])]
];
const flame = (s, y) => { const m = solid([part(ball, '#ff8a1f', [0, y, 0], [s, s * 1.7, s]), part(ball, '#ffe27a', [0, y - s * .4, s * .25], [s * .6, s, s * .8])], GLOW); m.castShadow = false; m.flick = true; m.position.y = 0; return m; };
const glowBall = (s, p) => { const m = solid([part(ball, '#ffd95e', p, s)], GLOW); m.castShadow = false; return m; };
const PACK_ART = [
  () => [], () => [solid([part(box(), C.blue, [0, 0, 0], [.5, .5, .26])])],
  () => [solid([part(rod(), C.leaf, [-.15, .05, 0], [.15, .66, .15]), part(rod(), C.leaf, [.15, .05, 0], [.15, .66, .15]), part(ball, C.sun, [-.15, .4, 0], .13), part(ball, C.sun, [.15, .4, 0], .13)])],
  () => [solid([part(rod(), C.red, [0, .16, -.1], [.34, .9, .34]), part(ball, C.white, [0, .62, -.1], [.34, .2, .34]), part(new THREE.TorusGeometry(1, .1, 8, 24), C.sun, [0, .16, -.1], .35, [1.57, 0, 0])])],
  () => [solid([part(rod(), C.gold, [-.26, .2, -.1], [.25, .95, .25]), part(rod(), C.gold, [.26, .2, -.1], [.25, .95, .25]), part(ball, C.red, [-.26, .72, -.1], [.25, .28, .25]), part(ball, C.red, [.26, .72, -.1], [.25, .28, .25]), part(ball, C.white, [0, .2, -.02], [.2, .3, .3])])]
];
const LOOK_ART = [
  () => [], () => [solid([part(new THREE.TorusGeometry(1, .28, 10, 24), C.red, [0, .9, .02], [.29, .29, .25], [1.57, 0, 0]), part(box(), C.red, [.16, .72, .3], [.12, .34, .07], [-.2, 0, .1])])],
  () => [solid([part(new THREE.TorusGeometry(1, .28, 10, 24), C.red, [0, .9, .02], [.29, .29, .25], [1.57, 0, 0]), part(box(), C.red, [.16, .72, .3], [.12, .34, .07], [-.2, 0, .1]), part(rod(), '#d99a3d', [0, 1.53, 0], [.6, .05, .6]), part(rod(.85), '#d99a3d', [0, 1.68, 0], [.34, .3, .34]), part(rod(), C.red, [0, 1.58, 0], [.35, .08, .35])])],
  () => [solid([part(new THREE.TorusGeometry(1, .28, 10, 24), C.sun, [0, .9, .02], [.29, .29, .25], [1.57, 0, 0]), part(box(), C.red, [0, .6, -.62], [.75, .95, .07], [.32, 0, 0]), part(rod(1.05), C.gold, [0, 1.62, 0], [.27, .16, .27]), ...[0, 1, 2, 3, 4].map(i => part(cone(8), C.gold, [Math.sin(i * 1.257) * .25, 1.76, Math.cos(i * 1.257) * .25], [.08, .2, .08]))])]
];

const makePine = (h = 1) => solid([part(rod(.7, 8), C.woodDark, [0, .35, 0], [.2, .8, .2]), part(cone(9), C.pine, [0, 1.15, 0], [1.05, 1.3, 1.05]), part(cone(9), '#3a8c65', [0, 1.85, 0], [.82, 1.15, .82], [0, .4, 0]), part(cone(9), '#4a9f73', [0, 2.5, 0], [.55, .95, .55], [0, .8, 0])].map(g => g.scale(h, h, h)));
const makeTree = (c = C.leaf) => solid([part(rod(.65, 8), C.wood, [0, .6, 0], [.22, 1.3, .22]), part(lump, c, [0, 1.8, 0], [.95, .85, .95]), part(lump, c, [.55, 1.45, .25], .58), part(lump, c, [-.5, 1.5, -.15], .6), ...[[.4, 2.2, .62], [-.5, 1.9, .5], [.1, 1.6, .9], [.85, 1.75, .45]].map(p => part(bead, C.red, p, .12))]);
const makeRock = () => solid([part(lump, C.stone, [0, .25, 0], [.75, .5, .6]), part(lump, C.stoneDark, [.55, .15, .2], [.35, .28, .3])]);
function makeCamp() {
  const g = new THREE.Group();
  g.add(solid([part(cone(4), C.red, [-2.9, .95, -1.2], [1.5, 1.9, 1.5], [0, .785, 0]), part(cone(3), C.ink, [-2.9, .5, -.36], [.5, 1, .3]), part(ball, C.sun, [-2.9, 1.95, -1.2], .13),
    part(rod(1, 24), C.wood, [2.8, .55, -1], [.95, 1.1, .95]), part(new THREE.TorusGeometry(1, .07, 8, 28), C.stoneDark, [2.8, .3, -1], .97, [1.57, 0, 0]), part(new THREE.TorusGeometry(1, .07, 8, 28), C.stoneDark, [2.8, .85, -1], .97, [1.57, 0, 0]), part(rod(1, 24), '#4cc7e6', [2.8, 1.1, -1], [.84, .04, .84]),
    part(rod(1, 10), C.stone, [0, .04, 0], [.75, .1, .75]), ...[0, 1, 2].map(i => part(rod(1, 8), C.woodDark, [0, .2, 0], [.09, .9, .09], [1.35, i * 2.1, 0])),
    ...[0, 1, 2, 3, 4, 5, 6].map(i => part(lump, C.stoneDark, [Math.sin(i * .9) * .72, .12, Math.cos(i * .9) * .72], .17))]));
  g.fire = flame(.3, .55); g.add(g.fire); return g;
}
const makeHouse = () => { const g = new THREE.Group(); g.add(solid([part(box(.04), C.wall, [0, .85, 0], [2.3, 1.7, 1.9]), part(rod(1, 3), C.red, [0, 2.06, 0], [1.66, 2.3, .76], [-1.5708, 0, 0]), part(box(), C.wood, [0, .6, .96], [.56, 1.15, .1]), part(ball, C.gold, [.17, .6, 1.03], .05), ...[-.75, .75].map(x => part(box(), '#7fd0f0', [x, 1, .96], [.42, .46, .08])), part(box(), C.stone, [.7, 2.6, -.2], [.36, .95, .36])])); return g; };
const makeMill = () => { const g = new THREE.Group(); g.add(solid([part(rod(.68), C.wall, [0, 1.5, 0], [1.15, 3, 1.15]), part(cone(), C.blue, [0, 3.45, 0], [1.02, 1, 1.02]), part(box(), C.wood, [0, .6, 1.06], [.55, 1.15, .14]), part(ball, '#7fd0f0', [0, 1.9, .84], [.23, .23, .1])])); const s = new THREE.Group(); s.position.set(0, 2.85, 1); s.add(solid([part(ball, C.wood, [0, 0, .05], .16), ...[0, 1, 2, 3].flatMap(i => { const a = i * Math.PI / 2; return [part(box(), C.wood, [Math.sin(a) * .85, Math.cos(a) * .85, 0], [.08, 1.7, .07], [0, 0, -a]), part(box(.04), C.white, [Math.sin(a) * 1.05 + Math.cos(a) * .22, Math.cos(a) * 1.05 - Math.sin(a) * .22, .02], [.42, 1.2, .05], [0, 0, -a])]; })])); g.add(s); g.spin = s; return g; };
const makeLight = () => { const g = new THREE.Group(); g.add(solid([part(rod(.62), C.white, [0, 1.9, 0], [.95, 3.8, .95]), part(rod(.9), C.red, [0, .95, 0], [.9, .7, .9]), part(rod(.9), C.red, [0, 2.55, 0], [.76, .7, .76]), part(rod(), C.ink, [0, 3.85, 0], [.8, .12, .8]), part(cone(), C.red, [0, 4.9, 0], [.66, .6, .66]), part(box(), C.wood, [0, .5, .88], [.5, 1, .2])]), glowBall(.42, [0, 4.25, 0])); const b = new THREE.Group(); b.position.y = 4.25; const m = new THREE.Mesh(new THREE.ConeGeometry(1.7, 9, 20, 1, true), new THREE.MeshBasicMaterial({ color: '#fff0a0', transparent: true, opacity: .26, depthWrite: false, side: THREE.DoubleSide })); m.rotation.x = -1.72; m.position.set(0, -.65, 4.5); b.add(m); g.add(b); g.beam = b; return g; };
const makeChest = () => { const g = new THREE.Group(); g.add(solid([part(box(), C.wood, [0, .3, 0], [1, .6, .7]), part(box(), C.gold, [0, .3, .02], [.2, .62, .72]), part(box(), C.gold, [0, .56, 0], [1.04, .09, .74])])); const l = new THREE.Group(); l.position.set(0, .6, -.35); l.add(solid([part(rod(), C.wood, [0, .04, .35], [.35, 1, .3], [0, 0, 1.5708]), part(rod(), C.gold, [0, .04, .35], [.365, .2, .315], [0, 0, 1.5708])])); g.add(l); g.lid = l; return g; };
const makeCrystal = () => solid([part(new THREE.OctahedronGeometry(1), '#ffb01f', [0, .85, 0], [.42, .8, .42]), part(new THREE.OctahedronGeometry(1), '#ffd95e', [.38, .4, .1], [.2, .42, .2], [0, 0, -.4]), part(new THREE.OctahedronGeometry(1), '#ffd95e', [-.35, .36, .12], [.18, .38, .18], [0, 0, .4])]);
const eyes = (y, z, d = .13) => [part(ball, C.ink, [-d, y, z], .055), part(ball, C.ink, [d, y, z], .055)];
const ANIMALS = {
  bunny: () => solid([part(ball, C.white, [0, .32, 0], [.3, .3, .34]), part(ball, C.white, [0, .72, .16], [.26, .25, .24]), part(ball, C.white, [-.11, 1.1, .1], [.07, .27, .06], [0, 0, .15]), part(ball, C.white, [.11, 1.1, .1], [.07, .27, .06], [0, 0, -.15]), part(ball, C.pink, [0, .68, .4], .04), part(ball, C.white, [0, .34, -.36], .12), ...eyes(.77, .36, .11)]),
  penguin: () => solid([part(ball, C.ink, [0, .5, 0], [.36, .5, .33]), part(ball, C.white, [0, .45, .1], [.27, .4, .26]), part(cone(), C.sun, [0, .68, .4], [.08, .2, .06], [1.57, 0, 0]), part(ball, C.sun, [-.15, .04, .12], [.13, .06, .18]), part(ball, C.sun, [.15, .04, .12], [.13, .06, .18]), part(ball, C.ink, [-.38, .5, 0], [.07, .28, .14], [0, 0, -.3]), part(ball, C.ink, [.38, .5, 0], [.07, .28, .14], [0, 0, .3]), ...eyes(.78, .31, .12)]),
  bear: () => solid([part(ball, '#a8703f', [0, .5, 0], [.46, .5, .42]), part(ball, '#a8703f', [0, 1.12, .08], [.38, .34, .34]), part(ball, '#a8703f', [-.28, 1.42, .05], .13), part(ball, '#a8703f', [.28, 1.42, .05], .13), part(ball, '#e6bd8d', [0, 1.04, .36], [.17, .13, .12]), part(ball, C.ink, [0, 1.09, .47], [.06, .045, .04]), part(ball, '#e6bd8d', [0, .46, .22], [.28, .32, .24]), ...eyes(1.2, .38, .15)]),
  pig: () => solid([part(ball, '#ff9fb0', [0, .42, 0], [.38, .36, .46]), part(ball, '#ff9fb0', [0, .7, .4], [.3, .28, .26]), part(rod(), '#ff7d94', [0, .66, .65], [.12, .1, .1], [1.57, 0, 0]), part(cone(), '#ff7d94', [-.2, .97, .38], [.1, .17, .06]), part(cone(), '#ff7d94', [.2, .97, .38], [.1, .17, .06]), ...eyes(.78, .61, .13), ...[[-.2, .25], [.2, .25], [-.2, -.25], [.2, -.25]].map(([x, z]) => part(rod(), '#ff7d94', [x, .1, z], [.09, .24, .09]))]),
  chick: () => solid([part(ball, C.sun, [0, .32, 0], [.32, .32, .34]), part(ball, C.sun, [0, .72, .06], .25), part(cone(), C.red, [0, .69, .34], [.07, .15, .05], [1.57, 0, 0]), part(ball, C.red, [0, .97, .04], [.04, .09, .09]), part(ball, '#ffdc6b', [-.31, .36, 0], [.07, .17, .2]), part(ball, '#ffdc6b', [.31, .36, 0], [.07, .17, .2]), ...eyes(.77, .27, .1)])
};
const makeIce = () => { const m = new THREE.Mesh(new THREE.RoundedBoxGeometry(1.3, 1.7, 1.3, 2, .16), new THREE.MeshStandardMaterial({ color: C.ice, transparent: true, opacity: .55, roughness: .1 })); m.position.y = .75; return m; };
