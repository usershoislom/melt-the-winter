// Playing: chopping, building, sweeping, the garden and the neighbours; the clock; saving; drawing a picture.
const DAY = 24 * 3600e3, DUSTY = 20 * 3600e3;
const fresh = () => ({ v: 1, skew: 0, logs: 0, carrot: 0, gourd: 0, cut: {}, tied: false, house: 0, build: null, bow: 0, things: {}, dust: null, swept: 0, rounds: 0, beds: [null, null, null, null], planted: 0, orders: [null, null], served: 0, solved: 0, found: [] });
// The family and the child's own progress belong to the main game: this page borrows them. Coins, clothes, the boat and the minutes of the day are the same.
const keep = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } } };
const F = keep.get('melt-family'), kid = F?.kids?.find(k => k.id === F.cur) || F?.kids?.[0], MAIN = kid && keep.get(kid.key), KEY = kid && kid.key + '-home';
let S = fresh(), inside = false, ff = null, stopped = false;
const now = () => Date.now() + S.skew;
// Which house one can walk into: a new one stays closed until its bow is off.
const level = () => S.bow ? S.house - 1 : S.house;
function save() { if (gone) return; const { coins, ...own } = S; MAIN.coins = coins; keep.set(kid.key, MAIN); keep.set(KEY, { ...own, dust: S.dust && { ...S.dust, map: dustLeft ? packDust() : '' }, x: inside ? DOOR[0] : hero.x, z: inside ? DOOR[1] + 1.6 : hero.z }); }
// Pip arrives by boat, so the walk starts at the pier.
function load() { const old = keep.get(KEY); if (old?.v === 1) { const { x, z, ...rest } = old; S = { ...fresh(), ...rest }; } S.coins = MAIN.coins || 0; hero.x = START[0]; hero.z = START[1]; }

// The minutes a grown-up allows count here too. When they are over, the main game says good night.
let gone = false, warned = false, touched = 0;
const dayKey = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }, remain = () => MAIN.limit ? (MAIN.limit + (MAIN.day.extra || 0)) * 60 - MAIN.day.s : Infinity;
function tick(raw) {
  const d = dayKey(); if (MAIN.day?.d !== d) { MAIN.day = { d, s: 0, extra: 0, jobs: 0, coins: 0 }; (MAIN.days ||= []).push(d); warned = false; } if (stick || Object.values(keys).some(Boolean)) touched = performance.now(); if (performance.now() - touched < 90000) MAIN.day.s += Math.min(raw, .5);   // not while nobody touches the game
  if (remain() < 120 && !warned) { warned = true; toast('moon', T.night, 0, 5000); } if (remain() <= 0 && !gone && !busy()) go('index.html');
}
function go(page) { if (gone) return; save(); gone = true; letGo(); $('fade').classList.add('on'); setTimeout(() => { location.href = page; }, calm ? 30 : 330); }

// Chopping. Pip does it by himself near a tree; at the third blow it falls.
let swing = 0, chopAt = null, swept = 0, watering = 0, pour = null;
const plotClear = () => trees.slice(0, PLOTTREES).every(t => S.cut[t.id]);
function chop(dt) {
  if (swing > 0) { const old = swing; swing = Math.max(0, swing - dt); if (old > .2 && swing <= .2 && chopAt && treeUp(chopAt)) hit(chopAt); return; }
  let best = 2.35; chopAt = null; for (const t of trees) if (treeUp(t)) { const d = Math.hypot(t.x - hero.x, t.z - hero.z); if (d < best) { best = d; chopAt = t; } }
  if (chopAt) swing = .52;
}
function hit(t) {
  t.hits++; t.shake = .35; SOUND.play('chop', { gain: .8, rate: .92 + Math.random() * .16 }); const y = t.g.position.y; for (let i = 0; i < 7; i++) bit(i % 3 ? '#e8b97e' : t.leaf, .05 + Math.random() * .05, v1.set(t.x, y + .8, t.z), spray(.8), null, .9);
  if (!calm) for (let i = 0; i < 4; i++) bit(t.leaf, .09, v1.set(t.x + Math.random() - .5, y + 2.4, t.z + Math.random() - .5), new Vector3(Math.random() * 2 - 1, .5, Math.random() * 2 - 1), null, 1.2);
  if (t.hits < HITS) return; t.fall = .001; t.dir = Math.atan2(t.x - hero.x, t.z - hero.z) - t.g.rotation.y; SOUND.play('fall', { gain: .7 });
}
function felled(t) {
  const y = t.g.position.y; t.fall = 0; t.hits = 0; t.grown = 0; S.cut[t.id] = now(); t.stumpFor = 1.6; cloud(t.x, y + .3, t.z, 7, 1.2, '#e8dcc0'); burst(t.x, y + 1, t.z, [t.leaf, '#e8b97e'], 16);
  for (let i = 0; i < PERTREE; i++) fly('home.log', v1.set(t.x + (i % 2) - .5, y + .4, t.z + (i > 1 ? .5 : -.5)), toPack, .15 + i * .13, 1.1, () => { S.logs++; SOUND.play('pop', { gain: .5, rate: .9 + S.logs % 10 * .05 }); if (S.logs % 10 === 0) { toast('home.bundle', String(S.logs)); } hud(); save(); });
  if (t.id < PLOTTREES && plotClear()) setTimeout(() => { SOUND.play('meadow'); toast('ok', T.felled); burst(PLOT.x, base + 2, PLOT.z, [C.sun, C.red, C.blue, C.white], 40, 1.5); }, 1300);
}
function moveTrees(dt) {
  const t0 = now(); for (const t of trees) {
    if (t.shake > 0) t.shake = Math.max(0, t.shake - dt); if (t.fall) { t.fall += dt / .75; if (t.fall >= 1) felled(t); } if (t.stumpFor > 0) { t.stumpFor -= dt; }
    const at = S.cut[t.id]; if (at) { if (t.id < PLOTTREES) t.grown = 0; else { t.grown = clamp((t0 - at) / REGROW); if (t.grown >= 1) { delete S.cut[t.id]; } } }
    const show = t.stumpFor > 0; t.stump.visible = show; t.m.visible = !show && (t.grown > 0 || !at); const s = t.size * (t.grown >= 1 ? 1 : .16 + .8 * t.grown); t.m.scale.set(s, s, s); const f = t.fall ? t.fall * t.fall * 1.5 : 0, w = Math.sin(t.shake * 45) * t.shake * .22; t.m.rotation.set((f + w) * Math.cos(t.dir || 0), 0, -(f + w) * Math.sin(t.dir || 0)); if (!at && t.grown < 1) t.grown = 1;
  }
}

