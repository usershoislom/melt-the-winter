// Playing: melting, parts of the island, one step of the world, one picture of it, saving and the start.
// Melting. Every tool eats into the snow in its own way: q is how near the middle, k how fast this tile goes.
// Drips take a tile here and there, a flame flickers, a gust blows a cone, waves run outwards, a rake leaves stripes.
const BITE = {
  drip: (q, i, j) => { const h = Math.sin(i * 12.9 + j * 78.2 + Math.floor(clock * 4)) * .5 + .5; return h > .5 ? 1.8 * Math.sqrt(q) : .45 * Math.sqrt(q); },
  flame: (q, i, j) => { const h = Math.sin(i * 2.3 + clock * 9) * Math.sin(j * 2.9 - clock * 7) * .3; return q < .2 + h ? .35 : 1.25; },
  gust: (q, i, j, f, s) => f < -.35 ? .15 : (1.15 + f * .5) * (Math.abs(s) < .35 + f * .7 ? 1 : .3),
  waves: (q, i, j, f, s, d) => .35 + 1.5 * Math.max(0, Math.sin(d * 9 - clock * 13)),
  glow: q => 1.15 * q ** .3,
  comb: (q, i, j, f, s) => Math.sin(s * 9) > -.35 ? 1.35 : .35,
  scoop: (q, i, j, f, s) => Math.abs(s) < .8 && f > -.5 ? 1.45 : .15,
  swirl: (q, i, j, f, s, d) => .45 + 1.3 * Math.max(0, Math.sin(Math.atan2(s, f) * 3 + d * 6 - clock * 14))
};
const thin = new Set(); let lastPop = 0;
// Takes height off one tile and says how much went.
function cut(n, k) { if (D[n] - k < .07) k = D[n]; D[n] -= k; stale[Math.floor(n / PER)] = 1; LIGHT.set(n); if (!D[n]) { B[n] = clock; zoneLeft[Z[n]]--; leftTiles--; thin.delete(n); if (coinAt.has(n)) showCoin(n, true); } else if (D[n] < .34) thin.add(n); return k; }
// Returns how much snow went away.
function melt(x, z, r, rate, dt, how, a = 0) {
  const j0 = Math.max(0, Math.floor((z - r) / ROW + (NJ - 1) / 2)), j1 = Math.min(NJ - 1, Math.ceil((z + r) / ROW + (NJ - 1) / 2)), i0 = Math.max(0, Math.floor((x - r) / WIDE + (NI - 1) / 2)), i1 = Math.min(NI - 1, Math.ceil((x + r) / WIDE + (NI - 1) / 2 + .5)), bite = BITE[how], sa = Math.sin(a), ca = Math.cos(a);
  let sum = 0, bare = 0;
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
    const n = at(i, j); if (!D[n]) continue; const dx = (PX[n] - x) / r, dz = (PZ[n] - z) / r, q = 1 - dx * dx - dz * dz; if (q <= 0) continue;
    sum += cut(n, Math.min(D[n], rate * dt * (bite ? bite(q, i, j, dx * sa + dz * ca, dx * ca - dz * sa, Math.sqrt(1 - q)) : Math.sqrt(q)))); if (!D[n]) bare++;
  }
  // One quiet pop now and then, never a stream of them.
  if (bare && how && clock - lastPop > .55) { lastPop = clock; SOUND.play(W.sound, { gain: .3 }); }
  return sum * AREA;
}
// Small mounds that are left over go by themselves.
function dryUp(dt) { for (const n of thin) if (!D[n]) thin.delete(n); else if (cut(n, .22 * dt)) { /* it shrinks */ } }

// A part that is almost clear finishes itself: the last tiles go in a wave that runs from the post.
const five = n => Math.max(5, Math.round(n / 5) * 5);
function checkZones() {
  for (let k = 0; k < spots.length; k++) if (!S.clean.includes(k) && zoneLeft[k] <= zoneFull[k] * .04) {
    S.clean.push(k); const f = flags[k], n = ZONEPRIZE; f.visible = true; f.pop = 1; earn(n); toast(SIGNS[k][0], n, T.meadow(T.signs[k], n)); SOUND.play('meadow'); buzz(40); paintPost(posts[k], 100);
    burst(f.position.x, f.position.z, [C.sun, C.red, C.white, C.blue], 44, 1.6); fly(f.position, 10); const list = []; for (let a = 0; a < TILES; a++) if (Z[a] === k && D[a]) list.push(a);
    if (list.length) sweeps.push({ list, r: 0, x: f.position.x, z: f.position.z }); hud();
  }
  return S.clean.length;
}
function runSweeps(dt) { for (const w of sweeps) { w.r += dt * 26; w.list = w.list.filter(a => { if (D[a] && Math.hypot(PX[a] - w.x, PZ[a] - w.z) < w.r) cut(a, 4 * dt); return D[a]; }); } sweeps = sweeps.filter(w => w.list.length); }
const earn = n => { S.coins += n; S.day.coins += n; };
const fly = (p, n) => { SOUND.play('coin'); for (let i = 0; i < n; i++) bit(C.gold, .19, new Vector3(p.x, ground(p.x, p.z) + 1.6, p.z), spray(), toPack, .8 + Math.random() * .5); };
const buzz = ms => { try { if (F.sound) navigator.vibrate?.(ms); } catch { /* no motor */ } };

const paidRate = () => 1 + .25 * S.house, chestPay = lock => CHESTPRIZE * (lock ? 2 : 1);
const worth = () => S.tut < 3 ? Math.max(price('tool') - S.coins, PAY[0]) : Math.max(1, Math.round((PAY[S.pack] * Math.min(1, S.fill / TANK[S.pack]) * paidRate() + mateCoins()) * SHOP.v.tune.coins / 100));

// Enough to bring to the campfire. The very last load of an island is brought there after the big cheer.
const cooks = () => S.last ? !finale || finale > 4.5 : !S.won && !finale && S.fill >= cap() * (S.tut < 3 ? 1 : .4);

