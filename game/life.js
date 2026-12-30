// Who lives and works on the island beside Pip: hidden coins, helpers, the grown-up fox, animals, the runaway, surprises.

// Coins lie under some of the tiles. A coin shines, and has a shadow under it, so that it is easy to see on any ground.
const COINS = 220, coinAt = new Map(); let drops = [];
const soft = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, '#fff'); g.addColorStop(.45, '#ffffffa0'); g.addColorStop(1, '#ffffff00'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
const COINMAT = surfaced(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .3, emissive: '#ffb020', emissiveIntensity: .35 }), () => {});
const coinMesh = new THREE.InstancedMesh(MODELS('coin'), COINMAT, COINS), flat = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
const coinGlow = new THREE.InstancedMesh(flat, new THREE.MeshBasicMaterial({ map: soft, color: '#ffd84a', transparent: true, opacity: .85, depthWrite: false }), COINS), coinShade = new THREE.InstancedMesh(flat, new THREE.MeshBasicMaterial({ map: soft, color: '#3a2408', transparent: true, opacity: .55, depthWrite: false }), COINS);
coinGlow.renderOrder = 1; coinShade.renderOrder = 2; [coinMesh, coinGlow, coinShade].forEach(m => { m.frustumCulled = false; m.count = 0; scene.add(m); });
function hideCoins() { coinAt.clear(); const r = rnd01(W.seed * 13), most = Math.round(W.r * 1.5); for (let t = 0; coinAt.size < most && t < 9000; t++) { const a = Math.floor(r() * TILES); if (D0[a] && K[a] === GRASS_ && inland(PX[a], PZ[a], .85) && clearOf(PX[a], PZ[a], .5)) coinAt.set(a, coinAt.size); } }
function showCoin(a, pop) { const n = coinAt.get(a); if (S.coin.includes(n) || drops.some(d => d.n === n)) return; drops.push({ x: PX[a], z: PZ[a], y: G[a] + .4, v: pop ? 5.5 : 0, t: 1e9, n }); }
function rain(n) { for (let i = 0; i < n; i++) for (let t = 0; t < 9; t++) { const a = Math.random() * 6.28, d = 1.6 + Math.random() * 5.5, x = hero.x + Math.sin(a) * d, z = hero.z + Math.cos(a) * d; if (!openNear(x, z)) continue; drops.push({ x, z, y: G[cellAt(x, z)] + 8 + Math.random() * 7, v: 0, t: 40, n: -1 }); break; } }
// The magnet: coins in reach fly to Pip, and those close by break out of the snow. The nearer, the faster.
let pulled = 0;
function pullCoins(dt) {
  const [far, deep] = MAGNET[S.magnet]; if (!S.magnet || finale && finale < 4.5) return;
  if ((pulled -= dt) <= 0) { pulled = .2; for (const a of coinAt.keys()) if (D[a] && Math.hypot(PX[a] - hero.x, PZ[a] - hero.z) < deep) { const had = drops.length; showCoin(a, true); if (drops.length > had) { drops[had].y += D[a]; burst(PX[a], PZ[a], W.spark, 8, .5); } } }
  for (const d of drops) { const dx = hero.x - d.x, dz = hero.z - d.z, r = Math.hypot(dx, dz); if (r > far || r < .3 || d.v < -2) continue; d.pull = Math.min(17, (d.pull || 2) + 22 * dt); const k = Math.min(r, d.pull * dt) / r; d.x += dx * k; d.z += dz * k; }
}
function moveCoins(dt) {
  pullCoins(dt); let hit = false; for (const d of drops) {
    d.t -= dt; const c = cellAt(d.x, d.z), g = G[c] + D[c] + .4; d.v -= 16 * dt; d.y += d.v * dt; if (d.y < g) { d.y = g; d.v = d.v < -2 ? -d.v * .4 : 0; }
    if (Math.hypot(d.x - hero.x, d.z - hero.z) < 1.35 && d.y < hero.y + 2.4 && d.t < 1e9 - .35) { d.t = 0; hit = true; earn(1); if (d.n >= 0) S.coin.push(d.n); bit(C.gold, .2, new Vector3(d.x, d.y, d.z), spray(), toPack, .6); }
  }
  if (hit) { SOUND.play('coin', { gain: .7, rate: .95 + Math.random() * .12 }); hud(); } if (drops.some(d => d.t <= 0)) drops = drops.filter(d => d.t > 0);
}
function drawCoins() {
  let n = 0; for (const d of drops) {
    if (n >= COINS || Math.abs(d.x - hero.x) > 30 || Math.abs(d.z - hero.z) > 34 || d.t < 4 && clock * 6 % 1 < .4) continue; const c = cellAt(d.x, d.z), g = G[c] + D[c], up1 = clamp(1.3 - (d.y - g) * .25, .3, 1), beat = 1 + Math.sin(clock * 3 + d.x) * .1;
    coinMesh.setMatrixAt(n, mat4.compose(v1.set(d.x, d.y + Math.sin(clock * 2.4 + d.z) * .05, d.z), quat.setFromAxisAngle(up, clock * 2.6 + d.x), v2.setScalar(.31)));
    coinGlow.setMatrixAt(n, mat4.compose(v1.set(d.x, g + .1, d.z), quat.identity(), v2.set(1.75 * beat * up1, 1, 1.75 * beat * up1))); coinShade.setMatrixAt(n, mat4.compose(v1.set(d.x + .05, g + .115, d.z + .04), quat.identity(), v2.set(.85 * up1, 1, .62 * up1))); n++;
  }
  for (const m of [coinMesh, coinGlow, coinShade]) { m.count = n; m.visible = n > 0; m.instanceMatrix.needsUpdate = true; }
}