// Building
// The time until the house is ready, as on a clock: 7:59:30 or 0:45.
const timeLeft = () => { const s = S.build ? Math.max(0, Math.ceil((S.build.until - now()) / 1000)) : 0, two = n => String(n).padStart(2, '0'), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return (h ? `${h}:${two(m)}` : m) + ':' + two(s % 60); };
const progress = () => S.build ? clamp((now() - S.build.from) / (S.build.until - S.build.from)) : 0;
function planSheet() {
  const next = S.house + 1; if (S.build || S.bow || next > 2) return; const h = HOUSE[next], okC = S.coins >= h.coins, okL = S.logs >= h.logs;
  const need = (id, have, want, ok) => `<div class="need${ok ? ' ok' : ''}">${show(id)}<span>${have}<em>/${want}</em></span>${ok ? icon('ok') : ''}</div>`;
  sheet(`<h2>${next === 1 ? T.hut : T.upgrade}</h2><div class="plan">${pic(h.id)}<div><div class="need time">${icon(next === 1 ? 'clock' : 'moon')}<span>${next === 1 ? T.minute : T.hours}</span></div>${need('coin', S.coins, h.coins, okC)}${need('home.bundle', Math.floor(S.logs / 10), h.logs / 10, okL)}</div></div><button class="big" data-act="build"${okC && okL ? '' : ' disabled'}>${pic('home.hammer')}<span>${T.build}</span></button>`, 'planner');
}
// The first logs are counted once, the price is counted in bundles every time.
function wantBuild() {
  const next = S.house + 1, h = HOUSE[next], pay = () => ask('pay', { n: h.logs }, () => startBuild(next));
  close(); if (!S.tied) ask('bundle', { n: S.logs }, () => { S.tied = true; pay(); }); else pay();
}
function startBuild(n) {
  const h = HOUSE[n]; S.coins -= h.coins; S.logs -= h.logs; S.build = { to: n, from: now(), until: now() + h.ms }; fence.visible = false; SOUND.play('buy'); cloud(PLOT.x, base + .4, PLOT.z, 18, 4); for (let i = 0; i < 10; i++) fly('home.log', store.position.clone().setY(base + 1), () => new Vector3(PLOT.x + (i % 5) - 2, base + .4, PLOT.z + 2), i * .09, 1); hud(); save(); siteLook();
}
function siteLook() {
  const b = S.build, n = b?.to; plan.visible = !b && !S.bow && S.house < 2 && (S.house > 0 ? !S.dust : true); fence.visible = !b && !S.house; homes[1].visible = S.house === 1; homes[2].visible = S.house === 2; site.visible = !!b; builders.forEach(g => { g.visible = !!(b || S.bow); });
  if (b) { const h = HOUSE[n]; for (const m of [rising, drawing]) { m.geometry = homes[n].geometry; m.position.copy(homes[n].position); m.scale.setScalar(h.size); } drawing.visible = !S.house; const w = h.r + (n === 1 ? 1 : 1.2), s = n === 1 ? 1.15 : 1.55; scaffolds.forEach((m, i) => { m.scale.setScalar(s); const side = i < 2 ? (i ? 1 : -1) : 0; m.position.set(PLOT.x + (side ? side * w : (i === 2 ? -1 : 1) * h.r * .72), base, PLOT.z - .4 + (side ? .2 : h.r + (n === 1 ? .7 : .55))); m.rotation.y = side ? Math.PI / 2 : 0; }); }
  bow.visible = !!S.bow; if (S.bow) { const n2 = S.house; bow.scale.setScalar(n2 === 1 ? 1.9 : 2.3); bow.position.set(PLOT.x, base + (n2 === 1 ? 3.5 : 4.3), PLOT.z + (n2 === 1 ? 2.45 : 2.5)); }
}
// How far the house, or its scaffolding, reaches towards the camera.
const front = (n = S.build?.to || S.house || 1) => PLOT.z - .4 + HOUSE[n].r * (n === 1 ? .82 : .8) + (S.build ? 1.6 : .3);
const WORKAT = n => { const r = HOUSE[n].r; return [[-r - 1.9, 1.2], [-1.6, r + 1.9], [1.7, r + 1.9], [r + 1.9, .6], [r + 1.7, -1.4]]; };
function moveBuilders(dt) {
  const n = S.build?.to || S.house; if (!n || !builders[0].visible) return; const spots = WORKAT(n);
  for (const g of builders) {
    const party = !S.build; g.t += dt; const k = (Math.floor(g.t / 7) * 2 + g.i * 3) % spots.length, tx = party ? PLOT.x + (g.i ? 3.4 : -3.4) : PLOT.x + spots[k][0], tz = party ? PLOT.z + HOUSE[n].r + 2.4 : PLOT.z + spots[k][1], dx = tx - g.x, dz = tz - g.z, d = Math.hypot(dx, dz); if (!g.x && !g.z || d > 30) { g.x = tx; g.z = tz; }
    let y = 0; if (d > .15) { const v = Math.min(d, dt * 3.2); g.x += dx / d * v; g.z += dz / d * v; g.rotation.y = d2(g.rotation.y, Math.atan2(dx, dz), dt * 8); y = Math.abs(Math.sin(clock * 9)) * .16; g.hammer.rotation.x = 0; }
    else if (party) { y = Math.abs(Math.sin(clock * 5 + g.i)) * .5; g.rotation.y = d2(g.rotation.y, Math.atan2(hero.x - g.x, hero.z - g.z), dt * 5); g.hammer.rotation.x = -1; }
    else { g.rotation.y = d2(g.rotation.y, Math.atan2(PLOT.x - g.x, PLOT.z - .4 - g.z), dt * 7); const w = (clock * 1.5 + g.i * .5) % 1; g.hammer.rotation.x = w < .7 ? -1.2 * smooth(w / .7) : -1.2 + 2 * smooth((w - .7) / .16); if (w > .84 && !g.hit) { g.hit = true; const far = Math.hypot(hero.x - g.x, hero.z - g.z); g.beats = (g.beats || 0) + 1; if (far < 14 && !inside && !busy() && g.beats % 3 === 0) SOUND.play('knock', { gain: .35 * (1 - far / 16), rate: .9 + Math.random() * .2 }); const p = v1.set(g.x + Math.sin(g.rotation.y) * .9, g.position.y + .9, g.z + Math.cos(g.rotation.y) * .9); for (let i = 0; i < 4; i++) bit(i % 2 ? '#e8b97e' : '#fff0d2', .05, p, spray(.6), null, .8); if (g.beats % 4 === 0) puff('#f0e2c8', .5, p.x, p.y - .4, p.z); } if (w < .5) g.hit = false; }
    g.position.set(g.x, ground(g.x, g.z) + y, g.z);
  }
}
function built() { const n = S.build.to; S.house = n; S.build = null; S.bow = 1; cloud(PLOT.x, base + 1, PLOT.z, 26, 5); SOUND.play('surprise'); toast(HOUSE[n].id, T.ready); siteLook(); hud(); save(); }
// The child takes the bow off, and the house is theirs.
function unwrap() {
  S.bow = 0; const p = bow.position; burst(p.x, p.y, p.z, [C.red, C.sun, C.blue, C.pink, C.white], 90, 2); SOUND.play('win'); toast(HOUSE[S.house].id, T.opened, 0, 3600); S.dust = { kind: 'wood', seed: 3 + S.house, finds: null }; spinning = .6; siteLook(); save();
}
function skip() { if (!S.build || ff) return; const left = S.build.until - now(); ff = { left, all: left, t: 0, T: calm ? .8 : left > 3600e3 ? 6 : 3 }; hud(); }
function runTime(dt) { if (!ff) return; ff.t += dt; const done = ff.all * smooth(Math.min(1, ff.t / ff.T)), step = done - (ff.all - ff.left); S.skew += step; ff.left -= step; if (ff.t >= ff.T) { S.skew += Math.max(0, ff.left) + 5; ff = null; hud(); save(); } }

