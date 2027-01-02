// The sea between the islands, seen from above. The child steers the boat with a finger; every island shows its own outline, which parts
// are clear, its stars or its percent. Touching an open island lands there. A tap on an island sends the boat to it by itself.
// Three islands in a row are one world; rows run left to right and back again, so that the next island is always the nearest one.
const MINI = .25, PLOTS = ISLES.map((w, i) => { const row = Math.floor(i / 3), col = row % 2 ? 2 - i % 3 : i % 3, r = rnd01(i * 31 + 5); return [(col - 1) * 33 + (r() - .5) * 5, (row - 1.5) * 32 + (r() - .5) * 4 + (col === 1 ? 2.5 : -1.5)]; });
// Pip's own island with the house and the garden lies between the first four. It is a page of its own (home.html), open from the start.
const HOME = ISLES.length, HOMEISLE = { wide: 22, shore: a => 19.6 + 1.5 * Math.sin(a * 2 + .6) + Math.sin(a * 3 + 2) }, isleAt = i => ISLES[i] || HOMEISLE; PLOTS.push([-16.5, -36.3]);
const SEAX = 56, SEAZ = 70, SEACOLOR = [['#5fb6dc', '#ffffff'], ['#3fa3cf', '#ffe2b8'], ['#1fb9c4', '#fff3cf'], ['#5a52c4', '#d9ccff']].map(c => c.map(v => new Color(v)));
const canLand = i => i === HOME ? SHOP.home : i === S.isle || i <= S.open && owned(i), stateOf = i => i === S.isle ? S : S.saves[i];
// Percent of an island, for the maps.
const isleDone = i => { const s = stateOf(i); return !s ? 0 : s.won ? 100 : i === S.isle ? Math.floor((1 - left()) * 100) : Math.min(99, s.pc || 0); };
// How far a point of the sea is from the shore of an island; below zero is land.
const offShore = (i, x, z) => { const dx = x - PLOTS[i][0], dz = z - PLOTS[i][1]; return Math.hypot(dx, dz) - isleAt(i).shore(Math.atan2(dz, dx)) * MINI; };
// The colour of a point of an island, given in metres from its middle: covered, clear, beach, or nothing.
const GROUND = {};
function groundAt(i, x, z, out) {
  if (i === HOME) { const k = Math.hypot(x, z) / HOMEISLE.shore(Math.atan2(z, x)); if (k > 1.05) return 0; if (k > .88) out.set('#f2dba4'); else if (Math.abs(x - 11) < 5 && Math.abs(z - 4) < 4) out.set('#8a5f41'); else out.set(Math.sin(x * .4) * Math.cos(z * .4) > 0 ? '#7cc25a' : '#6db651'); return k > .88 ? 1 : 2; }
  const w = ISLES[i], c = GROUND[i] ||= { grass: new Color(w.grass[0]), grass2: new Color(w.grass[2]), sand: new Color(w.seaside), cover: new Color(w.high || '#e07a2a'), low: new Color(w.low || '#a8522a'), pond: new Color(w.w === 3 ? '#7c6cf0' : '#2ea9cf') };
  const k = Math.hypot(x, z) / w.shore(Math.atan2(z, x)); if (k > 1.05) return 0; if (k > .91) { out.copy(c.sand); return 1; }
  const s = stateOf(i); let covered = !s?.won; if (covered && i === S.isle) covered = D[cellAt(x, z)] > 0; else if (covered && s) { let best = 1e9, n = 0; w.spots.forEach((p, q) => { const d = (x - p[0]) ** 2 + (z - p[1]) ** 2; if (d < best) { best = d; n = q; } }); covered = !s.clean.includes(n); }
  if (covered) { out.copy(c.cover).lerp(c.low, .16 + .16 * Math.sin(x * .55 + z * .3) * Math.cos(z * .5)).lerp(c.grass, .3); return 3; }
  if (w.pond && Math.hypot(x - w.pond[0], z - w.pond[1]) < w.pond[2]) out.copy(c.pond); else out.copy(c.grass).lerp(c.grass2, .5 + .5 * Math.sin(x * .3) * Math.cos(z * .27)); return 2;
}

// What hides an island that is not clear yet: snowfall, leaves in the wind, blowing sand, star dust. The colour of its ground shows through.
const VEIL = [['#ffffff', '#cfe4f5'], ['#f6b36a', '#d9682a'], ['#ffe9b8', '#e6b566'], ['#dccfff', '#8f7ad8']], hiding = i => i === HOME ? 0 : !canLand(i) ? 1 : stateOf(i)?.won ? 0 : .3 + .4 * (1 - isleDone(i) / 100);
const veilTint = (i, k = .3) => new Color(VEIL[ISLES[i].w][0]).lerp(new Color(ISLES[i].ground), k);