// Helpers. Each kind can be bought once; it carries its own little tool and backpack, and both can be improved.
// A helper with a full backpack runs to the campfire, empties it and goes back to work. What the helpers have brought is paid with
// Pip's next task. After MATE_LOADS trips without a task a helper rests by the fire, so that the child stays the one who leads.
const MATES = { pup: 70, kitten: 130, lamb: 200, panda: 280, dino: 380, bot: 500 }, MATE_TOOL = [45, 95], MATE_PACK = [35, 80], MATE_TANK = [16, 28, 48], MATE_REACH = [1.05, 1.35, 1.7], MATE_RATE = [.55, .85, 1.2], MATE_LOADS = 3;
let mates = [];
const matePay = m => (3 + m.s.pack) * (1 + W.w * .4), mateCoins = () => Math.round(mates.reduce((n, m) => n + matePay(m) * Math.min(1, m.sum / MATE_TANK[m.s.pack]), 0));
function dressMate(m) {
  m.kit?.forEach(o => m.g.remove(o)); const tool = group(...makeTool(W.w, m.s.tool ? m.s.tool + 1 : 0)), pack = group(...makePack(W.w, m.s.pack + 1)), box = MODELS('mate.' + m.k); box.computeBoundingBox();
  tool.scale.setScalar(m.s.tool ? .55 : .8); tool.position.set(.3, .4, .3); tool.rotation.x = .5; pack.scale.setScalar(.5 + m.s.pack * .06); pack.position.set(0, .45, box.boundingBox.min.z * .72); m.kit = [tool, pack]; m.g.add(tool, pack);
}
// Everyone starts beside Pip, so that on a new island the helpers come off the boat together with Pip.
function callMates() { mates.forEach(m => world.remove(m.g)); mates = Object.keys(S.mates).map((k, i, all) => { const m = { k, i, s: S.mates[k], g: group(model('mate.' + k)), a: 0, fill: 0, sum: 0, loads: 0, wait: i * .25, goal: null, hop: 0, slow: 0, ghost: 0 }; [m.x, m.z] = roomAt(hero.x, hero.z, i / all.length * 6.283 + .5, 1.9); m.y = ground(m.x, m.z); m.g.scale.setScalar(.95); dressMate(m); world.add(m.g); return m; }); }
// A free place round a point, as near as possible to the wanted direction.
function roomAt(x, z, a, r) { for (let t = 0; t < 26; t++) { const b = a + (t % 2 ? 1 : -1) * Math.ceil(t / 2) * .24, px = x + Math.sin(b) * r, pz = z + Math.cos(b) * r; if (inland(px, pz, .9) && clearOf(px, pz, .5)) return [px, pz]; } return [x, z]; }
const seat = m => m.seat ||= roomAt(CAMP.x, CAMP.z, 1.1 + m.i * .72, 3.1);
// Walks round what is in the way; returns how far is left.
function walk(m, tx, tz, v, dt) {
  const dx = tx - m.x, dz = tz - m.z, d = Math.hypot(dx, dz); if (d < .25) return d; const ux = dx / d, uz = dz / d; let nx = m.x + ux * v * dt, nz = m.z + uz * v * dt;
  // Whoever cannot get past something for a moment is let through it.
  if (m.ghost > 0) m.ghost -= dt; else for (const b of bumps) { const bx = nx - b.x, bz = nz - b.z, q = Math.hypot(bx, bz), r = b.r + .35; if (q < r && q > 0) { const side = bx * uz - bz * ux >= 0 ? 1 : -1; nx = b.x + bx / q * r - bz / q * side * v * dt; nz = b.z + bz / q * r + bx / q * side * v * dt; } }
  const r = Math.hypot(nx, nz), lim = shore(nx, nz) * .92; if (r > lim) { nx *= lim / r; nz *= lim / r; } if (Math.hypot(nx - m.x, nz - m.z) < v * dt * .45 || (m.last ?? 1e9) - d < v * dt * .2) m.slow = (m.slow || 0) + dt; else m.slow = 0; m.last = d; if (m.slow > .7) { m.slow = 0; m.ghost = 1; }
  m.x = nx; m.z = nz; m.a = d2(m.a, Math.atan2(dx, dz), dt * 9); return d;
}
const FAN = [0, 3.14, 1.57, 4.71, .8, 3.9];   // every helper keeps to its own side of Pip
function moveMates(dt) {
  for (const m of mates) {
    const most = MATE_TANK[m.s.pack], heavy = 1 - .35 * clamp(depth(m.x, m.z)), done = S.won || m.loads >= MATE_LOADS; m.wait -= dt; m.go = m.work = false;
    if (done) { const [x, z] = seat(m), d = walk(m, x, z, 4.4 * heavy, dt); m.go = d > .3; m.sit = !m.go; if (m.sit) m.a = d2(m.a, Math.atan2(CAMP.x - m.x, CAMP.z - m.z), dt * 5); continue; }
    m.sit = false;
    if (m.fill >= most) { const [x, z] = seat(m), d = walk(m, x, z, 5.6 * heavy, dt); m.go = true; if (d < .5) { for (let i = 0; i < 9; i++) bit(W.litter ? pick(LEAF) : i % 2 ? W.high : W.low, .09, new Vector3(m.x, m.y + .7, m.z), new Vector3((Math.random() - .5) * 2, 5, (Math.random() - .5) * 2), KETTLE, .5 + Math.random() * .3); steam = Math.max(steam, .6); m.fill = 0; m.loads++; m.hop = 1; m.wait = 0; } continue; }
    if (m.wait <= 0 || m.goal === null || !D[m.goal]) {
      // The nearest covered tile on the helper's side of Pip, in the same part of the island if there is one.
      m.wait = 2 + Math.random(); m.goal = null; const here = Z[cellAt(hero.x, hero.z)], side = FAN[m.i], sx = hero.x + Math.sin(side) * 7, sz = hero.z + Math.cos(side) * 7; let best = 1e9;
      for (let t = 0; t < 240; t++) { const w = t < 90 ? 8 : t < 170 ? 18 : 60, n = cellAt(sx + (Math.random() - .5) * w, sz + (Math.random() - .5) * w); if (!D[n]) continue; const d = Math.hypot(PX[n] - m.x, PZ[n] - m.z) + Math.hypot(PX[n] - sx, PZ[n] - sz) * .8 + (Z[n] === here ? 0 : 5) + mates.reduce((v, o) => v + (o !== m && Math.hypot(PX[n] - o.x, PZ[n] - o.z) < 2.4 ? 6 : 0), 0); if (d < best) { best = d; m.goal = n; } }
    }
    const reach = MATE_REACH[m.s.tool]; if (m.goal === null) { const d = Math.hypot(hero.x - m.x, hero.z - m.z); if (d > 3) { walk(m, hero.x, hero.z, 4, dt); m.go = true; } continue; }
    const tx = PX[m.goal], tz = PZ[m.goal], d = Math.hypot(tx - m.x, tz - m.z); if (d > reach * .8) { walk(m, tx, tz, (d > 5 ? 5.2 : 3.4) * heavy, dt); m.go = true; }
    if (d < reach * 1.7 || depth(m.x + Math.sin(m.a) * .7, m.z + Math.cos(m.a) * .7)) { const got = melt(m.x + Math.sin(m.a) * reach * .7, m.z + Math.cos(m.a) * reach * .7, reach, MATE_RATE[m.s.tool] / W.hard, dt); if (got) { m.fill = Math.min(most, m.fill + got); m.sum += got; m.work = true; } }
  }
}
function drawMates(dt) {
  for (const m of mates) {
    const c = cellAt(m.x, m.z), run = m.go ? 1 : 0; m.y = mix(m.y, G[c] + Math.max(0, D[c] - .35), Math.min(1, dt * 10)); if (m.hop > 0) m.hop = Math.max(0, m.hop - dt * 1.6);
    m.g.position.set(m.x, m.y + Math.abs(Math.sin(clock * 9 + m.i)) * .13 * run + Math.sin(m.hop * Math.PI) * .7, m.z); m.g.rotation.set(run * .08, m.a, Math.sin(clock * 9 + m.i) * .06 * run); m.g.scale.set(.95, .95 * (m.sit ? .95 + Math.sin(clock * 2 + m.i) * .02 : 1), .95);
    m.kit[0].rotation.y = m.work ? Math.sin(clock * 11 + m.i) * .5 : 0; if (m.work && Math.random() < dt * 5) { const x = m.x + Math.sin(m.a) * .9, z = m.z + Math.cos(m.a) * .9; W.wet ? puff('#ffffff', .22, x, m.y + .5, z, 0, 1.3, 0) : bit(pick(W.spark), .07, new Vector3(x, m.y + .5, z), new Vector3((Math.random() - .5) * 3, 3, (Math.random() - .5) * 3), null, .6); }
  }
}