// One step of the world.
const input = { x: 0, z: 0 }, keys = {};
let stick = null, bedtime = false, warned = false, boatLatch = false, elderLatch = false, jump = 0, flow = 0, campLatch = false, finale = 0, cheer = 0, view = null, meltGlow = 0, wasFull = false, moved = 0, idle = 0, roast = 0, roastIn = 0, steam = 0, blocked = 0;
function letGo() { input.x = input.z = 0; $('stick').hidden = true; stick = null; for (const k in keys) keys[k] = false; }
const toCamp = () => Math.hypot(hero.x - CAMP.x, hero.z - CAMP.z);
function step(dt) {
  if (!S.won) S.time += dt;
  let ix = input.x + (keys.ArrowRight || keys.KeyD ? 1 : 0) - (keys.ArrowLeft || keys.KeyA ? 1 : 0), iz = input.z + (keys.ArrowDown || keys.KeyS ? 1 : 0) - (keys.ArrowUp || keys.KeyW ? 1 : 0), il = Math.hypot(ix, iz);
  if (il > .08) errand = null; const led = il > .08; if (!led && errand) { const m = decor[errand.k], hx = m ? m.position.x - hero.x : 0, hz = m ? m.position.z - hero.z : 0, h = Math.hypot(hx, hz); if (!m || (errand.t += dt) > 9) errand = null; else if (h < (errand.k === 'trampoline' ? .4 : PLAY[errand.k].reach - .1)) { if (errand.k !== 'trampoline') startPlay(errand.k); errand = null; } else { ix = hx / h; iz = hz / h; il = 1; } }
  if (il > 1) { ix /= il; iz /= il; }
  if (finale > 0 && finale < 4.5) ix = iz = il = 0; stepPlay(dt, il > .08); if (play) ix = iz = il = 0;
  const stuffed = full(), sink = depth(hero.x, hero.z), sp = BOOTS[S.boots] * (1 - (stuffed ? .42 : .55) * clamp(sink / .8)) * Math.min(1, il);
  if (il > .08) {
    idle = 0; const want = Math.atan2(ix, iz); let da = want - hero.a; da = Math.atan2(Math.sin(da), Math.cos(da)); hero.a += da * Math.min(1, dt * 12);
    const u = Math.min(1, il); let nx = hero.x + ix / u * sp * dt, nz = hero.z + iz / u * sp * dt;
    for (const b of bumps) { const dx = nx - b.x, dz = nz - b.z, d = Math.hypot(dx, dz), m = b.r + .42; if (d < m && d > 0) { const side = dx * iz - dz * ix >= 0 ? 1 : -1, slide = sp * dt * .75; nx = b.x + dx / d * m - dz / d * side * slide; nz = b.z + dz / d * m + dx / d * side * slide; } }
    const r = Math.hypot(nx, nz), lim = shore(nx, nz) * .95; if (r > lim) { nx *= lim / r; nz *= lim / r; }
    moved += Math.hypot(nx - hero.x, nz - hero.z); hero.x = nx; hero.z = nz;
  } else idle += dt;
  hero.v = mix(hero.v, il > .08 ? sp : 0, Math.min(1, dt * 10));
  if (S.heat > 0) S.heat -= dt;
  // A full backpack holds nothing more: the tool rests until it is emptied at the campfire.
  const hot = S.heat > 0 ? 1.5 : 1, how = W.melts[S.tool]; let got = 0;
  if (!S.won && !stuffed) { const r = TOOL[S.tool][0], rate = TOOL[S.tool][1] * SHOP.v.tune.speed / 100, rr = r * (hot > 1 ? 1.35 : 1) * (1 + .15 * flow), ahead = how === 'gust' || how === 'scoop' ? .75 : .55; got = melt(hero.x + Math.sin(hero.a) * rr * ahead, hero.z + Math.cos(hero.a) * rr * ahead, rr, rate / W.hard * hot * (1 + .3 * flow) * (S.mill ? 1.2 : 1), dt, how, hero.a); }
  if (stuffed && sink > .3 && il > .08 && !S.won) { if ((blocked += dt) > 1.1) { blocked = -5; nudgeHome(); } } else if (blocked > 0) blocked = 0;
  // Clearing without a break warms Pip up: wider and faster.
  flow = clamp(flow + (got ? dt / 5 : -dt / 1.6));
  if (got) { S.fill = Math.min(cap(), S.fill + got); const k = Z[cellAt(hero.x + Math.sin(hero.a), hero.z + Math.cos(hero.a))]; S.by[k] = (S.by[k] || 0) + got; shower(dt, how); }
  meltGlow = mix(meltGlow, got ? 1 : 0, Math.min(1, dt * 8));
  if (full() && !wasFull) { SOUND.play('full'); buzz(30); if (S.tut < 2) S.tut = 2; if (S.tut > 2) toast('fire', 0, T.full, 2200); } wasFull = full();
  if (S.tut === 0 && moved > 2.5) S.tut = 1;
  if (!S.won) { moveMates(dt); dryUp(dt); } else moveMates(dt);
  const mv = W.mover; if (S.light && (!S.won || mv)) { const [x, z] = SITES.light, a = clock * (mv ? mv.v : .5), r = mv ? mv.r + mv.dr * Math.sin(clock * .11) : 6 + 3.5 * Math.sin(clock * .13); if (mv) { const b = builds.light, px = x + Math.sin(a) * r, pz = z + Math.cos(a) * r; b.fly.position.set(Math.sin(a) * r, 0, Math.cos(a) * r).applyAxisAngle(up, -b.rotation.y).divideScalar(1.2); b.fly.position.y = mv.y ? mv.y + Math.sin(clock) * .3 : (Math.max(0, ground(px, pz)) + depth(px, pz) * .5 - b.position.y) / 1.2; b.fly.rotation.y = mv.face ? a + 1.57 - b.rotation.y : mv.spin ? clock : 0; } if (!S.won) melt(x + Math.sin(a) * r, z + Math.cos(a) * r, 1.5, .4, dt); }
  for (const l of loot) if (l.pet && l.free) movePet(l, dt);
  // Finds
  for (const l of loot) if (!l.free) { const d = Math.hypot(hero.x - l.x, hero.z - l.z); if (d > 4) l.near = false; if ((l.kind === 'pile' ? !stuffed : depth(l.x, l.z) < .25) && d < (l.kind === 'pile' ? 2.5 : 2.1)) { if (!l.lock) take(l); else if (!l.near) { l.near = true; openJob({ chest: l }); return; } } }
  if (jump > 0) jump = Math.max(0, jump - dt * 1.5);
  for (const k in decor) { const m = decor[k], d = Math.hypot(hero.x - m.position.x, hero.z - m.position.z); if (k === 'trampoline') { if (d > 1.6) m.n = 0; else if (d < 1.1 && jump <= 0) { m.n = (m.n || 0) + 1; hero.boost = Math.min(2, 1 + m.n * .2); if (m.n % 3 === 0) fox.spin = .55; jump = 1; m.pop = .6; SOUND.play('jump', { gain: Math.max(.25, .7 - m.n * .08), rate: Math.min(1.4, 1 + m.n * .05) }); } } else if (k !== 'flowers' && k !== 'lamp' && !play && d < 1.25 && d > 0) { hero.x = m.position.x + (hero.x - m.position.x) / d * 1.25; hero.z = m.position.z + (hero.z - m.position.z) / d * 1.25; } }
  moveGuest(dt); moveSurprises(dt, got > 0); moveCoins(dt);
  for (const k in SITES) if (!S.found.includes(k) && Math.hypot(hero.x - SITES[k][0], hero.z - SITES[k][1]) < 4.6) { S.found.push(k); toast(W.looks[k], 0, T.found[k], 3200); SOUND.play('surprise'); }
  // The campfire: a task empties the backpack. Pip who rests here roasts a marshmallow and warms up.
  const c = toCamp(), home = c < 3.4; if (!home) campLatch = false;
  if (home && !campLatch && cooks()) { campLatch = true; openJob(); return; }
  roastIn -= dt; if (c < 4 && idle > 2 && roastIn <= 0 && !finale && S.tut > 2) { roast += dt; if (roast > 5) { roast = 0; roastIn = 75; if (!S.won) S.heat = Math.max(S.heat, 8); toast('bolt', 0, T.heat, 1800); SOUND.play('heat', { gain: .7 }); hud(); } } else if (idle < 2) roast = 0;
  // The grown-up fox gives tasks one after another; after closing the window Pip has to walk away first.
  if (cheer > 0 && (cheer -= dt) <= 0) { winSheet(); return; }
  if (S.won && !S.last && cheer <= 0 && (!finale || finale > 6)) { callElder(); const near = Math.hypot(hero.x - ELDER[0], hero.z - ELDER[1]); if (near > 3.6) elderLatch = false; else if (near < 2.3 && !elderLatch && elder.t > 2.6) { elderLatch = true; elder.hop = 1; SOUND.voice('elder', .7); openJob({ elder: true }); return; } }
  // The boat: a new part for a new island.
  const off = Math.hypot(hero.x - BOATX, hero.z - boatZ), pier = (S.won && !S.last || S.open) && off < 4.4; if (!pier) boatLatch = false; else if (!boatLatch && cheer <= 0 && (S.won && !S.last || off < 3 && idle > .4) && (!finale || finale > 5)) { boatLatch = true; harbour(); return; }
  // The end of the day comes at the campfire, or a little later wherever Pip is.
  const rest = remain(); if (rest < 120 && !warned) { warned = true; toast('moon', 0, T.soon, 5000); }
  if (rest <= 0 && (!finale || finale > 9) && $('veil').hidden && (home || rest < -60)) evening();
  // Milestones
  const p = left(); runSweeps(dt); const clear = S.won ? 0 : checkZones();
  if (p < .5 && !S.half) { S.half = 1; toast('sun', 0, T.half); SOUND.play('meadow'); }
  if (clear === spots.length && !sweeps.length && !S.won) { S.won = 1; S.clean = spots.map((_, k) => k); flags.forEach(f => { f.visible = true; }); finale = .001; for (let a = 0; a < TILES; a++) if (D[a]) cut(a, 9); zoneLeft.fill(0); leftTiles = 0; SOUND.play('win');
    // What the last wave has swept up flies into the backpack: there is always something to bring to the fire.
    S.last = 1; S.fill = Math.min(cap(), Math.max(S.fill, cap() * .3)); wasFull = full(); for (let i = 0; i < 26; i++) { const a = Math.random() * 6.28, d = 2 + Math.random() * 4; bit(pick(W.spark), .11, new Vector3(hero.x + Math.sin(a) * d, ground(hero.x, hero.z) + .4, hero.z + Math.cos(a) * d), new Vector3(0, 6, 0), toPack, .9 + Math.random() * .7); } save(); }
  if (finale) { const f = finale; finale += dt; if (finale < 8 && Math.floor(f * 3) !== Math.floor(finale * 3)) burst(hero.x + (Math.random() - .5) * 14, hero.z + (Math.random() - .5) * 10, [C.red, C.sun, C.blue, C.pink, C.white], 20, 4); if (f < 4.5 && finale >= 4.5 && S.last) { campLatch = false; toast('fire', 0, T.lastLoad, 3600); SOUND.play('full'); } }
}
// Pip pushes into the snow with a full backpack: the backpack and the way home show why nothing melts.
function nudgeHome() { toast(S.pack ? `pack.${W.w}.${S.pack}` : 'pack.0', 0, T.full, 2000); $('toast').insertAdjacentHTML('beforeend', icon('arrow', 's') + icon('fire')); shake($('pack')); fox.no = 1; }
// A foot has come down.
// Steps are heard only just: every second one while running. Snow crunches, bare ground is soft.
let footing = 0; function footfall(x, z, v) { if (v < .6 || ++footing % (v > 3.4 ? 2 : 1)) return; const a = cellAt(x, z); SOUND.step(D[a] > .1 ? 'crunch' : 'step', D[a] > .1 ? .13 : .16); if (D[a] > .1) for (let i = 0; i < 3; i++) bit(C.white, .035 + Math.random() * .03, new Vector3(x, standOn(x, z) + .06, z), new Vector3((Math.random() - .5) * 1.6, 1 + Math.random() * .6, (Math.random() - .5) * 1.6), null, .35); }
// What flies up while Pip works: water and steam from heat, powder from a fan, leaves, sand, star dust.
let drip = 0;
function shower(dt, how) {
  drip += dt * (13 + S.tool * 6); const r = TOOL[S.tool][0], y = ground(hero.x, hero.z);
  while (drip > 1) {
    drip--; const a = hero.a + (Math.random() - .5) * (how === 'gust' ? 1.1 : 1.7), d = r * (.5 + Math.random() * .9), x = hero.x + Math.sin(a) * d, z = hero.z + Math.cos(a) * d, col = W.spark[Math.floor(Math.random() * W.spark.length)], warm = !W.w && how !== 'gust';
    if (Math.random() < .5) bit(warm ? '#5cc8ee' : col, .05 + Math.random() * .07, new Vector3(x, y + .5, z), new Vector3((Math.random() - .5) * 3, 3.6, (Math.random() - .5) * 3), toPack);   // into the backpack
    else if (warm) { if (Math.random() < .5) bit('#7fd4f2', .045 + Math.random() * .04, new Vector3(x, y + .7, z), new Vector3((Math.random() - .5) * 2, 1.6, (Math.random() - .5) * 2), null, .55); else puff('#ffffff', .28 + S.tool * .05, x, y + .6, z, 0, 1.5 + Math.random(), 0); if (how === 'flame' && Math.random() < .25) bit('#ffa52e', .04, new Vector3(x, y + .8, z), new Vector3(0, 5, 0), null, .5); }
    else { const f = 3 + Math.random() * 4; if (W.litter) bit(col, .09, new Vector3(x, y + .5, z), new Vector3(Math.sin(a) * f, 3 + Math.random() * 2, Math.cos(a) * f), null, .9); puff(W.litter ? '#d98a4a' : W.high, .3 + S.tool * .05, x, y + .5, z, Math.sin(a) * f, .7, Math.cos(a) * f, .8); }
  }
}
function gather(n) { S.fill = Math.min(cap(), S.fill + n); }
function take(l) {
  S.got.push(l.id); l.free = true;
  if (l.kind === 'chest') { const n = chestPay(l.lock); earn(n); l.open = .01; toast('chest', n, T.chest(n)); SOUND.play('chest'); fly(l, 12); }
  else if (l.kind === 'pile') { world.remove(l.m); jump = 1; buzz(30); gather(melt(l.x, l.z, 4, 60, .1)); SOUND.play('jump'); burst(l.x, l.z, W.spark, 90, 1.4); for (let i = 0; i < 12; i++) puff(W.litter ? '#d98a4a' : W.high, .8, l.x, ground(l.x, l.z) + 1, l.z, (Math.random() - .5) * 7, 2, (Math.random() - .5) * 7); }
  else if (l.kind === 'heat') { S.heat = FEVER; world.remove(l.m); toast('bolt', 0, T.heat); SOUND.play('heat'); burst(l.x, l.z, [C.sun, '#ff8a1f', C.white]); }
  else { meet(l.kind); l.m.remove(l.m.ice); l.quiet = 70; l.hop = 1; toast('pet.' + l.kind, 0, T.free(l.kind)); SOUND.voice(l.kind); burst(l.x, l.z, W.spark, 40); }
  hud(); save();
}
// The load goes into the kettle over the fire: it boils, steams, and coins jump out of it.
const KETTLE = () => new Vector3(CAMP.x, ground(CAMP.x, CAMP.z) + 1.3, CAMP.z);
function cook(n) {
  steam = 3.2; const from = [toPack(), ...mates.filter(m => m.sit).map(m => new Vector3(m.x, m.y + .8, m.z))]; for (let i = 0; i < 26; i++) bit(W.litter ? pick(LEAF) : i % 3 ? W.high : W.low, .11, from[i % from.length], new Vector3((Math.random() - .5) * 3, 5 + Math.random() * 2, (Math.random() - .5) * 3), KETTLE, .5 + Math.random() * .5);
  setTimeout(() => { SOUND.play('sizzle', { gain: .6 }); for (let i = 0; i < Math.min(22, 6 + n); i++) bit(C.gold, .19, KETTLE(), spray(), toPack, .9 + Math.random() * .6); setTimeout(() => SOUND.play('coin'), 500); }, 750);
}
function pokeFire() { steam = Math.max(steam, .8); SOUND.play('sizzle', { gain: .45 }); const k = KETTLE(); for (let i = 0; i < 26; i++) bit(i % 3 ? '#ffa52e' : '#ffe27a', .05 + Math.random() * .04, new Vector3(k.x, k.y - .8, k.z), new Vector3((Math.random() - .5) * 4, 5 + Math.random() * 5, (Math.random() - .5) * 4), null, .9); }
// A task is solved. At the campfire and at a chest the window closes at once; the grown-up fox goes on to the next task.
function solved() {
  const { t, chest, bad } = job, first = !bad, had = learned(S).length, won = record(S, t, first, Math.min(300000, Date.now() - job.at)), n = chest ? 0 : job.elder ? elderPay() : worth();
  SOUND.play('right'); buzz(20); if (won && learned(S).length > had) S.coins += MASTER;
  // A learned skill leaves the list, and a promised reward waits in the grown-ups' area until it is given.
  if (won) { S.focus = S.focus.filter(k => k !== t.k); if (S.reward) S.owed = [...S.owed, { k: t.k, r: S.reward }].slice(-20); }
  if (job.elder) { S.jobs++; dayTask(); earn(n); const done = job.done + 1; if (won) { close(); skillWon(t.k); } else openJob({ elder: true, done }); hud(); save(); return; }
  if (chest) { S.puzzles++; dayTask(); close(); take(chest); } else {
    S.jobs++; S.work++; dayTask(); earn(n); cook(n); S.fill = 0; S.by = {}; wasFull = false; mates.forEach(m => { if (S.won) m.fill = 0; m.sum = m.fill; m.loads = 0; if (m.sit) { m.hop = 1; m.wait = 0; } }); if (S.tut < 3) S.tut = S.coins >= price('tool') && !S.tool ? 3 : 9; close(); fox.spin = .5; toast('coin', n, T.earned(n));
    if (S.last) { S.last = 0; cheer = 3; burst(CAMP.x, CAMP.z, [C.red, C.sun, C.blue, C.pink, C.white], 60, 3); }
  }
  if (won) { burst(hero.x, hero.z, [C.sun, C.red, C.white, C.blue], 60, 2); SOUND.play('win'); skillWon(t.k); }
  hud(); save();
}
function dayTask() { S.day.jobs++; if (!S.goal || S.day.goal || S.day.jobs < S.goal) return; S.day.goal = 1; earn(SHOP.prize); setTimeout(() => { if (S.day.goal) toast('cup', SHOP.prize, T.goalDone, 5000); }, 2700); }
const elderPay = () => 3 + 2 * W.w;