const ocean = new THREE.Scene(), seaEye = new Vector3(), seaAim = new Vector3(), tint = new Color();
const sail3 = { on: false, x: 0, z: 0, a: 0, v: 0, t: 0, goal: -1, from: 0, left: false, land: -1, landT: 0, moved: 0, knock: 0 };
// Islands are far away: simpler figures are enough.
const thinner = props => props.traverse(o => { if (o.isMesh && o.geometry.keep && o.geometry.index.count > 2400) o.geometry = coarse(o.geometry); });
MODELS.onpack(() => minis.forEach(m => thinner(m.props)));
let weather = [], fall, raft, minis = [], ripples, fishes = [], ducks = [], waterMat, seaArrow, seaWorld = null;
ocean.background = new Color(); { const s = new THREE.DirectionalLight('#fff1dc', 2.5); s.position.set(-9, 20, 12); ocean.add(new THREE.HemisphereLight('#eaf6ff', '#9fc4d6', 1.6), s); }
// One island as a small model: its outline, covered parts higher than clear ones, a few trees, the building, a flag when it is done.
function makeMini(i) {
  const w = isleAt(i), g = new THREE.Group(), p = [], c = [], ix = [], AN = 120, RN = 22, open = canLand(i), s = stateOf(i), col = new Color(), high = (x, z) => { const k = groundAt(i, x, z, col); return k === 3 ? .95 : k === 2 ? .55 : k ? .16 : -.5; };
  for (let r = 0; r <= RN; r++) for (let a = 0; a < AN; a++) { const an = a / AN * 6.28319, q = w.shore(an > Math.PI ? an - 6.28319 : an) * (r === RN ? 1.09 : r / RN * 1.045), x = Math.cos(an) * q, z = Math.sin(an) * q, y = r === RN ? -.6 : high(x, z); if (r === RN) col.set(w.seaside).multiplyScalar(.7); p.push(x * MINI, y, z * MINI); c.push(col.r, col.g, col.b); }
  for (let r = 0; r < RN; r++) for (let a = 0; a < AN; a++) { const b = (a + 1) % AN, n = r * AN; ix.push(n + a, n + b, n + a + AN, n + b, n + b + AN, n + a + AN); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); geo.setIndex(ix); geo.computeVertexNormals(); g.add(new THREE.Mesh(geo, PAINT));
  const props = g.props = new THREE.Group(), put = (m, x, z, k) => { m.position.set(x * MINI, high(x, z) - .04, z * MINI); m.scale.setScalar(k); props.add(m); return m; }, q = rnd01(i * 17 + 3);
  if (i === HOME) {
    const own = store.get(kid().key + '-home'); if (own?.house) { const b = put(model('house'), 0, -5, own.house > 1 ? 1.5 : 1.05); b.rotation.y = .15; } for (const [n, x, z] of [[0, -11, -4], [1, -8, -12], [2, 9, -10], [3, -12, 6], ...(own?.house ? [] : [[4, 0, -6], [5, 4, -3]])]) put(WORLDS[0].make?.tree?.(n) || model('tree', '#5fb84a'), x, z, .8 + q() * .2);
    g.add(props); g.position.set(PLOTS[i][0], 0, PLOTS[i][1]); return g;
  }
  for (let n = 0; n < 9; n++) { const a = n * .7 + q(), d = w.shore(Math.atan2(Math.sin(a), Math.cos(a))) * (.45 + q() * .34), x = Math.cos(a) * d, z = Math.sin(a) * d, st = w.sites[w.build]; if (Math.hypot(x - st[0], z - st[1]) < 8 || Math.hypot(x - CAMP.x, z - CAMP.z) < 6 || w.pond && Math.hypot(x - w.pond[0], z - w.pond[1]) < 6) continue; const m = put(groundAt(i, x, z, col) === 3 || n % 2 ? w.make.stand(n) : w.make.tree(n), x, z, .72 + q() * .25); if (m.cap) m.cap.visible = groundAt(i, x, z, col) === 3 && !w.w; }
  if (open && s) { const k = w.build, [x, z, r] = w.sites[k]; if (s.found?.includes(k)) { const b = put(w.make[k](), x, z, .95); b.rotation.y = r; if (!s[k]) b.traverse(o => { if (o.isMesh && o.material === MAT) o.material = GREY; }); if (b.beam) b.beam.visible = false; } put(camp(w.w), CAMP.x, CAMP.z, .55); }
  if (s?.won) { g.flag = put(makeFlag(), 0, -4, 1.5); }
  thinner(props);
  // An island that cannot be reached yet hides in a cloud of its own weather.
  if (!open) { const white = new THREE.MeshLambertMaterial({ color: veilTint(i, .34), emissive: veilTint(i, .34), emissiveIntensity: .32 }), cloud = g.cloud = new THREE.Group(); for (let n = 0; n < 34; n++) { const a = n * 2.4, k = Math.sqrt(n / 34), d = k * w.shore(Math.atan2(Math.sin(a), Math.cos(a))) * MINI * .92, m = new THREE.Mesh(ball, white), s = (1.25 + q() * .9) * (1.25 - k * .4); m.position.set(Math.cos(a) * d, 1.7 + (1 - k) * 1.1 + q() * .5, Math.sin(a) * d); m.scale.set(s * 1.15, s * .72, s); m.at = m.position.y; cloud.add(m); } g.add(cloud); }
  g.add(props); g.position.set(PLOTS[i][0], 0, PLOTS[i][1]); return g;
}
function openSea(goal = -1, from = S.isle) {
  if (seaWorld) closeSea(); seaWorld = new THREE.Group(); ocean.add(seaWorld); const o = sail3, i = from, a = i === HOME ? Math.atan2(PLOTS[S.isle][1] - PLOTS[i][1], PLOTS[S.isle][0] - PLOTS[i][0]) : Math.atan2(boatZ, BOATX), r = isleAt(i).shore(a) * MINI + 3;
  Object.assign(o, { on: true, x: PLOTS[i][0] + Math.cos(a) * r, z: PLOTS[i][1] + Math.sin(a) * r, a: 1.1, v: 0, t: 0, goal, from: i, left: false, land: -1, landT: 0, moved: goal < 0 ? 0 : 9, knock: 0 });
  if (!waterMat) waterMat = grounded(new THREE.MeshStandardMaterial({ color: '#3fa3cf', roughness: .35 }), ['', ''], ['', 'float w1=noise2(vW.xz*.22+uTime*.1),w2=noise2(vW.xz*.9-uTime*.22),w3=noise2(vW.xz*2.1+uTime*.3);vec2 wp=mat2(.8,-.6,.6,.8)*vW.xz+vec2(w2,w1)*2.6;float net=smoothstep(.045,.0,abs(noise2(wp*.55+uTime*.1)-.5))*smoothstep(.45,.8,noise2(wp*.16+3.));diffuseColor.rgb*=.92+.14*w1+.08*(w2-.5);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.),net*.13);'], { normal_fragment_maps: 'normal=normalize(normal+(viewMatrix*vec4((w2-.5)*.3,0.,(w3-.5)*.3,0.)).xyz);' });
  const water = new THREE.Mesh(new THREE.PlaneGeometry(420, 420).rotateX(-Math.PI / 2), waterMat); water.position.y = -.2; seaWorld.add(water);
  minis = PLOTS.map((_, n) => makeMini(n)); seaWorld.add(...minis);
  const lace = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .45, depthWrite: false });
  PLOTS.forEach((_, n) => { const w = isleAt(n), p = [], ix = []; for (let q = 0; q <= 150; q++) { const an = q / 150 * 6.28319, d = w.shore(an > Math.PI ? an - 6.28319 : an) * MINI; for (const k of [d * 1.02, d * 1.04 + .75]) p.push(Math.cos(an) * k, -.12, Math.sin(an) * k); if (q < 150) ix.push(q * 2, q * 2 + 2, q * 2 + 1, q * 2 + 1, q * 2 + 2, q * 2 + 3); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); const m = new THREE.Mesh(g, lace); m.position.set(PLOTS[n][0], 0, PLOTS[n][1]); seaWorld.add(m); });
  // The boat with everything bought for it, Pip at the wheel and the helpers behind.
  raft = new THREE.Group(); raft.add(model('boat'), ...PARTS.slice(0, S.boat).map(p => model('boat.' + p[0]))); const f = makeFox(S.hero); dress(f, S.wear, S.boots); f.scale.setScalar(.8); f.position.set(0, .08, -.15); raft.add(f); raft.f = f; raft.scale.setScalar(1.75);
  raft.crew = Object.keys(S.mates).slice(0, 6).map((k, n) => { const m = model('mate.' + k); m.scale.setScalar(.42); m.position.set(n % 2 ? .38 : -.38, .3, n < 2 ? .85 : n < 4 ? -.95 : 1.3); raft.add(m); return m; }); seaWorld.add(raft);
  ripples = Array.from({ length: 16 }, () => { const m = new THREE.Mesh(flat, new THREE.MeshBasicMaterial({ map: soft, color: '#ffffff', transparent: true, opacity: 0, depthWrite: false })); m.t = 1; m.position.y = -.1; seaWorld.add(m); return m; }); ripples.n = 0;
  const q = rnd01(77), room = () => { for (let t = 0; t < 200; t++) { const x = (q() - .5) * SEAX * 1.9, z = (q() - .5) * SEAZ * 1.9; if (PLOTS.every((_, n) => offShore(n, x, z) > 2.4)) return [x, z]; } return [0, 0]; };
  ducks = Array.from({ length: 9 }, () => { const m = model('find.duck'), [x, z] = room(); m.scale.setScalar(1.1); m.position.set(x, 0, z); m.home = [x, z]; m.hop = 0; m.vx = m.vz = 0; seaWorld.add(m); return m; });
  fishes = Array.from({ length: 3 }, (_, n) => { const m = model('find.fish'); m.visible = false; m.wait = 2 + n * 3; m.t = 1; seaWorld.add(m); return m; });
  for (let n = 0; n < 16; n++) { const x = (q() - .5) * SEAX * 1.9, z = -64 + q() * 30, s = .5 + q() * 1.1; if (PLOTS.some((_, k) => offShore(k, x, z) < 2.5)) continue; const m = solid([part(new THREE.CylinderGeometry(1, .9, .4, 6), '#f3faff', [0, 0, 0], [s, 1, s * .8])]); m.position.set(x, -.1, z); m.rotation.y = q() * 6; seaWorld.add(m); }
  // Snow, leaves, sand or dust falls on every island that is not clear.
  weather = PLOTS.map((_, i) => hiding(i)).flatMap((h, i) => h ? Array.from({ length: Math.round(h * 34) }, () => { const a = q() * 6.28, d = Math.sqrt(q()) * 1.05; return { i, a, d: d * isleAt(i).shore(a > Math.PI ? a - 6.28319 : a) * MINI, y: q() * 6, v: .7 + q() * .7, s: .7 + q() * .7 }; }) : []);
  fall = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.16, 0), new THREE.MeshLambertMaterial({ emissive: '#8f9aa3', emissiveIntensity: .3 }), Math.max(1, weather.length)); fall.frustumCulled = false; weather.forEach((f, n) => fall.setColorAt(n, dropColor.set(ISLES[f.i].w === 1 ? LEAF[n % 6] : VEIL[ISLES[f.i].w][n % 4 ? 0 : 1]))); fall.count = weather.length; seaWorld.add(fall);
  seaArrow = arrow.clone(); seaWorld.add(seaArrow);
  $('app').classList.add('atsea'); $('seaTags').innerHTML = PLOTS.map((_, n) => isleTag(n)).join(''); seaArrow.visible = false; draw.w = 0; eyeSet = false; letGo();
}
function closeSea() { sail3.on = false; if (!seaWorld) return; ocean.remove(seaWorld); seaWorld.traverse(o => { if (o.geometry && !o.geometry.keep && o.geometry !== ball && o.geometry !== bead && o.geometry !== flat && o.geometry !== arrow.geometry) o.geometry.dispose(); }); seaWorld = null; minis = []; $('app').classList.remove('atsea'); $('seaTags').innerHTML = ''; draw.w = 0; eyeSet = false; labels(); }
// The name of an island, and under it what is known about it: stars, percent, or what the boat still needs.
function isleTag(i) {
  if (i === HOME) return `<div class="tag home" data-i="${i}">${icon(SHOP.home ? 'house' : 'lock')}<b>${T.homeIsle}</b></div>`;
  const s = stateOf(i), open = canLand(i);
  return `<div class="tag${open ? '' : ' shut'}${s?.won ? ' done' : ''}" data-i="${i}"><b>${T.isles[i]}</b>${open ? s?.won ? starRow(i) : `<span class="pc"><i style="width:${isleDone(i)}%"></i><u>${isleDone(i)}%</u></span>` : `<span class="lockrow">${icon('lock')}${pic('boat.' + PARTS[i - 1][0], 'mini')}</span>`}</div>`;
}
// Leaving the pier: a short fade, then the sea. goal: an island to sail to without steering.
function setSail(goal = -1) {
  if (goal === S.isle && !sail3.on) return close(); $('veil').hidden = true; $('sheet').innerHTML = ''; if (sail3.on) { sail3.goal = goal; sail3.left = goal !== sail3.from || sail3.left; hud(); return; }
  save(); SOUND.play('surprise'); $('fade').classList.add('on'); setTimeout(() => { openSea(goal); drawSea(.016); unveil(); }, calm ? 0 : 420);
}
function landOn(i) { const o = sail3; if (o.land >= 0) return; o.land = i; o.landT = 0; o.v = 0; letGo(); SOUND.play('meadow'); }
function ashore() {
  const i = sail3.land; if (i === HOME) { save(); $('fade').classList.add('on'); setTimeout(() => { location.href = 'home.html'; }, calm ? 0 : 420); return; }
  if (i === S.isle) { $('fade').classList.add('on'); setTimeout(() => { closeSea(); boatLatch = true; $('fade').classList.remove('on'); }, calm ? 0 : 420); } else sail(i, true); }