// The house inside
let spinning = 0, doorLatch = false, planLatch = false, stallLatch = [false, false], bedLatch = -1, boatLatch = false, picked = null, dragging = null, sleeping = 0, dim = 0;
function fade(f) { $('fade').classList.add('on'); letGo(); setTimeout(() => { f(); $('fade').classList.remove('on'); }, calm ? 30 : 330); }
function moveInto(scene) { for (const o of [fox, bitMesh, puffMesh]) scene.add(o); bits.length = puffs.length = 0; for (const f of flyers.splice(0)) { f.m.parent.remove(f.m); f.end?.(); } eyeSet = false; }
function enter() {
  const [, d] = ROOMS[level()]; inside = true; moveInto(room); shells.forEach((m, i) => { if (m) m.visible = i === level(); }); mat.position.set(0, 0, d / 2 - .45); hero.x = 0; hero.z = d / 2 - 1; hero.a = Math.PI; doorLatch = true; setupDust(); showThings(); picked = null; hud();
}
function leave() { inside = false; moveInto(isle); hero.x = DOOR[0]; hero.z = front() + 1 + (S.bow ? 3 : 0); hero.a = 0; doorLatch = true; picked = null; hud(); save(); }
// Dust comes at most once a day. The first time it is sawdust that the builders left. Something always lies under it.
const FINDS4 = ['star', 'key', 'bell', 'duck', 'acorn', 'mitten'];
function dustDue() { if (S.house && !S.dust && !S.bow && S.swept && now() - S.swept > DUSTY) { S.dust = { kind: 'dust', seed: 10 + ++S.rounds, finds: null }; siteLook(); if (inside) setupDust(); save(); } }
function setupDust() {
  const [w, d] = ROOMS[level()]; for (const f of finds.splice(0)) room.remove(f.m); if (!S.dust) { layDust(0, 0, 1); return; }
  const wood = S.dust.kind === 'wood'; DUST.uLow.value.set(wood ? '#c98f4e' : '#c4bab0'); DUST.uHigh.value.set(wood ? '#f3d596' : '#ebe5dc'); layDust(w, d, S.dust.seed, S.dust.map || null);
  const q = rnd01(S.dust.seed * 5); S.dust.finds ||= [FINDS4[S.dust.seed % FINDS4.length], 'coin', 'coin', 'coin', 'coin'].map(k => { let a; do a = Math.floor(q() * DN); while (!D0[a]); return [k, DX[a * 2], DX[a * 2 + 1]]; });
  for (const [k, x, z] of S.dust.finds) { const m = model(k === 'coin' ? 'coin' : 'find.' + k); m.position.set(x, .3, z); m.scale.setScalar(k === 'coin' ? .24 : .62); m.visible = false; room.add(m); finds.push({ k, x, z, m, t: 0 }); }
}
function clean(dt) {
  if (!S.dust) return; const x = hero.x + Math.sin(hero.a) * .55, z = hero.z + Math.cos(hero.a) * .55; DUST.uTool.value.set(x, z, .95, 1); const n = hero.v > .3 || dustLeft < 12 ? sweep(x, z, .95, 1.5, dt) : sweep(x, z, .95, .6, dt);
  swept = n ? .35 : Math.max(0, swept - dt); if (n) { if (clock - lastSweep > .7) { lastSweep = clock; SOUND.play('sweep', { gain: .55, rate: .9 + Math.random() * .25 }); } if (Math.random() < .5) puff(S.dust.kind === 'wood' ? '#f3d596' : '#ddd5c8', .28, x, .25, z, Math.sin(hero.a) * 2, .8, Math.cos(hero.a) * 2, .7); for (let i = 0; i < 2; i++) bit(S.dust.kind === 'wood' ? '#e2b46a' : '#cfc6b8', .04, v1.set(x, .2, z), new Vector3(Math.sin(hero.a) * 3 + Math.random() - .5, 2, Math.cos(hero.a) * 3 + Math.random() - .5), null, .5); }
  // The last bits go by themselves.
  if (dustLeft && dustLeft < dustFull * .05) sweep(0, 0, 30, .5, dt);
  if (!dustLeft && !finds.length) { const first = !S.swept; S.dust = null; S.swept = now(); SOUND.play('meadow'); toast('broom', T.done); burst(0, 2.2, 0, [C.white, C.sun, '#bfe6f2'], 46, 1.4); siteLook(); save(); hud(); if (first) setTimeout(() => { if (inside && !busy()) things(); }, 1800); }
}
let lastSweep = -9;
function moveFinds(dt) { for (let i = finds.length - 1; i >= 0; i--) { const f = finds[i]; f.m.visible = f.m.visible || !dustAt(f.x, f.z); f.m.rotation.y = clock * 2; if (!f.m.visible) continue; f.t += dt; f.m.position.y = .32 + Math.sin(Math.min(1, f.t * 2) * Math.PI) * .7; if (f.t > .5 && (Math.hypot(hero.x - f.x, hero.z - f.z) < 1.15 || !dustLeft && f.t > 1.2)) { room.remove(f.m); finds.splice(i, 1); S.dust.finds = S.dust.finds.filter(p => p[1] !== f.x || p[2] !== f.z); if (f.k === 'coin') { S.coins++; SOUND.play('coin', { gain: .8 }); for (let n = 0; n < 4; n++) bit(C.gold, .1, v1.set(f.x, .5, f.z), spray(.5), toPack, .7); } else { S.found.push(f.k); SOUND.play('surprise', { gain: .8 }); toast('find.' + f.k, '', 3); S.coins += 3; } hud(); save(); } } }
// Things for the house: bought once, then moved with a finger. Any place is right.
function things() {
  picked = null; sheet(`<h2>${T.furnish}</h2><div class="purse"><span class="pill">${icon('coin')}${S.coins}</span></div><div class="cards">${Object.entries(THINGS).map(([k, t]) => {
    const own = S.things[k], shut = t.big && level() < 2; return `<div class="card${own && !own.off ? ' on' : ''}${shut ? ' shut' : ''}">${pic('home.f.' + k)}<b>${T.f[k]}</b>${own ? own.off ? `<button class="price have" data-act="put" data-k="${k}">${icon('hand')}<span>${T.put}</span></button>` : `<div class="price have on">${icon('ok')}</div>` : shut ? `<div class="price have">${icon('house')}<small>${T.needHouse}</small></div>` : `<button class="price${S.coins >= t.cost ? '' : ' poor'}" style="--p:${t.cost ? Math.floor(S.coins / t.cost * 100) : 100}%" data-act="${S.coins >= t.cost ? 'get' : 'short'}" data-k="${k}" aria-label="${T.f[k]}: ${t.cost}">${t.cost ? icon('coin') + `<span>${t.cost}</span>` : icon('gift') + `<span>${T.gift}</span>`}</button>`}</div>`; }).join('')}</div>`, 'wide');
}
function putThing(k) { const [w, d] = ROOMS[level()]; let x = clamp(hero.x, -w / 2 + 1.4, w / 2 - 1.4), z = clamp(hero.z - 1.9, -d / 2 + 1.1, d / 2 - 2.2); for (let i = 0; i < 24 && ((THINGS[k].r && Math.hypot(hero.x - x, hero.z - z) < THINGS[k].r + .6) || Object.entries(S.things).some(([n, t]) => n !== k && !t.off && THINGS[n].r && THINGS[k].r && Math.hypot(t.x - x, t.z - z) < THINGS[n].r + THINGS[k].r + .2)); i++) { x = -w / 2 + 1.3 + (i % 6) * (w - 2.6) / 5; z = -d / 2 + 1.1 + Math.floor(i / 6) * (d - 3.2) / 3; } S.things[k] = { x, z, a: 0 }; showThings(); picked = k; burst(x, 1, z, [C.sun, C.white, C.pink], 20); cloud(x, .3, z, 8, .9); save(); }
function getThing(k) { const t = THINGS[k]; if (S.things[k] || S.coins < t.cost) return; S.coins -= t.cost; SOUND.play('buy'); close(); putThing(k); hud(); }
function touchThing(k) { const g = inRoom.get(k); if (!g) return; g.pop = 1; SOUND.play(k === 'toys' ? 'jump' : 'pop', { gain: .6 }); if (k === 'lamp') S.things.lamp.lit = !S.things.lamp.lit; if (k === 'bed' && !S.dust) { sleeping = 3.2; } save(); }