// Drawing one frame
const DUSK = ['#e79a78', '#7d83b8', '#ff9d5c'].map(c => new Color(c)); let dusk = 0;
const eye = new Vector3(), aim = new Vector3(); let eyeSet = false, quality = PACE.sharp, sitting = 0;
const rings = Array.from({ length: 3 }, () => glow(new THREE.TorusGeometry(1, .05, 8, 40), '#ffffff', .4)), ghosts = new Set();
function draw(dt) {
  const p = smooth(1 - left()), wide = $('app').clientWidth, H = $('app').clientHeight; ART.time.value = clock;
  const c = cellAt(hero.x, hero.z), base = G[c]; hero.y = eyeSet ? mix(hero.y, base + Math.max(0, D[c] - .45) * .9, Math.min(1, dt * 11)) : base;
  fox.position.set(hero.x, hero.y + Math.sin(jump * Math.PI) * 1.9 * (hero.boost || 1), hero.z); fox.rotation.set(0, hero.a, 0); if (jump <= 0) hero.boost = 1;
  const run = clamp(hero.v / 5), ph = clock * (7 + S.boots * 1.6), blink = clock % 3.7 < .13, rest = roast > 0; sitting = mix(sitting, rest || play && PLAY[play.k].pose?.(play.m, play.t, play).sit ? 1 : 0, Math.min(1, dt * 6));
  if (rest) hero.a = d2(hero.a, Math.atan2(CAMP.x - hero.x, CAMP.z - hero.z), dt * 5); marsh.visible = rest; if (rest) { if (marsh.parent !== fox.hand) fox.hand.add(marsh); marsh.position.set(0, .1, .1); marsh.rotation.x = -.25 + Math.sin(clock * 2) * .08; }
  if (fox.spin > 0) { fox.spin = Math.max(0, fox.spin - dt); fox.rotation.y += fox.spin * 9; } fox.lid.visible = blink; if (fox.no > 0) fox.no = Math.max(0, fox.no - dt);
  // Walking, running, jumping and greeting come from gait.js; sitting by the fire and the toys of the playground have poses of their own.
  hero.real = mix(hero.real || 0, Math.min(hero.v, Math.hypot(hero.x - (hero.px ?? hero.x), hero.z - (hero.pz ?? hero.z)) / Math.max(dt, .001)), Math.min(1, dt * 25)); hero.px = hero.x; hero.pz = hero.z;
  if (!rest && sitting < .02 && !play) { const hop = fox.spin > 0 && jump <= 0 ? Math.min(.99, fox.spin / .55) : 0; if (hop) fox.position.y += Math.sin(hop * Math.PI) * .45; gait.walk(dt, { v: hero.real, jump: jump || hop, tool: true, act: fox.act || (fox.no > 0 ? 'no' : '') }); fox.act = ''; } else { gait.stiff();
  fox.legs.forEach((l, i) => { l.rotation.x = Math.sin(ph + i * Math.PI) * .9 * run - 1.35 * sitting; }); fox.arms[0].rotation.x = -.15 + Math.sin(ph) * .7 * run; fox.body.position.y = Math.abs(Math.sin(ph)) * .13 * run + Math.sin(clock * 2.4) * .012 - .22 * sitting; fox.body.rotation.x = .1 * run; fox.tail.rotation.y = Math.sin(clock * 3 + ph * .3) * .35; fox.head.rotation.z = Math.sin(clock * 1.7) * .05; } drawPlay(dt); if (!gait.on) gait.soften(dt); drawHint();
  // A tool that rests is dim.
  const awake = full() && !S.won ? .35 : 1; fox.hand.children.forEach(m => { if (m === marsh) return; m.visible = !rest && !play; if (m.flick) m.scale.set(m.flick * awake * (1 + meltGlow * .15), m.flick * awake * (1 + Math.sin(clock * 17) * .1 + meltGlow * .45), m.flick * awake * (1 + meltGlow * .15)); if (m.twirl) m.rotation.y = clock * 9 * awake; }); fox.hand.rotation.y = !W.w ? 0 : Math.sin(clock * 11) * .5 * meltGlow;
  // The fire grows with every load of this island, and flares up under a new one.
  if (steam > 0) { steam = Math.max(0, steam - dt); if (Math.random() < dt * 9) { const k = KETTLE(); puff(W.steam, .4, k.x + (Math.random() - .5) * .3, k.y, k.z, 0, 1.6, 0, 1.4); } } const blaze = .34 * (1 + Math.min(.45, S.work * .03) + Math.min(1, steam) * .35);
  camp0.fire.scale.set(blaze * 1.1, blaze * .8 * (1 + Math.sin(clock * 13) * .12), blaze); camp0.fire.rotation.y = clock * .7; BAKE.uFire.value.setRGB(1, .42, .1).multiplyScalar((.9 + Math.sin(clock * 11) * .1 + Math.sin(clock * 17.3) * .07) * blaze * 2.3 * (1 + dusk * 1.2)); BAKE.uGrown.value = p; camp0.soup.position.y = 1.2 + (steam > 0 ? Math.sin(clock * 20) * .015 : 0);
  for (const t of pines) if (t.cap) { const d = depth(t.position.x + .9, t.position.z + .9) + depth(t.position.x - .9, t.position.z + .9); if (!d && t.cap.visible) { t.cap.scale.multiplyScalar(1 - dt * 1.8); if (t.cap.scale.x < .72) t.cap.visible = false; } }
  for (const t of plants) t.visible = t.grow > 0;
  for (const t of plants) if (t.grow < 1 && bareFor(t.position.x, t.position.z) > (W.wet ? 2.2 : .8)) { t.grow = Math.min(1, t.grow + dt * 1.3); t.scale.setScalar(Math.max(.001, t.size * t.grow * (1 + .4 * Math.sin(t.grow * Math.PI)))); }
  for (const list of [pines, plants]) for (const m of list) { const dz = m.position.z - hero.z, on = m.visible && dz > -.7 && dz < 4.2 && Math.abs(m.position.x - hero.x) < 2.1 && !finale; if (on !== !!m.ghost) { m.ghost = on; m.traverse(o => { if (o.isMesh) o.material = on ? GHOST : o.lit ? MATLIT : MAT; }); } }
  plantBeds(dt); moveAir(dt, p); sendLand(); drawCoins(); drawMates(dt); drawElder(dt);
  flags.forEach((f, i) => { if (!f.visible) return; f.cloth.rotation.y = Math.sin(clock * 3 + i) * .35; if (f.pop > 0) { f.pop = Math.max(0, f.pop - dt * 1.2); f.scale.setScalar(1 + Math.sin(f.pop * 14) * f.pop * .5); } });
  // Tiles within reach of the tool light up; rings of warm air or waves run from it.
  { const how = W.melts[S.tool], blow = how === 'gust', wave = how === 'waves', rr = TOOL[S.tool][0] * (S.heat > 0 ? 1.35 : 1) * (1 + .15 * flow), ahead = blow || how === 'scoop' ? .75 : .55; LOOK.uTool.value.set(hero.x + Math.sin(hero.a) * rr * ahead, hero.z + Math.cos(hero.a) * rr * ahead, rr, S.won ? 0 : meltGlow * (S.heat > 0 ? 1.5 : 1)); LOOK.uGlow.value.set(W.w ? '#fff0c8' : '#ff9a3c');
    rings.forEach((m, i) => { const t = (clock * (blow ? 1.7 : 1) + i / 3) % 1; m.visible = (blow || wave || S.tool === 4) && meltGlow > .1 && !S.won; if (!m.visible) return; const d = blow ? .7 + t * rr * 1.35 : rr * .55; m.position.set(hero.x + Math.sin(hero.a) * d, base + (blow ? .95 - t * .25 : .3), hero.z + Math.cos(hero.a) * d); m.rotation.set(blow ? 0 : Math.PI / 2, blow ? hero.a : 0, 0, 'YXZ'); m.scale.setScalar(blow ? .12 + t * rr * .52 : t * rr); m.material.opacity = (1 - t) * .4 * meltGlow; m.material.color.set(!W.w && !blow ? '#ffd257' : W.w === 1 ? '#fff1d6' : '#ffffff'); }); }
  if (guest) { const y = Math.abs(Math.sin(clock * 7)); guest.m.position.set(guest.x, ground(guest.x, guest.z) + depth(guest.x, guest.z) * .8 + y * .7, guest.z); guest.m.rotation.y = d2(guest.m.rotation.y, guest.a, dt * 9); guest.m.scale.set(1.15 - y * .1, 1 + y * .18, 1.15 - y * .1); }
  if (gift) { const s = smooth(gift.t * 2.5), hop = Math.abs(Math.sin(clock * 5)) * .3; gift.m.scale.set(1.5 * s * (1 - hop * .2), 1.5 * s * (1 + hop * .3), 1.5 * s * (1 - hop * .2)); gift.m.position.y = ground(gift.x, gift.z) + depth(gift.x, gift.z) + hop; gift.m.rotation.z = Math.sin(clock * 23) * .07; gift.m.rotation.y = clock; gift.m.lid.rotation.x = -.25 * hop * 3; giftBeam.visible = true; giftBeam.position.set(gift.x, gift.m.position.y + 4.6, gift.z); giftBeam.material.opacity = .24 + Math.sin(clock * 6) * .08; } else giftBeam.visible = false;
  if (prize) { prize.t += dt; prize.m.position.set(hero.x, fox.position.y + 2.9 + Math.sin(clock * 3) * .08, hero.z); prize.m.scale.setScalar(1.3 * smooth(prize.t * 3) * smooth((2.8 - prize.t) * 3)); prize.m.rotation.y = clock * 2.4; if (prize.t > 2.8) { scene.remove(prize.m); prize = null; } }
  for (const k in decor) { const m = decor[k]; if (m.pop > 0) { m.pop = Math.max(0, m.pop - dt); m.scale.set(1.1 * (1 + Math.sin(m.pop * 16) * m.pop * .22), 1.1 * (1 - Math.sin(m.pop * 16) * m.pop * .3), 1.1 * (1 + Math.sin(m.pop * 16) * m.pop * .22)); } if (m.sway) m.sway.rotation.x = m.angle ?? Math.sin(clock * 2.2) * (Math.hypot(hero.x - m.position.x, hero.z - m.position.z) < 4 ? .55 : .12); }
  boat.position.y = -.1 + Math.sin(clock * 1.4) * .08; boat.rotation.z = Math.sin(clock * 1.1) * .05; if (boat.pop > 0) { boat.pop = Math.max(0, boat.pop - dt); } boat.scale.setScalar(1.15 * (1 + Math.sin((boat.pop || 0) * 12) * (boat.pop || 0) * .2));
  for (const l of loot) { if (l.kind === 'chest' && l.open) { l.open = Math.min(3, l.open + dt); l.body.lid.rotation.x = -1.9 * smooth(l.open * 3); if (l.open > 2) l.m.scale.setScalar(Math.max(.001, 3 - l.open)); } else if (l.kind === 'heat') l.body.rotation.y = clock; if (l.pet) { const n = cellAt(l.x, l.z); l.y = mix(l.y ?? G[n], G[n] + (l.free ? Math.max(0, D[n] - .3) : 0), Math.min(1, dt * 9)); l.m.position.set(l.x, l.y + (l.free && l.go ? Math.abs(Math.sin(clock * 9 + l.id)) * .2 : 0) + Math.sin((l.hop || 0) * Math.PI) * .8, l.z); } }
  if (S.mill) builds.mill.spin.rotation[W.axis] -= dt * (W.w ? .9 : 1.6); if (S.light && !W.mover) builds.light.beam.rotation.y = clock * .5 - builds.light.rotation.y;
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
  const asp = wide / H, far = ((asp < .75 ? 22 : 16.5) + S.tool * .9) * S.zoom; let tx = hero.x, tz = hero.z, ty = hero.y, dist = far, ang = 0, pitch = mix(.5, .83, clamp((S.zoom - .3) / .7));
  if (view) { view.t -= dt; tx = view.x; tz = view.z; ty = ground(tx, tz); dist = far * .8; if (view.t <= 0) view = null; }
  if (finale && !view) { dist = far * (finale > 9 ? 1 : 1.35); ang = calm ? 0 : Math.sin(finale * .25) * .5; if (finale <= 9) pitch = .17; else ang = 0; }
  if (play && !view) { tx = play.m.position.x; tz = play.m.position.z; }
  if (lookout > .01) { dist *= 1 + lookout * .75; ty += lookout; }
  ty = Math.max(0, ty); aim.lerp(v1.set(tx, ty + 1, tz - .6 * S.zoom), eyeSet ? Math.min(1, dt * 5) : 1);
  v2.set(tx + Math.sin(ang) * Math.cos(pitch) * dist, ty + 1 + Math.sin(pitch) * dist, tz + Math.cos(ang) * Math.cos(pitch) * dist);
  eye.lerp(v2, eyeSet ? Math.min(1, dt * 5) : 1); eyeSet = true; camera.position.copy(eye); camera.lookAt(aim);
  ending.visible = finale > 0 && finale < 10; if (ending.visible) { const t = smooth(finale / 4), face = W.w === 1 || W.w === 2; ending.position.set(hero.x - Math.sin(ang) * 46, mix(-16, [13, 3, -2, 13][W.w], t), hero.z - Math.cos(ang) * 46); ending.rotation[W.w ? 'y' : 'z'] = face ? ang : clock * .2; if (ending.kites) flyKites(ending, clock); }
  sun.position.set(hero.x - 13, 24, hero.z + 10); sun.target.position.set(hero.x, 0, hero.z);
  fitScreen(wide, H); drawMini(); detail(); fillPics($('veil').hidden ? 1 : 4); renderer.render(scene, camera);
}
function fitScreen(wide, H) { if (draw.w === wide && draw.h === H && draw.q === quality) return; draw.w = wide; draw.h = H; draw.q = quality; camera.aspect = wide / H; camera.updateProjectionMatrix(); renderer.setPixelRatio(Math.min(devicePixelRatio || 1, quality)); renderer.setSize(wide, H, false); }
// Figures that are small on the screen are drawn with fewer triangles, on slow phones sooner.
let rich = [], richAt = -9, shade = false;
function detail() {
  if (clock - richAt > 2 || clock < richAt) { richAt = clock; rich = []; world.traverse(o => { if (!o.isMesh || o.isInstancedMesh) return; const g = o.rich || o.geometry; if (g.keep && g.index.count > 2700) { o.rich = g; rich.push(o); } }); }
  const near = draw.h / (2 * Math.tan(camera.fov * Math.PI / 360)) / (slowed ? 9 : 5);
  if (slowed) { for (const m of beds) if (m.geometry.index.count > 330) m.geometry = coarse(m.geometry); if (!LIGHT.on) { sun.shadow.autoUpdate = false; sun.shadow.needsUpdate = shade = !shade; } else sun.shadow.autoUpdate = true; }
  for (const o of rich) { const e = o.matrixWorld.elements, low = coarse(o.rich), k = low.cell * Math.hypot(e[0], e[1], e[2]) * near / (Math.hypot(e[12] - eye.x, e[13] - eye.y, e[14] - eye.z) || 1); if (o.geometry === low ? k > 1.12 : k < 1) o.geometry = o.geometry === low ? o.rich : low; }
}
// The arrow shows the way home with a full backpack, to a surprise, to the last snow, and at the end to the grown-up fox and the boat.
let snowGoal = null, snowAt = -9;
const last = () => ISLES.length - 1, partPrice = () => partCost(S.boat), ready = () => S.open > S.isle || S.isle < last() && S.coins >= partPrice();
const d2 = (a, b, t) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * Math.min(1, t);
function pointAt() {
  if (gift) return [gift.x, gift.z]; if (guest) return [guest.x, guest.z];
  if (remain() <= 0) return [CAMP.x, CAMP.z];
  if (S.last) return finale && finale < 4.5 ? null : [CAMP.x, CAMP.z];
  if (S.won) { if (S.isle === last()) return null; const [x, z] = ready() ? [BOATX, boatZ] : ELDER; return Math.hypot(hero.x - x, hero.z - z) > 5 ? [x, z] : null; }
  if (full()) return [CAMP.x, CAMP.z];
  const here = Z[cellAt(hero.x, hero.z)], finish = !S.clean.includes(here) && zoneDone(here) > .5;
  if (left() > .2 && !finish && S.tut > 1) return null;
  if (clock - snowAt > 1.2) { snowAt = clock; let best = 1e9; snowGoal = null; for (let a = 0; a < TILES; a++) if (D[a] && (!finish || Z[a] === here)) { const d = Math.hypot(PX[a] - hero.x, PZ[a] - hero.z); if (d < best) { best = d; snowGoal = [PX[a], PZ[a]]; } } }
  return snowGoal && Math.hypot(snowGoal[0] - hero.x, snowGoal[1] - hero.z) > (S.tut > 1 ? 3 : 1.6) ? snowGoal : null;
}