function shutTag(i) { const t = document.querySelector(`#seaTags [data-i="${i}"]`); if (t) shake(t); SOUND.play('wrong'); if (i !== HOME && PARTS[S.boat]) toast('boat.' + PARTS[S.boat][0], 0, T.parts[PARTS[S.boat][0]], 2200); }

function stepSea(dt) {
  const o = sail3; o.t += dt; if (o.land >= 0) { o.landT += dt; if (o.landT > .9 && !o.done) { o.done = true; ashore(); } return; } o.done = false;
  let ix = input.x + (keys.ArrowRight || keys.KeyD ? 1 : 0) - (keys.ArrowLeft || keys.KeyA ? 1 : 0), iz = input.z + (keys.ArrowDown || keys.KeyS ? 1 : 0) - (keys.ArrowUp || keys.KeyW ? 1 : 0), il = Math.hypot(ix, iz);
  if (il > .08) { o.goal = -1; if (il > 1) { ix /= il; iz /= il; il = 1; } }
  else if (o.goal >= 0) {
    // By itself: straight to the island, round every other one.
    const dx = PLOTS[o.goal][0] - o.x, dz = PLOTS[o.goal][1] - o.z, d = Math.hypot(dx, dz); ix = dx / d; iz = dz / d;
    PLOTS.forEach((p, i) => { if (i === o.goal) return; const ax = o.x - p[0], az = o.z - p[1], q = Math.hypot(ax, az), r = isleAt(i).wide * MINI + 2.6; if (q > r) return; const nx = ax / q, nz = az / q, inward = -(ix * nx + iz * nz); if (inward <= -.2) return; const side = nx * iz - nz * ix >= 0 ? 1 : -1, out = clamp((r - q) / 2) * .7; ix = -nz * side + nx * out; iz = nx * side + nz * out; }); il = Math.hypot(ix, iz); ix /= il; iz /= il; il = 1;
  }
  const go = il > .08; if (go) { const want = Math.atan2(ix, iz), da = Math.atan2(Math.sin(want - o.a), Math.cos(want - o.a)); o.a += da * Math.min(1, dt * 4.5); o.lean = mix(o.lean || 0, clamp(-da, -1, 1) * .22, Math.min(1, dt * 5)); } else o.lean = mix(o.lean || 0, 0, Math.min(1, dt * 5));
  o.v = mix(o.v, go ? 7.2 * Math.min(1, il) : 0, Math.min(1, dt * (go ? 2.6 : 1.6))); let nx = o.x + Math.sin(o.a) * o.v * dt, nz = o.z + Math.cos(o.a) * o.v * dt; nx = clamp(nx, -SEAX, SEAX); nz = clamp(nz, -SEAZ, SEAZ); o.moved += Math.hypot(nx - o.x, nz - o.z); o.knock = Math.max(0, o.knock - dt);
  for (let i = 0; i < PLOTS.length; i++) {
    const p = PLOTS[i], d = offShore(i, nx, nz); if (i === o.from && d > 6) o.left = true; if (d > (i === HOME ? 1.4 : 2.2)) continue;
    // On the way to a chosen island the boat does not stop at another one.
    if (canLand(i) && (i !== o.from || o.left) && (o.goal < 0 || o.goal === i)) { landOn(i); break; }
    if (!canLand(i) && !o.knock) { o.knock = 2.4; shutTag(i); if (o.goal === i) o.goal = -1; }
    const q = Math.hypot(nx - p[0], nz - p[1]), r = q - d + (i === HOME ? 1.4 : 2.2); nx = p[0] + (nx - p[0]) / q * r; nz = p[1] + (nz - p[1]) / q * r;
  }
  o.x = nx; o.z = nz;
  if (o.v > 1.5 && (o.wake = (o.wake || 0) + o.v * dt) > .9) { o.wake = 0; const m = ripples[ripples.n = (ripples.n + 1) % ripples.length]; m.t = 0; m.position.x = o.x - Math.sin(o.a) * 2.4; m.position.z = o.z - Math.cos(o.a) * 2.4; }
  // Rubber ducks hop out of the way, fish jump beside the boat.
  for (const m of ducks) { const dx = m.position.x - o.x, dz = m.position.z - o.z, d = Math.hypot(dx, dz) || 1; if (d < 2.2 && !m.hop) { m.hop = 1; m.vx = dx / d * 7; m.vz = dz / d * 7; SOUND.voice('chick', .5); } m.position.x += m.vx * dt; m.position.z += m.vz * dt; m.vx *= 1 - dt * 2; m.vz *= 1 - dt * 2; if (m.hop > 0) m.hop = Math.max(0, m.hop - dt * 1.4); }
  for (const m of fishes) { if (m.t < 1) { m.t += dt / 1.1; if (m.t >= 1) m.visible = false; } else if ((m.wait -= dt) < 0) { m.wait = 3 + Math.random() * 5; const a = o.a + (Math.random() - .5) * 2.4, x = o.x + Math.sin(a) * 6, z = o.z + Math.cos(a) * 6; if (PLOTS.some((_, i) => offShore(i, x, z) < 2)) continue; m.t = 0; m.at = [x, z, Math.random() * 6.28]; m.visible = true; } }
  if (remain() < -30 || bedtime) landOn(S.isle);
}
const seaGoal = () => { const o = sail3; if (o.goal >= 0) return o.goal; let best = -1, b = 1e9; for (let i = 0; i < ISLES.length; i++) if (canLand(i) && i !== o.from && !stateOf(i)?.won) { const d = Math.hypot(PLOTS[i][0] - o.x, PLOTS[i][1] - o.z); if (d < b) { b = d; best = i; } } return best; };
function drawSea(dt) {
  const o = sail3, wide = $('app').clientWidth, H = $('app').clientHeight, asp = wide / H, near3 = smooth(o.t / 2.2), dive = smooth(o.landT / .9); ART.time.value = clock;
  raft.position.set(o.x, Math.sin(clock * 1.7) * .07, o.z); raft.rotation.set(Math.sin(clock * 1.3) * .03 - o.v * .008, o.a, (o.lean || 0) + Math.sin(clock * 1.1) * .04, 'YXZ'); raft.f.tail.rotation.y = Math.sin(clock * 3) * .35; raft.f.head.rotation.z = Math.sin(clock * 1.7) * .05; raft.f.lid.visible = clock % 3.7 < .13; raft.crew.forEach((m, n) => { m.position.y = .3 + Math.abs(Math.sin(clock * 4 + n)) * .06; });
  ripples.forEach(m => { m.t = Math.min(1, m.t + dt / 1.8); m.scale.setScalar(1.2 + m.t * 3.4); m.material.opacity = (1 - m.t) * .5; m.visible = m.t < 1; });
  ducks.forEach((m, n) => { m.position.y = -.1 + Math.sin(clock * 1.6 + n) * .07 + Math.sin(m.hop * Math.PI) * 1.3; m.rotation.y = n + Math.sin(clock * .4 + n) + m.hop * 6; });
  fishes.forEach(m => { if (!m.visible) return; const [x, z, a] = m.at, t = m.t; m.position.set(x + Math.sin(a) * (t - .5) * 3, Math.sin(t * Math.PI) * 2 - .6, z + Math.cos(a) * (t - .5) * 3); m.rotation.set((t - .5) * -2.4, a + Math.PI / 2, 0, 'YXZ'); });
  minis.forEach((m, i) => { m.props.visible = Math.hypot(PLOTS[i][0] - o.x, PLOTS[i][1] - o.z) < 46; if (m.flag) m.flag.cloth.rotation.y = Math.sin(clock * 3 + i) * .35; if (m.cloud) m.cloud.children.forEach((c, n) => { c.position.y = c.at + Math.sin(clock * .7 + n * 1.3) * .22; }); });
  weather.forEach((f, n) => { const w = ISLES[f.i].w; f.y -= f.v * dt * [1.6, 1.1, .5, .45][w]; if (f.y < .4) f.y += 5.6; const wind = w === 2 ? ((clock * f.v * 1.6 + f.a * 3) % 5) - 2.5 : Math.sin(clock * f.v + f.a * 5) * (w === 1 ? .8 : .35), s = f.s * smooth((6 - f.y) * 1.5) * smooth((f.y - .4) * 3); mat4.compose(v1.set(PLOTS[f.i][0] + Math.cos(f.a) * f.d + wind, f.y, PLOTS[f.i][1] + Math.sin(f.a) * f.d), quat.setFromEuler(turn.set(clock * f.v + f.a, f.a, clock * f.v)), w === 1 ? v2.set(s * 1.5, s * .3, s * 2) : w === 2 ? v2.set(s * 2.4, s * .5, s * .5) : v2.setScalar(s)); fall.setMatrixAt(n, mat4); }); fall.instanceMatrix.needsUpdate = true;
  const g = o.land < 0 ? seaGoal() : -1; seaArrow.visible = g >= 0; if (g >= 0) { seaArrow.position.set(o.x, 3.4 + Math.sin(clock * 5) * .1, o.z); seaArrow.scale.setScalar(1.2); seaArrow.rotation.y = Math.atan2(PLOTS[g][0] - o.x, PLOTS[g][1] - o.z); }
  // The colour of the water runs from one row of islands to the next.
  const row = clamp((o.z / 32) + 1.5, 0, 2.999), n = Math.floor(row), k = smooth(row - n); waterMat.color.copy(SEACOLOR[n][0]).lerp(SEACOLOR[n + 1][0], k); ocean.background.copy(waterMat.color).multiplyScalar(.9);
  const dist = mix(16, clamp(46 / Math.max(.5, asp), 36, 72), near3) * mix(1, .55, dive) * mix(1, S.zoom, .35), pitch = mix(.75, 1.08, near3), tx = o.land >= 0 ? mix(o.x, PLOTS[o.land][0], dive * .8) : o.x + Math.sin(o.a) * o.v * .25, tz = o.land >= 0 ? mix(o.z, PLOTS[o.land][1], dive * .8) : o.z + Math.cos(o.a) * o.v * .25;
  seaAim.lerp(v1.set(tx, 0, tz), eyeSet ? Math.min(1, dt * 4) : 1); seaEye.lerp(v2.set(tx, Math.sin(pitch) * dist, tz + Math.cos(pitch) * dist), eyeSet ? Math.min(1, dt * 4) : 1); eyeSet = true; camera.position.copy(seaEye); camera.lookAt(seaAim);
  fitScreen(wide, H); fillPics($('veil').hidden ? 1 : 4); renderer.render(ocean, camera);
  document.querySelectorAll('#seaTags .tag').forEach((t, i) => { v1.set(PLOTS[i][0], 1.4, PLOTS[i][1] + isleAt(i).shore(Math.PI / 2) * MINI * .35).project(camera); const on = Math.abs(v1.x) < 1.25 && Math.abs(v1.y) < 1.2; t.style.display = on ? '' : 'none'; if (on) t.style.transform = `translate(${((v1.x + 1) / 2 * wide).toFixed(1)}px,${((1 - v1.y) / 2 * H).toFixed(1)}px) translate(-50%,-50%)`; });
}
// A tap on an island sends the boat there.
function tapSea(x, y) {
  const r = $('view').getBoundingClientRect(); let best = -1, b = 1e9; PLOTS.forEach((p, i) => { v1.set(p[0], 1, p[1]).project(camera); const d = Math.hypot((v1.x + 1) / 2 * r.width + r.left - x, (1 - v1.y) / 2 * r.height + r.top - y); v2.set(p[0] + isleAt(i).wide * MINI, 1, p[1]).project(camera); const w = Math.abs(v2.x - v1.x) / 2 * r.width; if (d < w && d < b) { b = d; best = i; } });
  if (best < 0) return; if (!canLand(best)) return shutTag(best); if (best === sail3.from && !sail3.left) { sail3.left = true; return landOn(best); } sail3.goal = best; SOUND.play('button');
}