// The garden
function bedSheet(i) {
  sheet(`<h2>${T.plant}</h2><div class="cards seeds">${['carrot', 'gourd'].map(k => `<button class="card" data-act="seed" data-k="${k}" data-i="${i}">${pic(CROP[k].fruit)}<b>${T[k]}</b><span class="when">${icon(k === 'carrot' ? 'clock' : 'moon')}${k === 'carrot' ? T.fast : T.slow}</span></button>`).join('')}</div>`, 'seedbox');
}
function sow(i, crop) {
  const [r, c] = CROP[crop].sizes[S.planted % CROP[crop].sizes.length]; close(); ask('plant', { crop, r, c }, () => {
    S.beds[i] = { crop, r, c, at: now(), water: false }; S.planted++; const b = beds[i]; showBed(b); b.crops.children.forEach((p, n) => { fly('sprout', toPack(), () => new Vector3(b.x + p.position.x, b.g.position.y + .3, b.z + p.position.z), n * .05, 1.6); }); SOUND.play('leaves', { gain: .5 }); save(); });
}
function garden(dt) {
  let near = -1; beds.forEach(b => { showBed(b); if (Math.abs(hero.x - b.x) < 2.3 && Math.abs(hero.z - b.z) < 1.9) near = b.i; b.wet = Math.max(0, b.wet - dt); }); if (near !== bedLatch && bedLatch >= 0 && near < 0) bedLatch = -1; pour = null; if (near < 0) return;
  const s = S.beds[near], b = beds[near], k = ripeness(s);
  if (!s) { if (bedLatch !== near && hero.v < 3 && !busy()) { bedLatch = near; bedSheet(near); } }
  else if (k >= 1) { const n = s.r * s.c, id = CROP[s.crop].fruit, kind = s.crop; S.beds[near] = null; bedLatch = near; SOUND.play('leaves', { gain: .6 }); b.crops.children.forEach((p, i) => fly(id, v1.set(b.x + p.position.x, b.g.position.y + .5, b.z + p.position.z), toPack, i * .07, kind === 'gourd' ? 1.5 : .9, () => { S[kind]++; if (i % 2 === 0) SOUND.play('pop', { gain: .45, rate: .9 + i * .04 }); hud(); })); setTimeout(() => { toast(id, '+' + n); save(); }, n * 70 + 500); showBed(b); }
  else if (!s.water) { pour = b; bedLatch = near; watering += dt; if (!b.pouring) { b.pouring = true; SOUND.play('water', { gain: .5 }); } if (Math.random() < dt * 60) bit('#6fcdf2', .06, v1.set(hero.x + Math.sin(hero.a) * .9, hero.y + 1, hero.z + Math.cos(hero.a) * .9), new Vector3(Math.sin(hero.a) * 2 + Math.random() - .5, 1, Math.cos(hero.a) * 2 + Math.random() - .5), null, .7); if (watering > 1.7) { watering = 0; b.pouring = false; s.water = true; s.at -= CROP[s.crop].ms * .25; SOUND.play('right', { gain: .5 }); burst(b.x, b.g.position.y + .6, b.z, ['#6fcdf2', '#aee7ff', '#7dd06a'], 18, .7); save(); } }
  else bedLatch = near;
}

// The neighbours. An order waits as long as it has to, and nobody is upset.
function newOrder(i) {
  const open = i === 0 ? ['carrot'] : ['log', ...(S.planted > 1 ? ['carrot'] : [])]; if (S.orders.done?.gourd || S.gourd >= 2) open.push('gourd'); const kind = open[S.served % open.length], big = S.served > 5, n = kind === 'gourd' ? any(3, 6) : any(big ? 11 : 6, big ? 16 : 10), more = kind === 'gourd' ? any(1, Math.min(2, Math.max(1, S.gourd))) : any(2, big ? 7 : 5); return { kind, n, g: n - more, pay: kind === 'gourd' ? 4 + more * 2 : 2 + Math.ceil(more / 2) };
}
const neighbours = () => S.house > 0 || !!S.build;
function orderSheet(f) {
  const o = S.orders[f.i], id = GOODS[o.kind], need = o.n - o.g, head = `<div class="who">${pic('pet.' + f.k)}<div class="bubble">${pic(id)}<b>${o.n}</b></div><span class="pill">${icon('coin')}+${o.pay}</span></div>`;
  if (S[o.kind === 'log' ? 'logs' : o.kind] >= need) return ask('order', o, () => serve(f, o), head);
  sheet(`${head}<div class="slots${o.n > 10 ? ' much' : ''}">${Array.from({ length: o.n }, (_, i) => `<i class="${i < o.g ? 'on' : ''}">${i < o.g ? pic(id) : ''}</i>`).join('')}</div><div class="eq bring"><b>${T.bring}</b>${icon('play')}${pic(o.kind === 'log' ? 'tree' : 'home.bed')}</div>`, 'job');
}
function serve(f, o) {
  const need = o.n - o.g, key = o.kind === 'log' ? 'logs' : o.kind; S[key] -= need; for (let i = 0; i < need; i++) fly(GOODS[o.kind], toPack(), () => new Vector3(f.x, ground(f.x, f.z) + 1, f.z), i * .12, o.kind === 'gourd' ? 1.5 : .9); f.hop = 1.6; S.served++; S.orders[f.i] = { wait: now() + 4 * 60e3 };
  setTimeout(() => { SOUND.voice(f.k, .7); SOUND.play('coin'); S.coins += o.pay; toast('coin', '+' + o.pay); for (let i = 0; i < 12; i++) bit(C.gold, .15, v1.set(f.x, ground(f.x, f.z) + 1.5, f.z), spray(.7), toPack, .9 + Math.random() * .4); hud(); save(); }, need * 120 + 500); hud(); save();
}
function meetFolk(dt) {
  if (!neighbours()) return; folk.forEach(f => {
    let o = S.orders[f.i]; if (!o || o.wait && now() > o.wait) { o = S.orders[f.i] = newOrder(f.i); f.hop = .8; save(); } if (f.hop > 0) f.hop = Math.max(0, f.hop - dt); const d = Math.hypot(hero.x - f.x, hero.z - f.z);
    if (d > 3.4) stallLatch[f.i] = false; else if (d < 2.5 && (hero.v < 2.5 || d < 1.35) && !stallLatch[f.i] && !o.wait && !busy()) { stallLatch[f.i] = true; f.hop = .5; SOUND.voice(f.k, .5); orderSheet(f); }
  });
}

