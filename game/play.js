// The playground: what Pip can do with the things bought for the island. Pip comes near and stops, or the child taps the thing;
// it goes on until the child leads Pip away. All of it is for joy: nothing here pays coins or makes clearing faster.
// reach: how near Pip has to be. pose: where Pip is in the thing's own metres, which way Pip looks, sits or stands; t is time since the start.
let play = null, errand = null, lookout = 0;
const every = (p, dt, gap) => { p.beat = (p.beat ?? 0) - dt; if (p.beat > 0) return false; p.beat = gap; return true; };
const spot3 = (m, x, y, z) => m.localToWorld(new Vector3(x, y, z)), side3 = () => (Math.random() - .5) * 2;
const PLAY = {
  lamp: { reach: 1.5, start: m => { lightLamp(m, !m.lit); S.decor.lamp[3] = m.lit ? 1 : 0; save(); }, len: .5 },
  flowers: { reach: 1.75, friends: 2, start: m => { for (let i = 0; i < 26; i++) { const p = spot3(m, side3() * .7, .8, side3() * .7); bit(pick(['#ff8fb4', '#ffd34a', '#ffffff', '#b98cf0']), .08, p, new Vector3(side3() * 2, 4 + Math.random() * 2, side3() * 2), null, 1.3); } callButterflies(m); } },
  bench: { reach: 1.8, friends: 3, pose: () => ({ p: [.12, .36, .16], a: 0, sit: 1 }), tick: (m, p, dt) => { if (every(p, dt, 1.6)) heart(spot3(m, .12, 2, .2)); } },
  picnic: { reach: 1.9, friends: 3, pose: () => ({ p: [-.15, .02, -1], a: .1, sit: 1 }), tick: (m, p, dt) => { if (every(p, dt, 1.5)) { const q = spot3(m, side3() * .3, .5, .2); for (let i = 0; i < 5; i++) bit(pick(['#f4503f', '#ffc531', '#6cbf4a']), .07, q, new Vector3(side3(), 3.4, side3()), () => new Vector3(fox.position.x, fox.position.y + 1, fox.position.z), .6); SOUND.play('jump', { gain: .25, rate: 1.7 }); } } },
  swing: { reach: 1.8, friends: 1, pose: (m, t) => { const a = Math.sin(t * 2.4) * Math.min(.95, .2 + t * .13); m.angle = a; return { p: [0, 1.9 - Math.cos(a) * 1.5, -Math.sin(a) * 1.5], a: 0, lean: a, sit: 1 }; }, stop: m => { m.angle = null; } },
  well: { reach: 1.9, friends: 2, pose: () => ({ p: [1.12, 0, .45], a: -1.15 }), tick: (m, p, dt) => { if (every(p, dt, 2)) { const q = spot3(m, 0, 1.3, 0); for (let i = 0; i < 30; i++) bit(i % 3 ? '#5cc8ee' : '#e9f8ff', .06 + Math.random() * .06, q, new Vector3(side3() * 3, 6 + Math.random() * 3, side3() * 3), null, 1.1); SOUND.play('sizzle', { gain: .3, rate: 1.4 }); wetGround(m.position.x, m.position.z, 3.2); } } },
  slide: { reach: 2.1, friends: 1, pose: (m, t, p) => {
    const q = t % 3.6; if (q < .5) return { p: [mix(1.9, -1.35, q / .5), Math.sin(q / .5 * Math.PI) * 1.1, .9 * Math.sin(q / .5 * Math.PI)], a: -Math.PI / 2 }; if (q < 1.5) return { p: [-1.2 + (q - .5) * .25, (q - .5) * 1.42, 0], a: Math.PI / 2, step: 1 };
    if (q < 1.9) return { p: [-.72, 1.42, 0], a: Math.PI / 2, sit: 1 }; if (q < 2.9) { const k = q - 1.9; if (!p.whee && k > .05) { p.whee = 1; SOUND.play('jump', { gain: .5, rate: 1.2 }); } return { p: [mix(-.6, 1.55, k * k * .4 + k * .6), mix(1.42, .16, smooth(k)), 0], a: Math.PI / 2, sit: 1, lean: -.25 }; } p.whee = 0; return { p: [1.9, 0, 0], a: Math.PI / 2 }; } },
  globe: { reach: 1.8, friends: 2, pose: () => ({ p: [-1.05, 0, .5], a: 1.05 }), tick: (m, p, dt) => { m.rotation.z = Math.sin(clock * 26) * .05 * Math.max(0, 1 - p.t % 4); if (Math.random() < dt * 34) { const a = Math.random() * 6.28, d = Math.random() * 5; bit(W.w === 1 ? pick(LEAF) : W.w === 3 ? pick(STAR) : '#ffffff', .07 + Math.random() * .05, new Vector3(m.position.x + Math.sin(a) * d, m.position.y + 6.5, m.position.z + Math.cos(a) * d), new Vector3(side3(), 1, side3()), null, 1.1); } }, stop: m => { m.rotation.z = 0; } },
  train: { reach: 2, friends: 0, pose: (m, t, p) => {
    const R1 = 3.1; if (!p.from) { p.from = m.position.clone(); p.a = m.rotation.y; const look = s => { let n = 0; for (let i = 1; i < 12; i++) { const q = rail(p, i / 12 * 6.283, s, R1); if (inland(q[0], q[1]) && clearOf(q[0], q[1], .4)) n++; } return n; }; p.s = look(1) >= look(-1) ? 1 : -1; SOUND.voice('lamb', .01); }
    const [x, z, a] = rail(p, Math.max(0, t - .5) * .85, p.s, R1); m.position.set(x, mix(m.position.y, ground(x, z) + depth(x, z) * .7, .2), z); m.rotation.y = a; if (every(p, .016, .16)) puff('#ffffff', .34, ...spot3(m, 0, 1.65, .55).toArray(), 0, 1.7, 0, 1.2); return { p: [0, .7, -.42], a: 0, sit: 1 }; }, stop: (m, p) => { if (p.from) { m.position.copy(p.from); m.rotation.y = p.a; m.pop = .6; } } },
  statue: { reach: 1.8, friends: 3, pose: (m, t) => ({ p: [1.3, 0, .5], a: t * 1.5 % 6.283, lift: Math.abs(Math.sin(t * 5)) * .25 }), tick: (m, p, dt) => { if (every(p, dt, .9)) { const c = pick([[C.red, C.sun], [C.blue, C.white], [C.pink, C.sun], ['#8ff0e0', C.white]]), q = new Vector3(m.position.x + side3() * 3, m.position.y + 4.6 + Math.random() * 1.6, m.position.z + side3() * 2 - 1); for (let i = 0; i < 26; i++) { const a = i * 2.4, b = Math.acos(1 - 2 * (i + .5) / 26); bit(c[i % 2], .13, q, new Vector3(Math.sin(b) * Math.cos(a) * 5, Math.cos(b) * 5 + 3, Math.sin(b) * Math.sin(a) * 5), null, 1.2); } SOUND.play('coin', { gain: .25, rate: .6 + Math.random() * .3 }); } } },
  treehouse: { reach: 2.5, friends: 2, look: 1, pose: (m, t) => t < .4 ? { p: [.35, 0, 1.5], a: Math.PI, step: 1 } : t < 1.8 ? { p: [.35, (t - .4) * 1.42, mix(1.5, 1.25, (t - .4) / 1.4)], a: Math.PI, step: 1 } : { p: [mix(.35, -.72, smooth((t - 1.8) * 2)), 2, 1.05], a: 0, wave: 1 } }
};
const rail = (p, f, s, r) => { const c = Math.cos(p.a), n = Math.sin(p.a), lx = s * r * (1 - Math.cos(f)), lz = r * Math.sin(f); return [p.from.x + lx * c + lz * n, p.from.z - lx * n + lz * c, p.a + s * f]; };
const heart = p => bit(C.pink, .11, p, new Vector3(side3(), 3, side3() * .5), null, 1);
// Water on bare ground: the tiles shine, soak it up and the grass stands up again.
function wetGround(x, z, r) { for (let i = -5; i <= 5; i++) for (let j = -5; j <= 5; j++) { const px = x + i * .9, pz = z + j * .8, d = Math.hypot(px - x, pz - z); if (d > r) continue; const a = cellAt(px, pz); if (!D[a] && K[a] === GRASS_ && Math.random() < .55) { B[a] = clock - (W.wet ? 0 : 1.2); stale[Math.floor(a / PER)] = 1; } } }
// Lamps: a warm ring on the ground and a halo.
function lightLamp(m, on) {
  m.lit = on; if (!m.shine) { const mat = (o, s) => new THREE.MeshBasicMaterial({ map: soft, color: '#ffd27a', transparent: true, opacity: o, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }), low = new THREE.Mesh(flat, mat(.3)), halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: soft, color: '#ffe2a0', transparent: true, opacity: .55, depthWrite: false, blending: THREE.AdditiveBlending })); low.scale.setScalar(6.4); low.position.y = .16; halo.scale.setScalar(2.1); halo.position.y = 2.05; m.shine = group(low, halo); m.add(m.shine); }
  m.shine.visible = on;
}
// Butterflies stay round the flower bed for a while.
const WING = (() => { const s = new THREE.Shape(); s.moveTo(0, 0); s.quadraticCurveTo(.2, .24, .24, .08); s.quadraticCurveTo(.2, 0, .1, 0); s.quadraticCurveTo(.2, -.1, .13, -.18); s.quadraticCurveTo(.03, -.14, 0, 0); return new THREE.ShapeGeometry(s, 6).rotateX(-Math.PI / 2); })();
let flutter = [];
function callButterflies(m) { flutter.forEach(b => b.g.removeFromParent()); flutter = ['#ff8fb4', '#ffb52e', '#7fb8ff', '#c79bff', '#ffffff'].map((c, i) => { const mt = new THREE.MeshLambertMaterial({ color: c, side: THREE.DoubleSide, emissive: c, emissiveIntensity: .3 }), l = new THREE.Mesh(WING, mt), r = new THREE.Mesh(WING, mt); r.scale.x = -1; const g = group(l, r); g.scale.setScalar(1.3); m.add(g); return { g, l, r, i, t: 0 }; }); }
function drawButterflies(dt) { for (const b of flutter) { b.t += dt; const a = clock * (.8 + b.i * .13) + b.i * 1.3, r = .7 + .7 * Math.abs(Math.sin(clock * .5 + b.i)), out = smooth((b.t - 10) / 2); b.g.position.set(Math.cos(a) * r, 1 + Math.sin(clock * 1.7 + b.i * 2) * .35 + b.i * .12 + out * 5, Math.sin(a) * r); b.g.rotation.y = -a; const f = Math.sin(clock * 17 + b.i) * .9; b.l.rotation.z = f; b.r.rotation.z = -f; } if (flutter[0]?.t > 12) { flutter.forEach(b => b.g.removeFromParent()); flutter = []; } }