// The figures of what is around Pip now. When the connection is slow, the loading sign stays until they are there.
const standing = () => sail3.on ? ['extra', ...[0, 1, 2, 3].filter(w => w * 3 <= S.open).map(w => 'world' + w)] : ['world' + W.w, ...(S.tool || S.pack ? ['goods' + W.w] : [])];
function unveil() { MODELS.with(standing()).then(() => { $('fade').classList.remove('on'); }); }

const ofIsle = s => Object.fromEntries(Object.keys(freshIsle()).map(k => [k, s[k]]));
// The next island. Coins, clothes, boots, helpers and finds sail along; every world has its own tools, shared by its three islands.
// byBoat: the boat has just come from the sea.
function sail(i, byBoat) {
  if (i === S.isle) return; $('veil').hidden = true; $('sheet').innerHTML = ''; $('fade').classList.add('on'); SOUND.play('button');
  setTimeout(() => {
    const saves = S.saves.slice(), sets = S.sets.slice(), { pc, ...next } = S.saves[i] || {}, w = ISLES[i].w; saves[i] = null; saves[S.isle] = { ...ofIsle(state()), pc: Math.round(100 - left() * 100) }; sets[W.w] = [S.tool, S.pack];
    const [tool, pack] = sets[w] || [0, 0]; begin({ ...S, ...freshIsle(), ...next, saves, sets, tool, pack, isle: i }, byBoat); if (sail3.on) closeSea(); save(); unveil();
  }, calm ? 0 : 420);
}
// The day: minutes count only while the game is open and seen.
function newDay() { const d = dayKey(); if (S.day.d === d) return false; S.day = { d, s: 0, extra: 0, jobs: 0, coins: 0 }; if (!S.days.includes(d)) S.days.push(d); warned = false; return true; }
let touched = 0, leftAt = 0; const AWAY = 90000, DOORAFTER = 600000;
const remain = () => S.limit ? (S.limit + S.day.extra) * 60 - S.day.s : Infinity;
function tick(dt) {
  if (newDay() && bedtime) { bedtime = false; $('veil').hidden = true; $('sheet').innerHTML = ''; toast('sun', 0, T.morning, 5000); save(); }
  // The minutes belong to the child: they stand still on pause, in the windows of the grown-ups, and when nobody has touched the game for a while.
  if (stick || Object.values(keys).some(Boolean)) touched = performance.now(); const care = !$('veil').hidden && /\b(grown|setup)\b/.test($('sheet').className);
  if (!bedtime && !shut && !care && !document.hidden && $('fade').className !== 'on' && performance.now() - touched < AWAY) S.day.s += Math.min(dt, .5);
}