// The boat goes back to the sea with all the other islands: clearing them brings coins.
function boatSheet() { sheet(`<h2>${T.boat}</h2><div class="trip">${pic('boat')}${icon('play')}${icon('snowy')}${icon('play')}${icon('coin')}</div><button class="big" data-act="trip">${icon('play')}<span>${T.sail}</span></button>`, 'job'); }
function trip() { close(); SOUND.play('surprise'); go('index.html#sea'); }

// For trying things out. The buttons are there only when a grown-up has turned them on in the area for grown-ups; else the corner button is the sound.
let sure = false;
function menu() { sheet(`<h2>${T.test}</h2><p class="small">${T.about}</p><div class="tools">${[['hours', 'clock', T.plusHours], ['day', 'sun', T.plusDay], ['coins', 'coin', T.plusCoins], ['logs', 'home.bundle', T.plusLogs], ['sound', F.sound ? 'loud' : 'quiet', T.sound]].map(([k, i, t]) => `<button class="soft" data-act="t-${k}">${show(i)}<span>${t}</span></button>`).join('')}</div><button class="soft warn" data-act="t-restart">${icon('x')}<span>${sure ? T.sure : T.restart}</span></button>`, 'grown'); }
const jumpTime = ms => { S.skew += ms; dustDue(); save(); hud(); };
const ACT = {
  close, skip, build: wantBuild, trip, pick: d => pick(d.v), get: d => getThing(d.k), put: d => { close(); putThing(d.k); }, seed: d => sow(+d.i, d.k), short: (d, b) => { SOUND.play('wrong', { gain: .5 }); b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); },
  turn: () => { const t = S.things[picked]; if (t) { t.a += Math.PI / 4; SOUND.play('pop', { gain: .5 }); save(); } }, away: () => { const t = S.things[picked]; if (t) { t.off = true; t.lit = false; picked = null; showThings(); SOUND.play('pop', { gain: .5, rate: .8 }); save(); } },
  't-hours': () => { jumpTime(8 * 3600e3); close(); }, 't-day': () => { jumpTime(DAY); close(); }, 't-coins': () => { S.coins += 50; hud(); save(); }, 't-logs': () => { S.logs += 20; hud(); save(); },
  't-sound': () => { F.sound = !F.sound; keep.set('melt-family', F); SOUND.set(F.sound, F.sounds, F.vol); menu(); }, 't-restart': () => { if (!sure) { sure = true; menu(); return; } sure = false; S = { ...fresh(), coins: S.coins }; close(); begin(true); save(); }
};

// Touch, mouse and keys: drag anywhere to walk; in the house a finger on a thing moves the thing.
const input = { x: 0, z: 0 }, keys = {}; let stick = null; const ray = new THREE.Raycaster(), floor = new THREE.Plane(new Vector3(0, 1, 0), 0), ndc = new THREE.Vector2(), hitAt = new Vector3();
function letGo() { input.x = input.z = 0; $('stick').hidden = true; stick = null; dragging = null; for (const k in keys) keys[k] = false; }
const aimRay = e => { const r = $('view').getBoundingClientRect(); ray.setFromCamera(ndc.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), camera); };
function controls() {
  const v = $('view'); v.addEventListener('pointerdown', e => {
    SOUND.wake(); if (busy() || stick || dragging) return; v.setPointerCapture(e.pointerId);
    if (inside) { aimRay(e); const hit = ray.intersectObjects([...inRoom.values()], true)[0]; if (hit) { let o = hit.object; while (!o.k) o = o.parent; ray.ray.intersectPlane(floor, hitAt); const t = S.things[o.k]; dragging = { id: e.pointerId, k: o.k, dx: t.x - hitAt.x, dz: t.z - hitAt.z, x: e.clientX, y: e.clientY, moved: false }; return; } picked = null; }
    stick = { id: e.pointerId, x: e.clientX, y: e.clientY }; const r = v.getBoundingClientRect(); $('stick').style.left = e.clientX - r.left + 'px'; $('stick').style.top = e.clientY - r.top + 'px'; $('stick').hidden = false; $('stick').firstElementChild.style.transform = '';
  });
  v.addEventListener('pointermove', e => {
    if (dragging?.id === e.pointerId) { if (!dragging.moved && Math.hypot(e.clientX - dragging.x, e.clientY - dragging.y) < 7) return; dragging.moved = true; picked = dragging.k; aimRay(e); if (!ray.ray.intersectPlane(floor, hitAt)) return; const [w, d] = ROOMS[level()], t = S.things[dragging.k], r = Math.max(.45, THINGS[dragging.k].r * .75); t.x = clamp(hitAt.x + dragging.dx, -w / 2 + r, w / 2 - r); t.z = clamp(hitAt.z + dragging.dz, -d / 2 + r, d / 2 - 1.2); return; }
    if (stick?.id !== e.pointerId) return; let dx = e.clientX - stick.x, dy = e.clientY - stick.y; const l = Math.hypot(dx, dy), m = 46; if (l > m) { dx *= m / l; dy *= m / l; } $('stick').firstElementChild.style.transform = `translate(${dx}px,${dy}px)`; input.x = dx / m; input.z = dy / m;
  });
  const end = e => { if (dragging?.id === e.pointerId) { if (!dragging.moved) { picked = dragging.k; touchThing(dragging.k); } else { const g = inRoom.get(dragging.k); if (g) g.pop = .6; SOUND.play('pop', { gain: .5, rate: .85 }); save(); } dragging = null; } if (stick?.id === e.pointerId) { input.x = input.z = 0; stick = null; $('stick').hidden = true; } };
  v.addEventListener('pointerup', end); v.addEventListener('pointercancel', end);
  addEventListener('keydown', e => { if (e.code === 'Escape' && busy()) return close(); if (busy()) return; if (/^(Arrow|Key[WASD])/.test(e.code)) { keys[e.code] = true; if (e.code.startsWith('Arrow')) e.preventDefault(); } }); addEventListener('keyup', e => { keys[e.code] = false; }); addEventListener('blur', letGo);
  $('app').addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (!b) { if (e.target === $('veil')) close(); return; } SOUND.wake(); if (!['pick', 'short', 'get', 't-sound'].includes(b.dataset.act)) SOUND.play('button', { gain: .6 }); if (b.dataset.act !== 't-restart') sure = false; ACT[b.dataset.act]?.(b.dataset, b); });
  $('things').addEventListener('click', () => { SOUND.wake(); SOUND.play('button', { gain: .6 }); things(); }); $('menuBtn').addEventListener('click', () => { SOUND.wake(); if (F.tests) return menu(); F.sound = !F.sound; keep.set('melt-family', F); SOUND.set(F.sound, F.sounds, F.vol); labels(); });
  // Pause: the main game shows who plays and keeps this profile closed.
  $('pauseBtn').addEventListener('click', () => { SOUND.wake(); SOUND.play('button', { gain: .6 }); go('index.html#pause'); });
  for (const e of ['pointerdown', 'pointermove', 'keydown']) addEventListener(e, () => { touched = performance.now(); }, { capture: true, passive: true }); $('photoBtn').addEventListener('click', () => { SOUND.wake(); PHOTO.snap(); }); PHOTO.place(() => inside ? [room, room.sun] : [isle, isle.sun]);
  document.addEventListener('visibilitychange', () => { if (document.hidden) save(); else last = 0; }); addEventListener('pagehide', save);
}