// When the island is clear, a grown-up fox comes out of the tent. Standing by the fox brings one task after another.
let elder = null;
function callElder(now) { if (elder) return; const f = makeFox(); f.scale.setScalar(1.5); dress(f, Object.fromEntries(W.elder.map(k => [WEAR[k][0], k])), 0); f.extra.add(model('elder.vest')); if (!W.elder.includes('glasses')) f.top.add(model('elder.specs')); if (!W.elder.some(k => WEAR[k][0] === 'head')) f.top.add(model('elder.cap')); world.add(f); elder = { f, t: now ? 9 : 0, a: .6, hop: 0 }; }
const ELDER = [CAMP.x - 2.1, CAMP.z + 2.1];
function drawElder(dt) {
  if (!elder) return; elder.t += dt; const { f } = elder, t = smooth(elder.t / 2.4), x = mix(CAMP.x - 2.9, ELDER[0], t), z = mix(CAMP.z - .3, ELDER[1], t), going = elder.t < 2.4, ph = clock * 8, look = Math.atan2(hero.x - x, hero.z - z); if (elder.hop > 0) elder.hop = Math.max(0, elder.hop - dt * 1.6);
  elder.a = d2(elder.a, going ? .4 : look, dt * 4); f.position.set(x, ground(x, z) + Math.sin(elder.hop * Math.PI) * .6, z); f.rotation.y = elder.a; f.legs.forEach((l, i) => { l.rotation.x = going ? Math.sin(ph + i * Math.PI) * .7 : 0; }); f.lid.visible = clock % 4.3 < .13; f.tail.rotation.y = Math.sin(clock * 2.6) * .3; f.head.rotation.z = Math.sin(clock * 1.3) * .06;
  // Waves until Pip comes.
  f.arms[0].rotation.set(-.15, 0, Math.hypot(hero.x - x, hero.z - z) > 4 ? -2.5 + Math.sin(clock * 7) * .35 : -.12);
}