// Saving: one byte for every tile that was covered at the start.
const GRAIN = 90;
function packSnow() { let s = ''; for (let a = 0; a < TILES; a++) if (D0[a]) s += String.fromCharCode(D[a] ? clamp(Math.round(D[a] * GRAIN), 1, 255) : 0); return btoa(s); }
function unpackSnow(text) { const b = atob(text); let n = 0; for (let a = 0; a < TILES; a++) if (D0[a]) D[a] = n < b.length ? b.charCodeAt(n++) / GRAIN : D0[a]; }
const state = () => ({ ...S, snow: S.won ? '' : packSnow(), x: hero.x, z: hero.z });
function save() { store.set(kid().key, state()); }
// Brings a save from an earlier version to the present one. The first game had four big islands: each became the first of three.
// What was learned, found and bought stays; an unfinished island starts again; coins are worth five times more now.
function upgrade(s, age = 7) {
  if (s?.v === 2) { if (!s.lay) { s.lay = 2; for (const o of [s, ...s.saves]) if (o?.snow || o && !o.won) o.redo = 1; } if (s.lay < 4) { s.lay = 4; anew(s.isle ? s.saves[0] : s); } return s; } if (s?.v !== 1) return {}; s = { ...s };
  if (s.work === undefined && s.jobs !== undefined && !s.saves) { s.work = s.jobs; s.open = s.won; }
  if (!s.closet) { s.closet = ['scarf', 'hat', 'cape', 'pumpkin', 'helmet'].slice(0, s.look || 0); s.wear = {}; s.closet.forEach(k => { s.wear[WEAR[k][0]] = k; }); s.tut = s.jobs ? 9 : 0; }
  const n = { v: 2, lay: 4 }; for (const k of ['met', 'finds', 'closet', 'wear', 'boots', 'jobs', 'puzzles', 'caught', 'tut', 'zoom', 'own', 'reward', 'limit', 'day', 'days', 'n', 'log', 'sk', 'focus', 'goal', 'owed']) if (s[k] !== undefined) n[k] = s[k];
  for (const k in n.sk || {}) if (!MAKE[k]) delete n.sk[k]; if (n.tut > 2) n.tut = 9; n.coins = Math.ceil((s.coins || 0) / 5); n.isle = (s.isle || 0) * 3; n.open = n.boat = Math.max(0, ...[s.open || 0, s.isle || 0]) * 3; n.saves = []; n.sets = [];
  const done = i => ({ ...freshIsle(), won: 1, got: ISLES[i * 3].loot.map((_, k) => k), found: Object.keys(ISLES[i * 3].sites), [ISLES[i * 3].build]: 1, pc: 100 });
  [0, 1, 2, 3].forEach(i => { const o = i === (s.isle || 0) ? s : s.saves?.[i]; if (!o) return; n.sets[i] = [Math.min(4, o.tool || 0), Math.min(4, o.pack || 0)]; if (o.won) { if (i === (s.isle || 0)) Object.assign(n, done(i)); else n.saves[i * 3] = done(i); } });
  [n.tool, n.pack] = n.sets[s.isle || 0] || [0, 0]; n.met = (n.met || []).filter(k => /^g\d$/.test(k) || isPet(k));
  const goals = (s.goals || []).filter(k => MAKE[k]); if (goals.length && goals.join() !== (OLD_GOALS[age] || OLD_GOALS[7])) n.plan = ISLES.map(w => w.spots.map((_, k) => goals[k % goals.length])); return n;
}
// The first island changed its size twice: smaller in 2.0, as big as the others since 2.3. Things lie in other places, and there are six parts now.
// As many parts stay clear as there were, and a clear island stays clear with everything that was found.
function anew(o) {
  if (!o) return; const w = ISLES[0]; if (o.won) { o.got = w.loot.map((_, k) => k); o.clean = w.spots.map((_, k) => k); }
  else { o.clean = w.spots.map((_, k) => k).slice(0, Math.min((o.clean || []).length, w.spots.length - 1)); o.got = []; o.snow = ''; o.redo = 1; } o.coin = []; o.x = o.z = null; o.decor ||= {};
}
const OLD_GOALS = { 4: 'add10,pattern,shadow', 5: 'add10,pattern,shadow', 6: 'add10,compare,pattern,odd', 7: 'add20,sub20,row,pattern', 8: 'add100,sub20,groups,scales', 9: 'add100,sub100,times,divide,scales', 10: 'add100,sub100,times,divide,scales' };
const hello = () => { if (S.tut === 9) toast(S.won ? 'sun' : LOADSIGN[W.w], 0, S.won ? T.win : T.start, 2400); };
function begin(s, byBoat) {
  S = { ...fresh(), ...s }; S.lang = F.lang; newDay(); if (built !== S.isle) buildWorld(S.isle); thin.clear();
  // The islands of 1.5 have new outlines. In a save from before, the parts that were clear stay clear, and the others start anew.
  if (S.won) D.fill(0); else { D.set(D0); if (S.redo) { for (let a = 0; a < TILES; a++) if (S.clean.includes(Z[a])) D[a] = 0; } else if (S.snow) unpackSnow(S.snow); }
  if (S.redo) { S.redo = 0; S.x = S.z = null; } B.fill(clock - 100); count(); sweeps = []; cheer = 0; flow = 0; drops = [];
  // A part that is already clear gets its flag quietly.
  S.clean = spots.map((_, k) => k).filter(k => S.won || !zoneLeft[k]); flags.forEach((f, k) => { f.visible = S.clean.includes(k); }); posts.forEach((p, k) => paintPost(p, percent(k)));
  S.got.forEach(i => { if (LOOT[i] && isPet(LOOT[i][0])) meet(LOOT[i][0]); }); for (const k in SITES) if (S[k]) meet(k + S.isle); for (const n of coinAt.keys()) if (!D[n]) showCoin(n);
  hero.x = S.x ?? CAMP.x; hero.z = S.z ?? CAMP.z + 2.4; hero.a = 0; if (byBoat) { hero.x = BOATX * .92; hero.z = boatZ * .92 - 1.2; hero.a = Math.atan2(CAMP.x - hero.x, CAMP.z - hero.z); } play = errand = null; flutter = []; lookout = 0; finale = 0; view = null; eyeSet = false; campLatch = boatLatch = elderLatch = true; bedtime = warned = false; jump = moved = idle = roast = steam = blocked = 0; if (guest) world.remove(guest.m); if (gift) world.remove(gift.m); gift = guest = null; guestIn = 55; giftIn = 12; wasFull = full(); if (elder) { elder.f.parent?.remove(elder.f); elder = null; } if (S.won && !S.last) callElder(true);
  layLoot(); layDecor(); Object.keys(SITES).forEach(dressBuild); dressPip(); dressBoat(); callMates(); if (S.tut < 3) campLatch = !full();
  pines.forEach(t => { if (t.cap) { t.cap.visible = true; t.cap.scale.setScalar(1); } }); plants.forEach(t => { if (t.tree) { t.grow = 0; t.scale.setScalar(.001); } }); beds.forEach(m => { m.done = false; m.spots.forEach(f => { f.g = depth(f.x, f.z) ? 0 : 1; }); }); plantBeds(0, true);
  sendLand(true); labels(); picsWanted = true; const pk = S.pack ? `pack.${W.w}.${S.pack}` : 'pack.0'; if (!shots[pk]) shoot([pk]); hud(); hello();
  if (remain() <= 0) evening();
}