const d2 = (a, b, t) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * Math.min(1, t);
function step(dt) {
  clock += dt; runTime(dt); if (S.build && progress() >= 1) built(); dustDue(); if (busy()) { hero.v = 0; return; }
  let ix = input.x + (keys.ArrowRight || keys.KeyD ? 1 : 0) - (keys.ArrowLeft || keys.KeyA ? 1 : 0), iz = input.z + (keys.ArrowDown || keys.KeyS ? 1 : 0) - (keys.ArrowUp || keys.KeyW ? 1 : 0), il = Math.hypot(ix, iz); if (il > 1) { ix /= il; iz /= il; il = 1; } if (il > .1) sleeping = 0;
  if (sleeping > 0) { sleeping = Math.max(0, sleeping - dt); ix = iz = il = 0; }
  const sp = (inside ? S.dust ? 3.7 : 4.4 : 5.6) * il; hero.v = mix(hero.v, il > .1 ? sp : 0, Math.min(1, dt * 10));
  if (il > .1) {
    hero.a = d2(hero.a, Math.atan2(ix, iz), dt * 12); let nx = hero.x + ix / il * sp * dt, nz = hero.z + iz / il * sp * dt;
    const solid = inside ? Object.entries(S.things).filter(([k, t]) => !t.off && THINGS[k].r && dragging?.k !== k).map(([k, t]) => ({ x: t.x, z: t.z, r: THINGS[k].r * .8 })) : [...bumps, ...trees.filter(t => t.grown > .5 || t.stumpFor > 0)];
    for (const b of solid) { const dx = nx - b.x, dz = nz - b.z, d = Math.hypot(dx, dz), m = b.r + .42; if (d < m && d > 0) { const side = dx * iz - dz * ix >= 0 ? 1 : -1, slide = sp * dt * .75; nx = b.x + dx / d * m - dz / d * side * slide; nz = b.z + dz / d * m + dx / d * side * slide; } }
    if (inside) { const [w, d] = ROOMS[level()]; nx = clamp(nx, -w / 2 + .5, w / 2 - .5); nz = clamp(nz, -d / 2 + .7, d / 2 - .1); }
    else {
      const k = outAt(nx, nz); if (k > .93) { nx *= .93 / k; nz *= .93 / k; }
      if (S.house || S.build) { const n = S.build?.to || S.house, hw = HOUSE[n].r * (n === 1 ? .98 : 1) + .3 + (S.build ? 1.2 : 0), z0 = PLOT.z - .4 - HOUSE[n].r * .85 - .3, z1 = front(n); if (Math.abs(nx - PLOT.x) < hw && nz > z0 && nz < z1) { const out = [[Math.abs(nx - PLOT.x - hw), PLOT.x + hw, nz], [Math.abs(nx - PLOT.x + hw), PLOT.x - hw, nz], [Math.abs(nz - z0), nx, z0], [Math.abs(nz - z1), nx, z1]].sort((a, b) => a[0] - b[0])[0]; nx = out[1]; nz = out[2]; } }
    }
    hero.x = nx; hero.z = nz;
  }
  if (inside) {
    clean(dt); moveFinds(dt); const d = ROOMS[level()][1], atDoor = hero.z > d / 2 - .6 && Math.abs(hero.x) < 1.1; if (!atDoor) doorLatch = false; else if (!doorLatch) { doorLatch = true; SOUND.play('button', { gain: .5 }); fade(leave); } return;
  }
  chop(dt); garden(dt); meetFolk(dt);
  if (S.bow) { if (Math.hypot(hero.x - PLOT.x, hero.z - (PLOT.z + HOUSE[S.house].r)) < 2.6) unwrap(); doorLatch = true; }
  else if (S.house) { const near = Math.abs(hero.x - PLOT.x) < 1 && hero.z > PLOT.z && hero.z < front() + .6; if (!near) doorLatch = false; else if (!doorLatch) { doorLatch = true; SOUND.play('button', { gain: .5 }); fade(enter); } }
  const p = Math.hypot(hero.x - PLAN[0], hero.z - PLAN[1]); if (p > 3.2) planLatch = false; else if (p < 2.2 && !planLatch && plan.visible && plotClear() && !flyers.length) { planLatch = true; planSheet(); }
  const b = Math.hypot(hero.x - PIER[0], hero.z - PIER[1]); if (b > 3.5) boatLatch = false; else if (b < 1.9 && !boatLatch && !busy()) { boatLatch = true; boatSheet(); }
}
// What to do next: the arrow shows one thing.
function nextGoal() {
  if (inside) return null; const nearest = list => list.reduce((b, t) => { const d = Math.hypot(t.x - hero.x, t.z - hero.z); return !b || d < b[2] ? [t.x, t.z, d] : b; }, null), n = S.house + 1, h = HOUSE[n];
  if (S.bow) return [PLOT.x, PLOT.z + 3]; if (!plotClear()) return nearest(trees.slice(0, PLOTTREES).filter(treeUp)); if (S.dust) return [PLOT.x, PLOT.z + 3]; if (!S.build && plan.visible && S.coins >= h.coins && S.logs >= h.logs) return PLAN; if (plan.visible && S.logs < h.logs) return nearest(trees.filter(treeUp)); if (plan.visible && S.coins < h.coins && !neighbours()) return [PIER[0], PIER[1]];
  if (S.build && !S.planted) return BEDS[0]; const ripe = beds.filter(b => S.beds[b.i] && ripeness(S.beds[b.i]) >= 1); if (ripe.length) return nearest(ripe);
  if (neighbours()) { const f = folk.filter(f => { const o = S.orders[f.i]; return o?.kind && S[o.kind === 'log' ? 'logs' : o.kind] >= o.n - o.g; }); if (f.length) return nearest(f); } return null;
}