function startPlay(k) {
  const m = decor[k], p = PLAY[k]; if (!m || !p || play) return; errand = null; play = { k, m, t: 0, from2: [hero.x, hero.y, hero.z] }; m.pop = .5; roast = 0; SOUND.play('button'); p.start?.(m);
  // Animals nearby come to join in, and helpers who have a rest.
  const near2 = [...loot.filter(l => l.pet && l.free), ...mates.filter(q => q.sit)].map(l => [Math.hypot(l.x - m.position.x, l.z - m.position.z), l]).filter(l => l[0] < 18).sort((a, b) => a[0] - b[0]).slice(0, p.friends || 0);
  near2.forEach(([, l], i) => { const q = roomAt(m.position.x, m.position.z, m.rotation.y + (i % 2 ? -1 : 1) * (1 + i * .35), 2.3); if (l.pet) { l.tx = q[0]; l.tz = q[1]; l.wait = 12; l.quiet = 30; } else l.seat = q; }); play.guests = near2.map(l => l[1]);
}
function stopPlay() { const p = play; if (!p) return; play = null; PLAY[p.k].stop?.(p.m, p); p.m.latch = true; p.guests.forEach(l => { if (!l.pet) l.seat = null; else l.wait = 1; }); if (PLAY[p.k].pose) jump = Math.max(jump, .5); }
// Called in every step of the world. busy: the child is steering.
function stepPlay(dt, busy) {
  if (play) { play.t += dt; PLAY[play.k].tick?.(play.m, play, dt); if (busy && play.t > .3 || PLAY[play.k].len && play.t > PLAY[play.k].len) stopPlay(); return; }
  for (const k in decor) { const m = decor[k], q = PLAY[k] || { reach: 2 }; const d = Math.hypot(hero.x - m.position.x, hero.z - m.position.z); if (d > q.reach + 1) m.latch = false; else if (d < q.reach && !m.latch && !busy && idle > .4 && !finale && !errand) { if (PLAY[k]) startPlay(k); else if (d > 1.1) { m.latch = true; errand = { k, t: 0 }; } return; } }
}
function goPlay(k) { const m = decor[k]; if (play) { const same = play.k === k; stopPlay(); if (same) return; } m.latch = false; if (k !== 'trampoline' && Math.hypot(hero.x - m.position.x, hero.z - m.position.z) < PLAY[k].reach) startPlay(k); else { errand = { k, t: 0 }; homeward = false; } }
// Where Pip is while playing; called while a picture is made.
function drawPlay(dt) {
  drawButterflies(dt); const p = play && PLAY[play.k].pose; lookout = mix(lookout, play && PLAY[play.k].look && play.t > 1.8 ? 1 : 0, Math.min(1, dt * 2)); if (!p) return;
  const q = p(play.m, play.t, play), m = play.m, to = spot3(m, ...q.p); if (q.lift) to.y += q.lift; const k = smooth(play.t / .4); fox.position.set(mix(play.from2[0], to.x, k), mix(play.from2[1], to.y, k) + Math.sin(k * Math.PI) * .5, mix(play.from2[2], to.z, k));
  fox.rotation.set(0, m.rotation.y + q.a, 0); if (q.lean) fox.rotation.set(q.lean, m.rotation.y + q.a, 0, 'YXZ'); if (q.step) fox.legs.forEach((l, i) => { l.rotation.x = Math.sin(clock * 11 + i * Math.PI) * .7; }); if (q.wave) fox.arms[0].rotation.x = -2.4 + Math.sin(clock * 7) * .35;
  hero.a = m.rotation.y + q.a;
}
// A hand over the nearest thing that can be played with.
const hint = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthTest: false })); hint.visible = false; hint.renderOrder = 5; scene.add(hint);
function drawHint() {
  let best = null, b = 5.5; if (!play && !finale && !full()) for (const k in decor) { const m = decor[k], d = Math.hypot(hero.x - m.position.x, hero.z - m.position.z); if (d < b && !m.latch) { b = d; best = m; } } hint.visible = !!best; if (!best) return;
  if (!hint.material.map) { const cv = document.createElement('canvas'); cv.width = cv.height = 128; const t = hint.material.map = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; const x = cv.getContext('2d'), im = new Image(); im.onload = () => { x.fillStyle = '#fffaf0'; x.beginPath(); x.arc(64, 64, 60, 0, 7); x.fill(); x.lineWidth = 7; x.strokeStyle = '#ff7fb0'; x.stroke(); x.drawImage(im, 26, 26, 76, 76); t.needsUpdate = true; }; im.src = 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="152" height="152" viewBox="0 0 32 32">${ICON.hand}</svg>`); hint.material.needsUpdate = true; }
  best.tall ||= new THREE.Box3().setFromObject(best).max.y - best.position.y; hint.position.set(best.position.x, best.position.y + Math.min(3.6, best.tall) + .75 + Math.sin(clock * 4) * .12, best.position.z); hint.scale.setScalar(1.15);
}