// Puts the step that PACE has chosen into the picture.
function lighten() {
  const l = PACE.lite, size = (l ? 1024 : 2048) / (LIGHT.on ? 2 : 1); quality = PACE.sharp; slowed = l > 0; sun.castShadow = l < 3 || LIGHT.on; snow.forEach(t => { t.castShadow = l < 2 && !LIGHT.on; });
  // With baked light only those who move throw a counted shadow, and only near Pip.
  { const c = sun.shadow.camera, r = LIGHT.on ? 10 : 21; if (c.right !== r) { Object.assign(c, { left: -r, right: r, top: r, bottom: -r }); c.updateProjectionMatrix(); } }
  if (!slowed) sun.shadow.autoUpdate = true; if (sun.shadow.mapSize.x !== size) { sun.shadow.mapSize.set(size, size); sun.shadow.map?.dispose(); sun.shadow.map = null; sun.shadow.needsUpdate = true; }
}
let pace = .016, before = 0, saved = 0, slowed = false, postTurn = 0;
function frame(now) {
  const raw = (now - before) / 1000; before = now; tick(raw);
  // Uneven frame times are evened out a little, so that running looks steady.
  pace = mix(pace, clamp(raw, .004, .05), raw > .1 ? 1 : .25); const dt = pace; clock += dt;
  if ($('veil').hidden && !sail3.on) { step(dt); hud(); if (clock - saved > 12) { saved = clock; (window.requestIdleCallback || setTimeout)(save); } }
  if (++postTurn % 15 === 0) { const k = postTurn / 15 % posts.length; paintPost(posts[k], percent(k)); }
  if (sail3.on) { if ($('veil').hidden) stepSea(dt); if (sail3.on) drawSea(dt); } else draw(dt); guide();
  // Slower phones get a lighter picture, fast ones a sharper one.
  if (now > settled && $('veil').hidden && PACE.look(raw)) lighten();
  requestAnimationFrame(frame);
}
// A tap on the fire, on an animal, a helper or the grown-up fox: each one answers.
function tapAt(x, y) {
  if (sail3.on) return tapSea(x, y); const r = $('view').getBoundingClientRect(), far = (px, py, pz) => { v1.set(px, py, pz).project(camera); return Math.hypot((v1.x + 1) / 2 * r.width + r.left - x, (1 - v1.y) / 2 * r.height + r.top - y); }, list = [{ d: far(CAMP.x, ground(CAMP.x, CAMP.z) + .9, CAMP.z), f: () => toCamp() < 3.4 && cooks() ? openJob() : pokeFire() }];
  loot.filter(l => l.pet && l.free).forEach(l => list.push({ d: far(l.x, l.y + .7, l.z), f: () => greet(l) })); mates.forEach(m => list.push({ d: far(m.x, m.y + .6, m.z), f: () => { m.hop = 1; SOUND.voice(m.k, .8); } }));
  for (const k in decor) { const m = decor[k]; list.push({ d: far(m.position.x, m.position.y + 1, m.position.z) * .8, f: () => goPlay(k) }); }
  if (elder) list.push({ d: far(elder.f.position.x, elder.f.position.y + 1.3, elder.f.position.z), f: () => { elder.hop = 1; SOUND.voice('elder', .8); } }); list.push({ d: far(hero.x, hero.y + 1, hero.z), f: () => { fox.act = 'wave'; SOUND.voice('pip', .8); } });
  const best = list.sort((a, b) => a.d - b.d)[0]; if (best.d < 52) best.f();
}
function controls() {
  const el = $('view'), fingers = new Map(); let spread = 0, down = null; const zoom = k => { S.zoom = clamp(S.zoom * k, .3, 1.5); };
  el.addEventListener('pointerdown', e => { SOUND.wake(); try { el.setPointerCapture(e.pointerId); } catch { /* a finger already gone */ } fingers.set(e.pointerId, [e.clientX, e.clientY]); if (fingers.size > 1) { letGo(); spread = 0; down = null; return; } down = { x: e.clientX, y: e.clientY, t: performance.now() }; stick = { id: e.pointerId, x: e.clientX, y: e.clientY }; $('stick').hidden = false; $('stick').style.left = e.clientX - $('app').getBoundingClientRect().left + 'px'; $('stick').style.top = e.clientY + 'px'; $('stick').firstChild.style.transform = ''; });
  el.addEventListener('pointermove', e => { if (fingers.has(e.pointerId)) fingers.set(e.pointerId, [e.clientX, e.clientY]); if (fingers.size > 1) { const [a, b] = [...fingers.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (spread) zoom(spread / d); spread = d; return; } if (!stick || e.pointerId !== stick.id) return; const dx = e.clientX - stick.x, dy = e.clientY - stick.y, d = Math.hypot(dx, dy), k = Math.min(1, d / 42); if (d > 10) down = null; input.x = d > 6 ? dx / d * k : 0; input.z = d > 6 ? dy / d * k : 0; $('stick').firstChild.style.transform = `translate(${input.x * 42}px,${input.z * 42}px)`; });
  const lift = e => { fingers.delete(e.pointerId); spread = 0; if (stick && e.pointerId === stick.id) letGo(); if (down && e.type === 'pointerup' && performance.now() - down.t < 350 && $('veil').hidden) tapAt(down.x, down.y); down = null; }; el.addEventListener('pointerup', lift); el.addEventListener('pointercancel', lift); el.addEventListener('contextmenu', e => e.preventDefault()); el.addEventListener('wheel', e => { e.preventDefault(); zoom(Math.exp(clamp(e.deltaY, -60, 60) * .003)); }, { passive: false });
  addEventListener('blur', () => { for (const k in keys) keys[k] = false; }); document.addEventListener('keyup', e => { keys[e.code] = false; });
  document.addEventListener('keydown', e => {
    if (/^(INPUT|SELECT)$/.test(e.target.tagName) && e.key !== 'Escape' && e.key !== 'Tab') return;
    if ($('veil').hidden) { if (/^(Arrow|Key[WASD])/.test(e.code) && !e.metaKey && !e.ctrlKey) { keys[e.code] = true; SOUND.wake(); e.preventDefault(); } return; }
    if (e.key === 'Escape' && document.querySelector('.x')) return close();
    if (job) { if (/^\d$/.test(e.key)) key(e.key); else if (e.key === 'Backspace') key(''); else if (e.key === 'Enter' && e.target === $('sheet')) check(); } else if (pad && /^\d$|^Backspace$/.test(e.key)) pinKey(e.key.length > 1 ? '' : e.key);
    if (e.key === 'Tab') { const f = [...$('sheet').querySelectorAll('button:not(:disabled),input,select')], a = f[0], z = f[f.length - 1]; if (!a) return; if (e.shiftKey && (document.activeElement === a || document.activeElement === $('sheet'))) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } }
  });
  $('veil').addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (b && !b.disabled) { SOUND.wake(); ACT[b.dataset.act](b.dataset, b); } });
  $('veil').addEventListener('submit', familySubmit); $('veil').addEventListener('input', familyInput); $('veil').addEventListener('change', familyInput);
  for (const [id, f] of [['mapBtn', () => map('world')], ['miniMap', () => map('world')], ['fold', () => { S.fold = !S.fold; }], ['bookBtn', () => album()], ['menuBtn', menu], ['pauseBtn', () => door(true)], ['photoBtn', () => PHOTO.snap()], ['islesBtn', () => OFFERS.open()], ['shopBtn', () => shop('gear')], ['pack', () => shop('gear')]]) $(id).onclick = () => { SOUND.wake(); if (id === 'pack' && S.tut < 9) return; SOUND.play('button'); f(); };
  for (const e of ['pointerdown', 'pointermove', 'keydown']) addEventListener(e, () => { touched = performance.now(); }, { capture: true, passive: true });
  // After ten minutes out of sight somebody else may hold the phone: the door asks who plays.
  document.addEventListener('visibilitychange', () => { if (document.hidden) { save(); leftAt = Date.now(); } else { touched = performance.now(); if (Date.now() - leftAt > DOORAFTER && $('veil').hidden && (F.kids.length > 1 || kid().code)) door(); } }); addEventListener('pagehide', save);
  // A page kept by the browser would not know what happened on the home island: it is read anew.
  addEventListener('pageshow', e => { if (e.persisted) location.reload(); });
}
// The graphics chip prepares every surface behind the loading sign, so that the first steps are smooth.
let settled = Infinity;
async function warmUp() {
  const spare = model('coin'); spare.material = GHOST; spare.scale.setScalar(.0001); scene.add(spare); [coinMesh, coinGlow, coinShade].forEach(m => { m.visible = true; });
  try { if (renderer.extensions.has('KHR_parallel_shader_compile')) await Promise.race([renderer.compileAsync(scene, camera), new Promise(r => setTimeout(r, 9000))]); else renderer.compile(scene, camera); } catch { /* it is prepared while playing */ }
  requestAnimationFrame(t => {
    before = t; draw(.016); const gl = renderer.getContext(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); scene.remove(spare); document.querySelector('#fade .bar')?.remove();   // waits for the first picture
    requestAnimationFrame(n => { before = n; frame(n); settled = n + 2500; LINK.running(); SHOP.start(); if (sail3.on) unveil(); else $('fade').classList.remove('on'); bringRest(); });
  });
}
function boot() {
  const old = store.get(FIRSTKEY); loadFamily(old?.v ? old : null); 
  if (!renderer) { S = fresh(); S.lang = F.lang; const l = SPEAK.has(F.lang) ? F.lang : 'en'; T = { ...TEXT[l], ...TEXT[l].on[0], ...FAMILY[l] }; $('fade').classList.remove('on'); sheet(`<p>${T.noGl}</p>`, '', true); return; }
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.toneMapping = THREE.CustomToneMapping; renderer.toneMappingExposure = 1; lighten(); SOUND.set(F.sound, F.sounds, F.vol);
  begin(upgrade(store.get(kid().key), kid().age)); controls(); saveF(); PHOTO.place(() => [scene, sun]);
  // Back from the home island: the boat is at sea beside it.
  shut = !!F.hi && (F.kids.length > 1 || !!kid().code);
  if (location.hash === '#sea' && (!shut || marked())) { shut = false; history.replaceState(null, '', location.pathname + location.search); if (!bedtime) { $('veil').hidden = true; openSea(-1, HOME); return warmUp(); } }
  warmUp();
  // A grown-up sets the game up once; afterwards every child comes in by the own code.
  if (!F.hi) welcome(); else if (F.meet) signedIn(); else if (!F.set && !F.later) offerSetup(); else if (shut || location.hash === '#pause') door(location.hash === '#pause'); if (location.hash === '#pause') history.replaceState(null, '', location.pathname + location.search);
}
// Everything else comes while the child is already playing: first what the shop and the next island show.
function bringRest() {
  const sounds = SOUND.packs(), next = Math.min(3, Math.floor((S.isle + 1) / 3)), packs = ['goods' + W.w, ...(F.hi ? ['extra', 'heroes'] : ['heroes', 'extra']), ...[next, 0, 1, 2, 3].flatMap(w => ['world' + w, 'goods' + w])];
  NET.later([sounds[0], () => MODELS.with([packs[0]]), ...sounds.slice(1), ...packs.slice(1).map(p => () => MODELS.with([p]))]);
}
// The page shows the loading sign (load.js) until the figures for the first picture are there.
Promise.all([NET.ready, LINK.ready, SPEAK.start()]).then(() => MODELS.with(NET.packs)).then(() => requestAnimationFrame(() => setTimeout(boot, 0)));