// Drawing
const eye = new Vector3(), aim = new Vector3(); let eyeSet = false, quality = PACE.sharp, last = 0, night = 0;
const SKYDAY = new Color('#bfe6f2'), SKYNIGHT = new Color('#27386b'), SEADAY = new Color('#4fbcd8'), SEANIGHT = new Color('#24508f'), SUNDAY = new Color('#fff1dc'), SUNNIGHT = new Color('#8fa8ff');
function draw(dt) {
  const W = $('app').clientWidth, H = $('app').clientHeight, asp = W / H; ART.time.value = clock; hud();
  const base0 = inside ? 0 : ground(hero.x, hero.z) + (bedLatch >= 0 || beds.some(b => Math.abs(hero.x - b.x) < 1.6 && Math.abs(hero.z - b.z) < 1.15) ? (beds.some(b => Math.abs(hero.x - b.x) < 1.6 && Math.abs(hero.z - b.z) < 1.15) ? .3 : 0) : 0); hero.y = eyeSet ? mix(hero.y, base0, Math.min(1, dt * 11)) : base0;
  const run = clamp(hero.v / 5), ph = clock * 9, zz = sleeping > 0 && S.things.bed && !S.things.bed.off; fox.position.set(hero.x, hero.y, hero.z); fox.rotation.set(0, hero.a, 0);
  if (zz) { const b = S.things.bed; fox.position.set(b.x - Math.sin(b.a) * .35, .85, b.z - Math.cos(b.a) * .35); fox.rotation.set(-1.5, b.a, 0, 'YXZ'); fox.position.x += Math.sin(b.a) * .9; fox.position.z += Math.cos(b.a) * .9; } fox.lid.visible = zz || clock % 3.7 < .13;
  if (spinning > 0) { spinning = Math.max(0, spinning - dt); fox.rotation.y += spinning * 10; }
  const tool = inside ? S.dust ? 'broom' : '' : pour ? 'can' : chopAt && treeUp(chopAt) || !plotClear() || swing > 0 ? 'axe' : ''; for (const k in TOOLS) TOOLS[k].visible = k === tool && !zz; const chopK = swing > 0 ? 1 - swing / .52 : 0;
  if (swing > 0 && chopAt) fox.rotation.y = hero.a = d2(hero.a, Math.atan2(chopAt.x - hero.x, chopAt.z - hero.z), dt * 14); if (pour) fox.rotation.y = hero.a = hero.v > .5 ? hero.a : d2(hero.a, Math.atan2(pour.x - hero.x, pour.z - hero.z), dt * 8);
  const lift = chopK ? chopK < .55 ? -1.5 * smooth(chopK / .55) : -1.5 + 2.7 * smooth((chopK - .55) / .12) - 1.2 * smooth((chopK - .75) / .25) : 0; fox.hand.rotation.set(tool === 'axe' ? .35 + lift : tool === 'can' ? .55 : 0, tool === 'broom' ? Math.sin(clock * 11) * .5 * clamp(swept * 4) : 0, 0); fox.arms[1].rotation.x = -1.25 + lift * .5;
  fox.legs.forEach((l, i) => { l.rotation.x = Math.sin(ph + i * Math.PI) * .9 * run; }); fox.arms[0].rotation.x = -.15 + Math.sin(ph) * .7 * run; fox.body.position.y = Math.abs(Math.sin(ph)) * .13 * run + Math.sin(clock * 2.4) * .012; fox.body.rotation.x = .1 * run; fox.tail.rotation.y = Math.sin(clock * 3 + ph * .3) * .35; fox.head.rotation.z = Math.sin(clock * 1.7) * .05;
  if (inside) drawRoom(dt); else drawIsle(dt); moveBits(dt); moveFlyers(dt);
  // Camera
  const tall = asp < .75, pitch = inside ? tall ? .92 : .72 : .8; let tx = hero.x, ty = hero.y + 1, tz = hero.z - .6, dist = asp < .75 ? 22 : 17;
  if (inside) { const [w, d] = ROOMS[level()], fit = (w + 1) / (.768 * asp); dist = clamp(fit, 11.5, asp < .75 ? 17.5 : 18); const loose = clamp(1 - dist / fit); tx = hero.x * loose; ty = .9; tz = mix(-.2, hero.z * .5, .35) + (tall ? .5 : -.2); }
  else if (S.build && ff) { const k = Math.min(1, ff.t * 1.5, (ff.T - ff.t) * 1.5 + .2); tx = mix(tx, PLOT.x, k); tz = mix(tz, PLOT.z + 1.5, k); ty = mix(ty, base + 2, k); dist *= mix(1, 1.05, k); }
  aim.lerp(v1.set(tx, ty, tz), eyeSet ? Math.min(1, dt * 5) : 1); eye.lerp(v2.set(tx, ty + Math.sin(pitch) * dist, tz + Math.cos(pitch) * dist), eyeSet ? Math.min(1, dt * 5) : 1); eyeSet = true; camera.position.copy(eye); camera.lookAt(aim);
  if (draw.w !== W || draw.h !== H || draw.q !== quality) { draw.w = W; draw.h = H; draw.q = quality; camera.aspect = asp; camera.updateProjectionMatrix(); renderer.setPixelRatio(Math.min(devicePixelRatio || 1, quality)); renderer.setSize(W, H, false); }
  camera.updateMatrixWorld(); signs(); moveTags(W, H); fillPics(busy() ? 4 : 1); renderer.render(inside ? room : isle, camera);
}
function drawIsle(dt) {
  night = mix(night, ff && ff.all > 3600e3 ? Math.sin(Math.min(1, ff.t / ff.T) * Math.PI) : 0, Math.min(1, dt * 6)); isle.background.copy(SKYDAY).lerp(SKYNIGHT, night); isle.fog.color.copy(isle.background); sea.material.color.copy(SEADAY).lerp(SEANIGHT, night); isle.sun.color.copy(SUNDAY).lerp(SUNNIGHT, night); isle.sun.intensity = mix(2.5, .8, night); isle.hemi.intensity = mix(1.65, .7, night);
  const turn = ff ? (ff.t / ff.T - .5) * 1.4 : 0, cx = ff ? PLOT.x : hero.x, cz = ff ? PLOT.z : hero.z; isle.sun.position.set(cx - 13 + turn * 16, 24, cz + 10); isle.sun.target.position.set(cx, 0, cz);
  moveTrees(dt); fillStore(); moveBuilders(dt); folk.forEach(f => { f.m.visible = true; f.m.position.y = ground(f.x, f.z) + Math.abs(Math.sin(f.hop * 8)) * .4 * Math.min(1, f.hop) + Math.sin(clock * 2 + f.i) * .015; const near = Math.hypot(hero.x - f.x, hero.z - f.z) < 7; f.m.rotation.y = d2(f.m.rotation.y, near ? Math.atan2(hero.x - f.x, hero.z - f.z) : f.a, dt * 4); });
  if (S.build) { const h = HOUSE[S.build.to], y = homes[S.build.to].position.y - .1 + h.high * (.05 + .95 * progress()); cutTop.constant = y; cutLow.constant = -y; if (ff && Math.random() < dt * 14) { const a = Math.random() * 6.28; puff('#f3e4c8', .6, PLOT.x + Math.sin(a) * h.r, y - .2, PLOT.z - .4 + Math.cos(a) * h.r, Math.sin(a) * 2, .8, Math.cos(a) * 2); bit(Math.random() < .5 ? '#e8b97e' : '#ffd34a', .08, v1.set(PLOT.x + Math.sin(a) * h.r, y, PLOT.z + Math.cos(a) * h.r), spray(.9)); } }
  if (S.bow) bow.rotation.z = Math.sin(clock * 3) * .06; boat.position.y = -.1 + Math.sin(clock * 1.4) * .08; boat.rotation.z = Math.sin(clock * 1.1) * .05;
  // Trees between Pip and the camera become see-through.
  for (const t of trees) { const dz = t.z - hero.z, on = t.grown > .4 && dz > .6 && dz < 4.6 && Math.abs(t.x - hero.x) < 1.9; if (on !== !!t.ghost) { t.ghost = on; t.m.material = on ? GHOST : MAT; }
    const far = Math.hypot(t.x - hero.x, t.z - hero.z) > 13; if (far !== !!t.far) { t.far = far; t.m.geometry = far ? coarse(t.rich) : t.rich; } }
  const goal = ff || busy() ? null : nextGoal(), far = goal && Math.hypot(goal[0] - hero.x, goal[1] - hero.z) > 3.4; arrow.visible = !!far; if (far) { arrow.position.set(hero.x, hero.y + 2.9 + Math.sin(clock * 5) * .1, hero.z); arrow.rotation.y = Math.atan2(goal[0] - hero.x, goal[1] - hero.z); }
}
function drawRoom(dt) {
  const lit = S.things.lamp && !S.things.lamp.off && S.things.lamp.lit; dim = mix(dim, lit || sleeping > 0 ? 1 : 0, Math.min(1, dt * 4)); room.sun.intensity = mix(2.3, .9, dim); room.hemi.intensity = mix(1.75, 1, dim); room.sun.position.set(-7, 15, 9); room.sun.target.position.set(0, 0, 0); shine.visible = !!lit; if (lit) shine.position.set(S.things.lamp.x, .07, S.things.lamp.z);
  for (const [k, g] of inRoom) { const t = S.things[k], up0 = dragging?.k === k && dragging.moved ? .22 : 0; if (g.pop > 0) g.pop = Math.max(0, g.pop - dt * 1.6); const s = 1.12 * (1 + Math.sin(g.pop * 14) * g.pop * .1); g.scale.set(s, 1.12 * 1.12 / s, s); g.position.set(t.x, mix(g.position.y, up0, Math.min(1, dt * 14)), t.z); g.rotation.y = d2(g.rotation.y, t.a, dt * 12); }
  const p = picked && S.things[picked]; chosen.visible = !!p; if (p) { const r = Math.max(.6, THINGS[picked].r || 1.5); chosen.position.set(p.x, .06, p.z); chosen.scale.setScalar(r * 1.12); }
  if (sleeping > 0 && Math.random() < dt * 2) puff('#ffffff', .12, fox.position.x, 1.5, fox.position.z, .4, 1, 0, 1.4);
}
// Signs over beds, neighbours, the plot and the house
function signs() {
  const out = !inside && !ff && !busy(); beds.forEach(b => { const s = S.beds[b.i], k = ripeness(s), y = b.g.position.y; tag('bed' + b.i, out && s && (k >= 1 || !s.water || k < 1), !s ? '' : k >= 1 ? show(CROP[s.crop].fruit) + icon('hand', 's') : !s.water ? icon('drop') : `<svg class="ringy" viewBox="0 0 40 40"><circle cx="20" cy="20" r="16"/><circle class="v" cx="20" cy="20" r="16" pathLength="100" stroke-dasharray="${Math.round(k * 100)} 100" transform="rotate(-90 20 20)"/></svg>${show(CROP[s.crop].fruit, 'in')}`, b.x, y + 1.5, b.z, k >= 1 ? 'ripe' : ''); });
  folk.forEach(f => { const o = S.orders[f.i]; tag('folk' + f.i, out && neighbours() && o?.kind, o?.kind ? `${show(GOODS[o.kind])}<b>${o.n - o.g}</b>` : '', f.x, ground(f.x, f.z) + 2.5, f.z); });
  tag('plan', out && plan.visible && plotClear() && !S.build, `${icon('house')}${icon('plus', 's')}`, PLAN[0], base + 2.9, PLAN[1]); tag('home', out && S.dust && S.house && !S.bow, show('broom'), PLOT.x, base + (S.house === 1 ? 4 : 5), front()); tag('bow', out && !!S.bow, icon('hand'), PLOT.x, base + (S.house === 1 ? 5.4 : 6.6), PLOT.z + 2.4, 'ripe');
  tag('left', out && !!S.build, S.build ? `${icon('clock')}<span class="left">${timeLeft()}</span>` : '', PLOT.x + 2.2, base + 4, PLOT.z + 3.4);
  tag('boat', out, `${icon('snowy')}${icon('coin', 's')}`, boat.position.x, 3.6, boat.position.z);
  const t = picked && S.things[picked]; tag('thing', inside && t && !busy() && !dragging, t ? `<button data-act="turn" aria-label="${T.turn}">${icon('turn')}</button><button data-act="away" aria-label="${T.away}">${icon('away')}</button>` : '', t?.x, 2.5, t?.z, 'tools2');
}