// Surprises. While Pip clears snow, now and then a shining parcel jumps out ahead of him.
let gift = null, giftIn = 14, prize = null;
const openNear = (x, z) => inland(x, z, .86) && pondAt(x, z) > 1.3 && Math.hypot(x - CAMP.x, z - CAMP.z) > 5 && clearOf(x, z, .9);
const giftBeam = glow(new THREE.CylinderGeometry(.5, .75, 9, 24, 1, true), '#ffe27a', .32);
function throwGift() {
  for (let t = 0; t < 30; t++) { const a = hero.a + (Math.random() - .5) * (1.2 + t * .15), d = 4.5 + Math.random() * 3.5, x = hero.x + Math.sin(a) * d, z = hero.z + Math.cos(a) * d; if (!openNear(x, z)) continue; gift = { x, z, t: 0, m: makeGift() }; gift.m.scale.setScalar(.01); place(gift.m, x, z); toast('gift', 0, T.gift, 2200); SOUND.play('surprise'); buzz(30); burst(x, z, [...W.spark, C.sun], 40, 1); return; }
  giftIn = 6;
}
function openGift() {
  const g = gift; gift = null; giftIn = 26 + Math.random() * 22; world.remove(g.m); giftBeam.visible = false; SOUND.play('chest'); buzz(50); burst(g.x, g.z, [C.sun, C.red, C.white, C.blue, C.pink], 60, 1.4);
  const missing = FINDS.filter(k => !S.finds[k]), roll = Math.random(), first = !Object.keys(S.finds).length;
  if (first || missing.length && roll < .36 || roll < .12) { const k = missing.length ? pick(missing) : pick(FINDS), n = missing.length ? 0 : 5; S.finds[k] = (S.finds[k] || 0) + 1; if (n) earn(n); prize = { m: model('find.' + k), t: 0 }; prize.m.castShadow = false; scene.add(prize.m); toast('find.' + k, n, T.finds[k], 3200); fox.spin = .5; if (missing.length === 1 && missing[0] === k) setTimeout(() => { earn(SETPRIZE); toast('cup', SETPRIZE, T.set(SETPRIZE), 4500); fly(hero, 20); SOUND.play('win'); hud(); save(); }, 3300); }
  else if (roll < .6) { toast('coin', 0, T.gift); rain(12); SOUND.play('coin'); }
  else if (roll < .8) { S.heat = FEVER; toast('bolt', 0, T.heat); SOUND.play('heat'); }
  else { const n = 10 + Math.floor(Math.random() * 3) * 5; earn(n); toast('gift', n); fly(g, 14); }
  hud(); save();
}
function moveSurprises(dt, working) {
  // A parcel that lies there when the last spot is cleared can still be opened.
  if (S.tut < 9) return;
  if (gift) { gift.t += dt; if (Math.hypot(gift.x - hero.x, gift.z - hero.z) < 2.1 && gift.t > .4) openGift(); else if (gift.t > 45) { world.remove(gift.m); gift = null; giftIn = 15; } }
  else if (!S.won && working && (giftIn -= dt) <= 0 && !guest) throwGift();
}
// Now and then somebody runs away with the coins. Catching them is a bonus; if they get away, nothing is lost.
let guest = null, guestIn = 55;
function moveGuest(dt) {
  if (S.won || S.tut < 9) { if (guest) { world.remove(guest.m); guest = null; } return; }
  if (!guest) {
    guestIn -= dt; if (guestIn > 0 || gift || full() || remain() < 60) return;
    let x, z, t = 0; do { const a = Math.random() * 6.28; x = hero.x + Math.sin(a) * 8; z = hero.z + Math.cos(a) * 8; } while (t++ < 30 && !(inland(x, z, .8) && clearOf(x, z, .8)));
    guest = { x, z, a: 0, t: 26, m: group(model(W.looks.guest)) }; world.add(guest.m); toast(W.looks.guest, 0, T.guest, 4000); SOUND.play('surprise'); return;
  }
  guest.t -= dt; const dx = guest.x - hero.x, dz = guest.z - hero.z, d = Math.hypot(dx, dz) || 1;
  if (d < 1.9) { const n = 10; earn(n); S.caught++; meet('g' + W.w); did('guest'); buzz(30); toast(W.looks.guest, n, T.caught(n)); SOUND.play('chest'); burst(guest.x, guest.z, [C.white, C.red, C.sun], 46, 1.2); fly(guest, 10); }
  if (d < 1.9 || guest.t <= 0) { world.remove(guest.m); guest = null; guestIn = 120 + Math.random() * 60; hud(); return; }
  // It runs from Pip a little slower than Pip can run, and turns back from the shore.
  if (d < 11) { const r = Math.hypot(guest.x, guest.z), edge = smooth((r / shore(guest.x, guest.z) - .6) * 5) * 1.6; let ux = dx / d - guest.x / (r || 1) * edge + Math.sin(clock * 1.3) * .5, uz = dz / d - guest.z / (r || 1) * edge + Math.cos(clock * 1.1) * .5; for (const b of bumps) { const bx = guest.x - b.x, bz = guest.z - b.z, q = Math.hypot(bx, bz); if (q < b.r + 1.3) { ux += bx / q * 2; uz += bz / q * 2; } } const u = Math.hypot(ux, uz) || 1, v = BOOTS[S.boots] * (guest.t > 14 ? .52 : .32); guest.x += ux / u * v * dt; guest.z += uz / u * v * dt; guest.a = Math.atan2(ux, uz); }
}
// Animals that are free walk about on clear ground, come to the fire, and say hello when Pip meets them again.
function movePet(l, dt) {
  l.wait -= dt; l.quiet -= dt; if (l.hop > 0) l.hop = Math.max(0, l.hop - dt * 1.6);
  if (l.wait <= 0) {
    l.wait = 5 + Math.random() * 6; let best = 1e9; const byFire = Math.random() < .25;
    for (let t = 0; t < 14; t++) { const a = Math.random() * 6.28, r = byFire ? 3 + Math.random() : Math.random() * 11, x = (byFire ? CAMP.x : l.x) + Math.cos(a) * r, z = (byFire ? CAMP.z : l.z) + Math.sin(a) * r; if (!inland(x, z)) continue; const d = depth(x, z) ? 60 : Math.random() * 9; if (d < best) { best = d; l.tx = x; l.tz = z; } }
  }
  const d = Math.hypot(l.tx - l.x, l.tz - l.z); l.go = d > .5; if (l.go) { l.a = l.m.rotation.y; walk(l, l.tx, l.tz, depth(l.x, l.z) ? .8 : 1.9, dt); l.m.rotation.y = l.a; }
  const near = Math.hypot(hero.x - l.x, hero.z - l.z); if (near < 2.6 && l.quiet <= 0) greet(l);
}
function greet(l) { l.quiet = 70; l.hop = 1; SOUND.voice(l.kind, .7); for (let i = 0; i < 4; i++) bit(C.pink, .08, new Vector3(l.x, ground(l.x, l.z) + 1.3, l.z), new Vector3((Math.random() - .5) * 2, 3, (Math.random() - .5) * 2), null, .8); }
const meet = k => { if (!S.met.includes(k)) S.met.push(k); };