// The big map: the whole world with every island, or this island alone.
const BIGGER = 1.2, WORLDW = 480, WORLDH = Math.round(WORLDW * 136 / 112);
function paintWorld(cv) {
  cv.width = WORLDW; cv.height = WORLDH; const c = cv.getContext('2d'), k = WORLDW / 112, g = c.createLinearGradient(0, 0, 0, WORLDH); SEACOLOR.forEach(([v], i) => g.addColorStop((i + .5) / 4, '#' + v.getHexString())); c.fillStyle = g; c.fillRect(0, 0, WORLDW, WORLDH);
  const im = c.getImageData(0, 0, WORLDW, WORLDH), col = new Color(), low = new Color();
  PLOTS.forEach((_, i) => {
    const w = isleAt(i), cx = (PLOTS[i][0] + 56) * k, cz = (PLOTS[i][1] + 68) * k, r = Math.ceil(w.wide * MINI * BIGGER * k * 1.12);
    for (let y = Math.max(0, Math.floor(cz - r)); y < Math.min(WORLDH, cz + r); y++) for (let x = Math.max(0, Math.floor(cx - r)); x < Math.min(WORLDW, cx + r); x++) {
      const mx = (x - cx) / k / MINI / BIGGER, mz = (y - cz) / k / MINI / BIGGER, on = groundAt(i, mx, mz, col), o = (y * WORLDW + x) * 4; if (!on) { if (Math.hypot(mx, mz) < w.shore(Math.atan2(mz, mx)) * 1.12) for (let q = 0; q < 3; q++) im.data[o + q] = mix(im.data[o + q], 255, .3); continue; }
      low.copy(col).convertLinearToSRGB(); im.data[o] = low.r * 255; im.data[o + 1] = low.g * 255; im.data[o + 2] = low.b * 255;
    }
  });
  c.putImageData(im, 0, 0); c.setLineDash([3, 9]); c.lineCap = 'round'; c.lineWidth = 4; c.strokeStyle = '#ffffffb0';
  for (let i = 0; i + 1 < ISLES.length; i++) { const a = PLOTS[i], b = PLOTS[i + 1], d = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / d, uz = (b[1] - a[1]) / d; let s = 0, e = d; while (s < d && offShore(i, a[0] + ux * s, a[1] + uz * s) < 3.4) s += .5; while (e > s && offShore(i + 1, a[0] + ux * e, a[1] + uz * e) < 3.4) e -= .5; c.beginPath(); c.moveTo((a[0] + ux * s + 56) * k, (a[1] + uz * s + 68) * k); c.lineTo((a[0] + ux * e + 56) * k, (a[1] + uz * e + 68) * k); c.stroke(); }
}
// The weather over the painted map: soft clouds with the island's colour in them, and flakes, leaves, sand or dust that keep moving.
let stormOf = null;
function storm(cv) {
  cv.width = WORLDW; cv.height = WORLDH; const c = cv.getContext('2d'), k = WORLDW / 112, q = rnd01(41), puffsOf = [], bitsOf = []; stormOf = cv;
  const blob = col => { const b = document.createElement('canvas'); b.width = b.height = 64; const x = b.getContext('2d'), g = x.createRadialGradient(32, 32, 2, 32, 32, 32), h = '#' + col.getHexString(); g.addColorStop(0, h); g.addColorStop(.55, h + 'd0'); g.addColorStop(1, h + '00'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return b; };
  ISLES.forEach((w, i) => {
    const h = hiding(i); if (!h) return; const cx = (PLOTS[i][0] + 56) * k, cz = (PLOTS[i][1] + 68) * k, reach = a => w.shore(a > Math.PI ? a - 6.28319 : a) * MINI * BIGGER * k, [light, deep] = VEIL[w.w], shut = h === 1, soft3 = [blob(veilTint(i, .22)), blob(veilTint(i, .5))];
    for (let n = 0, all = shut ? 26 : Math.round(h * 14); n < all; n++) { const a = n * 2.4, d = Math.sqrt((n + .5) / all) * reach(a % 6.28319) * .95; puffsOf.push({ x: cx + Math.cos(a) * d, y: cz + Math.sin(a) * d, r: (shut ? 17 : 14) + q() * 11, im: soft3[+(n % 3 === 0)], o: shut ? .62 : h * .7, t: q() * 6, v: .3 + q() * .4 }); }
    for (let n = 0, all = Math.round((shut ? 34 : 26 * h) + 4); n < all; n++) { const a = q() * 6.28, d = Math.sqrt(q()) * reach(a); bitsOf.push({ w: w.w, x: cx + Math.cos(a) * d, y: cz + Math.sin(a) * d, r: 1.5 + q() * 2, t: q(), v: .5 + q() * .5, c: w.w === 1 ? LEAF[n % 6] : n % 5 ? light : deep }); }
  });
  const paint = t => {
    c.clearRect(0, 0, WORLDW, WORLDH);
    for (const p of puffsOf) { c.globalAlpha = p.o * (.85 + .15 * Math.sin(t * p.v + p.t)); const x = p.x + Math.sin(t * p.v + p.t) * 5; c.drawImage(p.im, x - p.r, p.y - p.r * .8, p.r * 2, p.r * 1.6); }
    for (const b of bitsOf) {
      const m = (b.t + t * b.v * [.28, .2, .3, .12][b.w]) % 1; c.globalAlpha = Math.min(1, m * 5, (1 - m) * 5); c.fillStyle = b.c; const side = Math.sin(t * b.v * 2 + b.t * 9);
      if (b.w === 2) { c.fillRect(b.x - 26 + m * 52, b.y + side * 2, b.r * 5, b.r * .9); continue; }
      const x = b.x + side * (b.w === 1 ? 9 : 4), y = b.y - 24 + m * 48; c.beginPath(); if (b.w === 1) c.ellipse(x, y, b.r * 2, b.r, side * 1.4, 0, 7); else c.arc(x, y, b.r * (b.w === 3 ? .8 + .4 * side : 1), 0, 7); c.fill();
    }
    c.globalAlpha = 1;
  };
  let was = 0; const loop = now => { if (stormOf !== cv || !cv.isConnected) return; if (now - was > 40) { was = now; paint(now / 1000); } requestAnimationFrame(loop); }; paint(3); if (!calm) requestAnimationFrame(loop);
}
const heroMark = () => `<span class="foxmark">${pic('face.' + S.hero)}</span>`;
function worldMap() {
  const sea3 = sail3.on, px = sea3 ? sail3.x : PLOTS[S.isle][0], pz = sea3 ? sail3.z : PLOTS[S.isle][1] - 1, won = ISLES.filter((_, i) => stateOf(i)?.won).length;
  return `<div class="world" role="group" aria-label="${T.world}"><canvas id="worldCv"></canvas><canvas id="stormCv"></canvas>${ISLES.map((w, i) => { const open = canLand(i), here = i === S.isle, act = !open ? 'shutIsle' : here && !sea3 ? 'mapPage' : 'voyage'; return `<button style="left:${((PLOTS[i][0] + 56) / 1.12).toFixed(1)}%;top:${((PLOTS[i][1] + 68) / 1.36).toFixed(1)}%" class="spot" data-act="${act}" data-k="isle" data-i="${i}" aria-label="${T.names[i]}. ${open ? isleDone(i) + '%' : `${T.closed}: ${T.parts[PARTS[i - 1][0]]}`}">${isleTag(i)}</button>`; }).join('')}${!SHOP.home ? '' : `<button style="left:${((PLOTS[HOME][0] + 56) / 1.12).toFixed(1)}%;top:${((PLOTS[HOME][1] + 68) / 1.36).toFixed(1)}%" class="spot home${store.get(kid().key + '-home') ? '' : ' new'}" data-act="voyage" data-i="${HOME}" aria-label="${T.homeIsle}">${isleTag(HOME)}</button>`}<i class="pinned" style="left:${((px + 56) / 1.12).toFixed(1)}%;top:${((pz + 68) / 1.36).toFixed(1)}%">${heroMark()}</i></div><p class="count worldcount">${icon('flag')}${won} / ${ISLES.length}</p>`;
}
// The small map on the left: this island, what is clear, and where Pip runs. It can be folded away.
const MINIMAP = 232; let miniIndex = null, miniOf = -1, miniAt = -9, miniK = 1;
function drawMini() {
  const on = S.tut >= 3 && !sail3.on, open = on && !S.fold; if (drawMini.on !== on) { drawMini.on = on; $('mini').style.visibility = on ? '' : 'hidden'; } if (drawMini.open !== S.fold) { drawMini.open = S.fold; $('mini').classList.toggle('fold', !!S.fold); $('fold').setAttribute('aria-expanded', !S.fold); $('fold').setAttribute('aria-label', S.fold ? T.miniOpen : T.miniFold); $('fold').innerHTML = icon(S.fold ? 'map' : 'less'); } if (!open) return;
  const n = MINIMAP, cv = $('miniCv');
  if (miniOf !== built) { miniOf = built; miniAt = -9; miniK = n / (W.wide * 2.2); miniIndex = new Int32Array(n * n); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const a = cellAt((x + .5 - n / 2) / miniK, (y + .5 - n / 2) / miniK); miniIndex[y * n + x] = K[a] ? a : -1; } }
  if (clock - miniAt > .7 || clock < miniAt) {
    miniAt = clock; const c = cv.getContext('2d'), im = drawMini.im ||= c.createImageData(n, n), g = GROUND[S.isle] || (groundAt(S.isle, 0, 0, tint), GROUND[S.isle]), srgb = v => Math.round((v < .0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - .055) * 255), cover = [srgb(g.cover.r * .94), srgb(g.cover.g * .94), srgb(g.cover.b * .94)];
    for (let q = 0; q < n * n; q++) { const a = miniIndex[q], o = q * 4; if (a < 0) { im.data[o + 3] = 0; continue; } if (D[a]) { im.data[o] = cover[0]; im.data[o + 1] = cover[1]; im.data[o + 2] = cover[2]; } else for (let k = 0; k < 3; k++) im.data[o + k] = srgb(TINTS3[a * 3 + k]); im.data[o + 3] = 255; }
    c.putImageData(im, 0, 0); const dot = (x, z, r, f, s) => { c.beginPath(); c.arc(x * miniK + n / 2, z * miniK + n / 2, r, 0, 7); c.fillStyle = f; c.fill(); c.lineWidth = 3; c.strokeStyle = s; c.stroke(); };
    if (S.won || S.open) dot(BOATX, boatZ, 7.5, '#b97a45', '#fff'); dot(CAMP.x, CAMP.z, 9, '#ff7a1f', '#fff'); for (const m of mates) dot(m.x, m.z, 5, '#ffd34a', '#14324a'); if (guest) dot(guest.x, guest.z, 7.5, '#f4503f', '#fff'); if (gift) dot(gift.x, gift.z, 8, '#f4503f', '#ffe27a');
  }
  $('me').style.transform = `translate(${((hero.x * miniK + n / 2) / 2).toFixed(1)}px,${((hero.z * miniK + n / 2) / 2).toFixed(1)}px) rotate(${(Math.PI - hero.a).toFixed(2)}rad)`;
}
Object.assign(ACT, { voyage: d => setSail(+d.i), shutIsle: (d, b) => { shake(b); SOUND.play('wrong'); }, mapPage: d => { SOUND.play('button'); map(d.k); }, setSail: () => setSail() });