function lighten() { const l = PACE.lite; quality = PACE.sharp; for (const s of [isle, room]) { const size = s === room || l ? 1024 : 2048; s.sun.castShadow = l < 3; if (s.sun.shadow.mapSize.x !== size) { s.sun.shadow.mapSize.set(size, size); s.sun.shadow.map?.dispose(); s.sun.shadow.map = null; } } }
function frame(t) {
  requestAnimationFrame(frame); if (stopped || document.hidden) return; const raw = last ? (t - last) / 1000 : .016; last = t; const dt = Math.min(.05, raw); tick(raw);
  // On a slow phone the picture becomes a little lighter instead of jerky.
  if (clock > 3 && !busy() && !ff && PACE.look(raw)) lighten();
  step(dt); draw(dt);
}
function begin(anew) {
  if (inside) { inside = false; moveInto(isle); } if (anew) { hero.x = START[0]; hero.z = START[1]; hero.a = Math.PI; } trees.forEach(t => { t.hits = t.fall = 0; t.grown = S.cut[t.id] ? 0 : 1; t.stumpFor = 0; }); ff = null; picked = null; doorLatch = planLatch = boatLatch = true; stored = -1; bedLatch = -1; eyeSet = false; showThings(); siteLook(); labels(); SOUND.set(F.sound, F.sounds, F.vol);
}
// A page kept by the browser would show old coins: it is read anew.
addEventListener('pageshow', e => { if (e.persisted) location.reload(); });
// Only from the main game, where the child came in by the own code.
const allowed = () => { try { return !(F.kids.length > 1 || kid.code) || sessionStorage.getItem('melt-in') === String(kid.id); } catch { return true; } };
if (!renderer || !MAIN || !allowed()) { location.replace('index.html'); } else Promise.all([NET.ready, SPEAK.start()]).then(() => MODELS.with(NET.packs)).then(() => {
  load(); fox.become(MAIN.hero); dress(fox, MAIN.wear || {}, MAIN.boots || 0); ['oars', 'sail', 'wheel', 'lamp', 'flags', 'roof', 'anchor', 'scope', 'rockets', 'radar', 'wings'].slice(0, MAIN.boat || 0).forEach(k => boat.add(model('boat.' + k))); begin(); lighten(); controls(); document.querySelector('#fade .bar')?.remove(); $('fade').classList.remove('on'); setInterval(save, 15000); requestAnimationFrame(frame);
  const sounds = SOUND.packs(); NET.later([...sounds.slice(0, 2), () => MODELS.with(['extra']), ...sounds.slice(2)]);
});
