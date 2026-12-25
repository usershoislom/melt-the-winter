// What the child sees around the game: portraits, signs, shop, map, album. Almost no words; they stay in the labels for screen readers.
const $ = id => document.getElementById(id), ACT = {};
const LANGS = { en: ['English', 'en-US'], es: ['Español', 'es-US'], fr: ['Français', 'fr-FR'], pt: ['Português', 'pt-BR'], ru: ['Русский', 'ru-RU'] };
// English comes first. A device set to another language we have gets one question about it, and the choice stays in the settings.
const native = (navigator.languages || [navigator.language || 'en']).map(l => l.slice(0, 2).toLowerCase()).find(l => LANGS[l]) || 'en';
let S, T, asking = false;
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const LOADSIGN = ['snow', 'leaf', 'sand', 'dust'];

// Portraits are drawn by the game's own renderer, a few in every frame, when a screen asks for them.
const SHADE = new THREE.MeshBasicMaterial({ color: '#7c97a8' }), PICSIZE = 320, shots = {};
const studio = new THREE.Scene(), lens = new THREE.PerspectiveCamera(30, 1, .05, 80); let picsWanted = false;
{ const key = new THREE.DirectionalLight('#fff4e0', 2.7), back = new THREE.DirectionalLight('#cfe6ff', 1.1); key.position.set(-3, 5, 6); back.position.set(4, 3, -4); studio.add(new THREE.HemisphereLight('#ffffff', '#b9cfc2', 1.6), key, back); }
const TINTS = { flower: '#ff7f92', tulip: '#ffc531', tree: '#5fc04f', crystals: '#7fdcff', glowshroom: '#ff9fd0', moonbell: '#ff9fe0' };
function figure(id) {
  const [kind, a, b] = id.split('.'), g = new THREE.Group();
  if (id === 'pip' || id === 'sleep') { const f = makeFox(); dress(f, S.wear, S.boots); g.add(f); f.lid.visible = id === 'sleep'; g.rotation.y = -.35; }
  else if (kind === 'tool') { g.add(...makeTool(+a, +b)); g.rotation.y = -.45; }
  else if (kind === 'pack') { g.add(...makePack(+a, +(b || 0))); g.rotation.y = 3.6; }
  else if (kind === 'boot') { g.add(at3(model(id), -.2, .3, 0), at3(model(id), .2, .3, .12)); g.rotation.y = -.6; }
  else if (kind === 'isle') { const o = ISLES[+a].make, s = o.stand(1), h = model('heap.' + a), t = model('guest.' + a); s.position.set(-.7, 0, 0); h.scale.setScalar(.4); h.position.set(.5, .2, 1); t.position.set(1.6, 0, .4); g.add(s, h, t); g.rotation.y = -.2; }
  else if (id === 'chest') { g.add(makeChest()); g.rotation.y = -.45; } else if (id === 'gift') { g.add(makeGift()); g.rotation.y = -.45; }
  else if (kind === 'decor') { g.add(makeDecor(a)); g.rotation.y = -.45; }
  else if (id === 'wear.helmet') { g.add(model(id), at3(glassy(new THREE.SphereGeometry(.74, 32, 22), '#cfeeff', .26), 0, 1.33, .02)); }
  else if (MODEL_HEAD[id + '.spin'] || MODEL_HEAD[id + '.fly']) { g.add(build(id)); g.rotation.y = -.45; }
  else { g.add(model(id, TINTS[id])); if (id === 'pine') g.add(model('pine.cap')); g.rotation.y = kind === 'heap' ? 0 : -.45; }
  return g;
}
function shoot(ids) {
  const pr = renderer.getPixelRatio(), size = renderer.getSize(new THREE.Vector2()); renderer.setPixelRatio(1); renderer.setSize(PICSIZE, PICSIZE, false);
  for (const id of ids) {
    const dark = id.startsWith('dark:'), g = figure(dark ? id.slice(5) : id); studio.add(g); g.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(g, true), c = box.getCenter(new Vector3()), d = box.getSize(new Vector3()), r = Math.hypot(Math.max(d.x, d.z * .8), d.y) / 2;
    lens.position.set(c.x, c.y + r * .62, c.z + r * 3.85); lens.lookAt(c); studio.overrideMaterial = dark ? SHADE : null; renderer.render(studio, lens);
    const cv = document.createElement('canvas'); cv.width = cv.height = PICSIZE; cv.getContext('2d').drawImage(renderer.domElement, 0, 0); shots[id] = cv.toDataURL(); studio.remove(g);
  }
  renderer.setPixelRatio(pr); renderer.setSize(size.x, size.y, false);
}
const picId = (id, c) => (/\bdark\b/.test(c) ? 'dark:' : '') + id + (id === 'pip' || id === 'sleep' ? '' : '');
function pic(id, c = '') { const k = picId(id, c); if (!shots[k]) picsWanted = true; return `<img alt="" class="${c}" data-pic="${k}"${shots[k] ? ` src="${shots[k]}"` : ''}>`; }
function fillPics(most = 3) {
  if (!picsWanted) return; const empty = [...document.querySelectorAll('img[data-pic]:not([src])')], ids = [...new Set(empty.map(i => i.dataset.pic))].filter(k => !shots[k]).slice(0, most);
  if (ids.length) shoot(ids); for (const i of empty) if (shots[i.dataset.pic]) i.src = shots[i.dataset.pic]; picsWanted = empty.some(i => !shots[i.dataset.pic]);
}
const face3 = () => { delete shots.pip; delete shots.sleep; };   // Pip looks different after a purchase

// Short news: a picture and a number. The words go to screen readers.
let toastT = 0;
const show = (k, c = '') => ICON[k] ? icon(k, c) : pic(k, c);
function news(html, say, ms, words) { const t = $('toast'); t.className = 'off'; void t.offsetWidth; t.className = words ? 'words' : ''; t.innerHTML = html + (say && !words ? `<span class="sr">${esc(say)}</span>` : ''); clearTimeout(toastT); toastT = setTimeout(() => t.classList.add('off'), ms); }
const toast = (what, n, say = '', ms = 2600) => news(show(what) + (n ? `+${n}${icon('coin', 's')}` : ''), say, ms);
const note = (text, ms = 3600) => news(esc(text), '', ms, true);

// Numbers and signs around the screen. Each part is touched only when it changes.
let shown = {};
function hud() {
  const set = (k, v, f) => { if (shown[k] !== v) { const old = shown[k]; shown[k] = v; f(v, old); } };
  set('coins', S.coins, (v, old) => { $('coins').textContent = v; if (!calm && old !== undefined) { $('purse').classList.remove('bump'); void $('purse').offsetWidth; $('purse').classList.add('bump'); } });
  const k = Z[cellAt(hero.x, hero.z)], clean = S.clean.includes(k), pc = clean ? 100 : Math.min(99, Math.floor(zoneDone(k) / .9 * 100));
  set('pc', pc, v => { $('progBar').style.width = v + '%'; $('prog').setAttribute('aria-label', `${T.zones[k]}: ${v}%. ${T.meadows(S.clean.length, ZONES)}`); });
  set('dots', S.clean.join() + '/' + k, () => { $('dots').innerHTML = spots.map((_, i) => `<i class="${S.clean.includes(i) ? 'on' : ''}${i === k ? ' me' : ''}"></i>`).join(''); });
  const full = S.fill >= cap(), fill = full ? 100 : Math.min(99, Math.floor(S.fill / cap() * 100));
  set('fill', fill, v => { $('ring').setAttribute('stroke-dasharray', `${v} 101`); $('packNum').textContent = v + '%'; $('pack').classList.toggle('full', full); $('pack').setAttribute('aria-label', T.packed(v)); });
  const pk = S.pack ? `pack.${S.isle}.${S.pack}` : 'pack.0'; set('pack', shots[pk] ? pk : '', v => { if (v) $('packPic').src = shots[v]; });
  set('new', S.tut >= 3 && Object.keys(PRICE).some(canBuy), v => $('shopBtn').classList.toggle('new', v));
  set('shop', S.tut >= 3, v => { $('shopBtn').hidden = !v; $('wish').style.visibility = $('mapBtn').style.visibility = $('bookBtn').style.visibility = v ? '' : 'hidden'; });
  set('home', full && $('veil').hidden, v => { $('homeBtn').hidden = !v; });
  const q = S.quest; set('wish', q ? q.k + q.n + (q.over || '') + S.asked : '', () => { $('wish').hidden = !q; if (!q) return; $('wish').innerHTML = show(WISHSIGN[q.k](), '') + (q.over ? icon('ok') : Array.from({ length: q.of }, (_, i) => `<u class="${i < q.n ? 'on' : ''}"></u>`).join('')) + icon('coin', 's'); $('wish').classList.toggle('done', !!q.over); $('wish').setAttribute('aria-label', `${T.wish[q.k]}: ${q.n} / ${q.of}`); });
}
const WISHSIGN = { meadow: () => 'flag', chest: () => 'chest', pet: () => 'heart', pile: () => 'heap.' + S.isle, guest: () => 'guest.' + S.isle, job: () => 'fire' };
function labels() {
  const t = TEXT[S.lang]; T = { ...t, ...t.on[S.isle], ...FAMILY[S.lang] }; document.documentElement.lang = S.lang; document.title = T.title; shown = {}; $('ring').setAttribute('stroke', W.fill);
  for (const [id, i, name] of [['mapBtn', 'map', T.map], ['bookBtn', 'album', T.album], ['menuBtn', 'gear', T.menu], ['homeBtn', 'fire', T.toCamp], ['shopBtn', 'shop', T.shop]]) { $(id).innerHTML = icon(i); $(id).setAttribute('aria-label', name); }
  $('view').setAttribute('aria-label', T.title); if (!$('purse').querySelector('.i')) $('purse').insertAdjacentHTML('afterbegin', icon('coin')); if (!$('prog').querySelector('.i')) $('prog').insertAdjacentHTML('afterbegin', icon('flag')); hud();
}
function sheet(html, c = '', fixed) {
  letGo(); $('sheet').className = c; $('sheet').removeAttribute('aria-label'); $('sheet').innerHTML = (fixed ? '' : `<button class="x" data-act="close" aria-label="${T.close}">${icon('x')}</button>`) + html;
  $('veil').hidden = false; $('sheet').scrollTop = 0; $('sheet').focus({ preventScroll: true });
}
function close() { gate = pad = sure = editing = null; job = null; asking = false; if (bedtime && remain() <= 0) return evening(); bedtime = false; $('veil').hidden = true; $('sheet').innerHTML = ''; hud(); $('view').focus({ preventScroll: true }); }

// The hand that shows the first steps: drag, go to the fire, open the shop, buy.
let guiding = '';
function guide() {
  const veil = !$('veil').hidden, buy = veil && S.tut === 3 && document.querySelector('[data-act=buy][data-k=tool]'), mode = buy ? 'buy' : veil ? '' : S.tut === 0 ? 'drag' : S.tut === 2 ? 'home' : S.tut === 3 ? 'shop' : '', g = $('guide');
  const target = buy || { home: $('homeBtn'), shop: $('shopBtn') }[mode];
  if (mode !== guiding) { guiding = mode; g.hidden = !mode; g.className = mode === 'drag' ? 'drag' : 'tap'; g.style.left = g.style.top = ''; g.innerHTML = icon('hand'); }
  if (target) { const r = target.getBoundingClientRect(), o = $('app').getBoundingClientRect(), up = mode !== 'buy'; g.style.left = r.left - o.left + r.width / 2 - 24 + 'px'; g.style.top = r.top - o.top + (up ? -78 : r.height * .45) + 'px'; if (up) g.firstChild.style.transform = 'rotate(180deg)'; }
}

// The shop. Four shelves; a purchase shows its price, and how close it is when coins are short.
let shelf = 'gear';
const price = k => PRICE[k]?.[S[k]], canBuy = k => price(k) !== undefined && S.coins >= price(k) && (!(k in SITES) || S.found.includes(k));
const button = (kind, k, cost, name) => { const ok = S.coins >= cost; return `<button class="price${ok ? '' : ' poor'}" style="--p:${Math.floor(S.coins / cost * 100)}%" data-act="${ok ? kind : 'short'}" data-k="${k}" aria-label="${T.buy}: ${name}, ${cost}">${icon('coin')}<span>${cost}</span></button>`; };
const SHELVES = {
  gear: () => `<div class="cards three">${['tool', 'pack', 'boots'].map(k => {
    const lv = S[k], cost = price(k), id = n => k === 'tool' ? `tool.${S.isle}.${n}` : k === 'pack' ? n ? `pack.${S.isle}.${n}` : 'pack.0' : n ? `boot.${n - 1}` : '', top = PRICE[k].length;
    return `<div class="card">${pic(id(cost === undefined ? lv : lv + 1))}${cost !== undefined && id(lv) ? pic(id(lv), 'from') : ''}<div class="pips" role="img" aria-label="${lv} / ${top}">${Array.from({ length: top }, (_, i) => `<i class="${i < lv ? 'on' : ''}"></i>`).join('')}</div>${cost === undefined ? `<div class="best">${icon('cup')}</div>` : button('buy', k, cost, T[k][lv + 1])}</div>`; }).join('')}</div>`,
  wear: () => `<div class="cards">${Object.entries(WEAR).map(([k, [slot, cost]]) => { const own = S.closet.includes(k), on = S.wear[slot] === k; return `<div class="card${on ? ' on' : ''}">${pic('wear.' + k)}${own ? `<button class="price have${on ? ' on' : ''}" data-act="putOn" data-k="${k}" aria-pressed="${on}" aria-label="${on ? T.off : T.wear}: ${T.wears[k]}">${icon(on ? 'ok' : 'kids')}</button>` : button('buyWear', k, cost, T.wears[k])}</div>`; }).join('')}</div>`,
  build: () => `<div class="cards three">${Object.keys(SITES).map(k => { const name = W.looks[k], found = S.found.includes(k), has = S[k]; return `<div class="card${has ? ' on' : ''}">${pic(name, found ? '' : 'dark')}${has ? `<div class="best">${icon('star')}</div>` : found ? button('buy', k, price(k), T.tabs[k]) : `<div class="best" role="img" aria-label="${T.hidden}">${icon(LOADSIGN[S.isle])}</div>`}</div>`; }).join('')}</div>`,
  decor: () => `<div class="cards">${Object.entries(DECOR).map(([k, cost]) => `<div class="card${S.decor[k] ? ' on' : ''}">${pic('decor.' + k)}${S.decor[k] ? `<button class="price have" data-act="putDecor" data-k="${k}" aria-label="${T.put}: ${T.decors[k]}">${icon('hand')}</button>` : button('buyDecor', k, cost, T.decors[k])}</div>`).join('')}</div>`
};
function shop(which, keep) {
  if (which) shelf = which; const top = keep ? $('sheet').scrollTop : 0, face = { gear: `tool.${S.isle}.${Math.max(1, S.tool)}`, wear: 'wear.wizard', build: W.looks.house, decor: 'decor.swing' };
  sheet(`<div class="purse"><span class="pill">${icon('coin')}${S.coins}</span><span class="earn" role="img" aria-label="${T.earn}">${[LOADSIGN[S.isle], 'pack', 'fire', 'coin'].map((k, i) => (i ? icon('arrow', 'a') : '') + icon(k)).join('')}</span></div>
  <nav class="tabs">${Object.keys(SHELVES).map(k => `<button data-act="shelf" data-k="${k}" aria-pressed="${k === shelf}" aria-label="${T.shopTabs[k]}">${pic(face[k])}</button>`).join('')}</nav>${SHELVES[shelf]()}`, 'wide'); $('sheet').scrollTop = top; $('sheet').setAttribute('aria-label', T.shop);
}
const pay = cost => { S.coins -= cost; SOUND.play('buy'); buzz(20); };
function buy(k) {
  if (!canBuy(k)) return; pay(price(k)); S[k]++; if (k in SITES) meet(k + S.isle); if (S.tut === 3) S.tut = 9; close();
  if (k in SITES) { const [x, z] = SITES[k]; dressBuild(k); builds[k].pop = 1.4; view = { x, z, t: 2.4 }; burst(x, z, [C.sun, C.red, C.white, C.blue], 34, 2.5); }
  else { dressPip(); fox.spin = .7; burst(hero.x, hero.z, [C.sun, C.white, C.red], 24, 1.4); if (k === 'pack') wasFull = false; toast(k === 'boots' ? `boot.${S.boots - 1}` : `${k}.${S.isle}.${S[k]}`, 0, T[k][S[k]]); }
  hud(); save();
}
function putOn(k) { const slot = WEAR[k][0]; S.wear[slot] = S.wear[slot] === k ? '' : k; dressPip(); fox.spin = .5; SOUND.play('button'); save(); shop('', true); }
function buyWear(k) { pay(WEAR[k][1]); S.closet.push(k); S.wear[WEAR[k][0]] = k; dressPip(); fox.spin = .7; close(); toast('wear.' + k, 0, T.wears[k]); burst(hero.x, hero.z, [C.sun, C.white, C.pink], 26, 1.6); hud(); save(); }
Object.assign(ACT, {
  close, shelf: d => { SOUND.play('button'); shop(d.k); }, short: (d, b) => { shake(b); SOUND.play('wrong'); const e = document.querySelector('.earn'); e.classList.remove('bump'); void e.offsetWidth; e.classList.add('bump'); }, buy: d => buy(d.k), putOn: d => putOn(d.k), buyWear: d => buyWear(d.k), buyDecor: d => { pay(DECOR[d.k]); setDecor(d.k); }, putDecor: d => setDecor(d.k), sail: d => sail(+d.i), book: d => album(d.k), menu: () => menu()
});

// Three stars for an island: clear it, find everything, fix every building.
function isleStars(i) { const s = i === S.isle ? S : S.saves[i], L = ISLES[i].loot; return !s ? [0, 0, 0] : [s.won, L.every((l, n) => l[0] === 'heat' || l[0] === 'pile' || s.got.includes(n)), s.house && s.mill && s.light].map(v => v ? 1 : 0); }
const starRow = i => `<div class="three3" role="img" aria-label="${isleStars(i).reduce((a, b) => a + b)} / 3">${isleStars(i).map(v => icon(v ? 'star' : 'staroff')).join('')}</div>`;
function winSheet() {
  const next = nextIsle(), chests = LOOT.map((l, i) => [l[0], i]).filter(l => l[0] === 'chest'), open = chests.filter(l => S.got.includes(l[1])).length;
  sheet(`<div class="happy">${pic('pip')}<h2 style="margin:0">${T.win}</h2>${starRow(S.isle)}<p class="nums"><span>${icon('learn')}${S.work}</span><span>${icon('gift')}${open} / ${chests.length}</span></p></div>${next >= 0 ? `<button class="big" data-act="sail" data-i="${next}" aria-label="${T.sail(T.names[next])}">${icon('boat')}${icon('arrow')}${pic('isle.' + next)}</button>` : ''}<button class="big alt" data-act="close" aria-label="${T.stay}">${icon('heart')}</button>`);
}
// The map: what is clear, where Pip is, and question marks where something is still hidden.
function map() {
  const m = 300, k = m / 112, X = v => (v * k + m / 2).toFixed(1), mark = (x, z, s) => `<g transform="translate(${X(x)} ${X(z)})">${s}</g>`, st = isleStars(S.isle), hidden = loot.filter(l => !l.free && (l.pet || l.kind === 'chest'));
  sheet(`<div class="mapbox"><div class="map"><canvas id="mapCv" width="${m}" height="${m}"></canvas><svg viewBox="0 0 ${m} ${m}" role="img" aria-label="${T.names[S.isle]}. ${T.meadows(S.clean.length, ZONES)}">
    ${hidden.map(l => mark(l.x, l.z, `<circle r="8" fill="${l.pet ? '#f4503f' : '#ffc02e'}"/><text y="5" text-anchor="middle" font-size="14" font-weight="700" fill="${l.pet ? '#fff' : '#14324a'}">?</text>`)).join('')}
    ${flags.map((f, i) => S.clean.includes(i) ? mark(f.position.x, f.position.z, '<path d="M0 6V-9" stroke="#fff" stroke-width="3"/><path d="M0-10l11 4.500-11 4.500z" fill="#f4503f"/>') : '').join('')}
    ${mark(CAMP.x, CAMP.z, '<path d="M-9 7L0-9 9 7z" fill="#14324a"/>')}${S.found.map(b => mark(SITES[b][0], SITES[b][1], `<path d="M-8 7V-2L0-9l8 7v9z" fill="${S[b] ? '#2f7a3a' : '#7f8c99'}" stroke="#fff" stroke-width="1.500"/>`)).join('')}
    ${mark(hero.x, hero.z, '<circle r="10" fill="#fff"/><path d="M-7-7l3.500 2.500h7L7-7v7q-2 5.500-7 7-5-1.500-7-7z" fill="#ef7d2c"/>')}</svg></div>
    <div class="aims"><span class="${st[0] ? 'on' : ''}" role="img" aria-label="${T.starClear}">${icon('flag')}${S.clean.length}/${ZONES}</span><span class="${st[1] ? 'on' : ''}" role="img" aria-label="${T.starFind}">${icon('heart')}${loot.length ? LOOT.filter((l, i) => l[0] !== 'heat' && l[0] !== 'pile' && S.got.includes(i)).length : 0}/${LOOT.filter(l => l[0] !== 'heat' && l[0] !== 'pile').length}</span><span class="${st[2] ? 'on' : ''}" role="img" aria-label="${T.starFix}">${icon('house')}${S.house + S.mill + S.light}/3</span></div></div>
    <div class="cards isles">${ISLES.map((_, i) => `<div class="card${i > S.open && !S.saves[i] && i !== S.isle ? ' shut' : ''}${i === S.isle ? ' on' : ''}">${pic('isle.' + i)}<b>${i + 1}</b>${starRow(i)}${i === S.isle ? `<div class="best" role="img" aria-label="${T.here}">${icon('ok')}</div>` : i > S.open ? `<div class="best" role="img" aria-label="${T.locked}">${icon('lock')}</div>` : `<button class="price" data-act="sail" data-i="${i}" aria-label="${T.go2}: ${T.names[i]}">${icon('boat')}</button>`}</div>`).join('')}</div>`, 'wide');
  $('sheet').setAttribute('aria-label', T.map); const c = $('mapCv').getContext('2d'), top = new Color(), low = new Color(), im = c.createImageData(m, m);
  for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) { const wxx = (x - m / 2) / k, wzz = (y - m / 2) / k, e = Math.hypot(wxx, wzz) / shore(wxx, wzz), a = cellAt(wxx, wzz), o = (y * m + x) * 4; if (e > 1) continue; const d = D[a], edge = Z[a] !== Z[Math.min(D.length - 1, a + 1)] || Z[a] !== Z[Math.min(D.length - 1, a + V)]; if (d) top.set(W.litter ? '#e07a2a' : W.high); else top.set(e > .84 ? W.seaside : pondAt(wxx, wzz) < 1 ? '#35b3d6' : W.grass[0]); if (edge && e < .84) top.multiplyScalar(.82); low.copy(top).convertLinearToSRGB(); im.data[o] = low.r * 255; im.data[o + 1] = low.g * 255; im.data[o + 2] = low.b * 255; im.data[o + 3] = 255; }
  c.putImageData(im, 0, 0);
}
// Friends, treasures, stars of skills and the honour board. The unknown ones are only shadows.
const isPet = k => 'pet.' + k in MODEL_HEAD;
const SKILLSIGN = { add10: '3 + 2', add20: '8 + 7', sub20: '15 − 6', add100: '34 + 25', sub100: '72 − 38', groups: '3 × 4', times: '7 × 8', divide: '12 ÷ 3', chain: '9 + 4 − 5', compare: '5 &lt; 8', row: '2 4 6 ?', letter: 'A B C', scales: '● = 3' };
const BOOK = {
  friends: () => { const all = ISLES.flatMap((w, i) => [...w.loot.filter(l => isPet(l[0])).map(l => [l[0], 'pet.' + l[0], T.pets[l[0]], i]), ['g' + i, 'guest.' + i, T.guests[i], i], ...['house', 'mill', 'light'].map(b => [b + i, w.looks[b], TEXT[S.lang].on[i].tabs?.[b] || TEXT[S.lang].tabs[b], i])]); return `<div class="count">${icon('heart')}${all.filter(a => S.met.includes(a[0])).length} / ${all.length}</div><div class="stickers">${all.filter(a => a[3] <= S.open || a[3] === S.isle).map(([id, look, name]) => { const on = S.met.includes(id); return `<div class="${on ? 'on' : ''}">${pic(look, on ? '' : 'dark')}<b>${on ? name : '?'}</b></div>`; }).join('')}</div>`; },
  treasures: () => `<div class="count">${pic('gift', 'mini')}${FINDS.filter(k => S.finds[k]).length} / ${FINDS.length} ${icon('arrow')}+${SETPRIZE}${icon('coin')}</div><div class="stickers">${FINDS.map(k => `<div class="${S.finds[k] ? 'on' : ''}">${pic('find.' + k, S.finds[k] ? '' : 'dark')}${S.finds[k] > 1 ? `<u>${S.finds[k]}</u>` : ''}<b>${S.finds[k] ? T.finds[k] : '?'}</b></div>`).join('')}</div>`,
  skillStars: () => [...new Set([...S.goals, ...SKILLS.filter(k => S.sk[k]?.solved)])].map(k => `<div class="line"><span class="badge" role="img" aria-label="${T.skills[k]}">${SKILLSIGN[k] || { clock: icon('clock'), pattern: '●▲●▲', odd: '●●▲●', shadow: pic('dark:pet.bunny'.slice(5), 'dark mini'), pairs: '▲ … ▲' }[k]}</span><b></b>${little(S.sk[k]?.done ? 8 : S.sk[k]?.planks || 0)}</div>`).join('') + (S.reward ? `<p class="prize" style="margin-top:14px">${icon('gift')}${esc(S.reward)}</p>` : ''),
  cup: () => board()
};
let page = 'friends';
function album(which = page) { page = which; sheet(`<nav class="tabs" style="margin-right:56px">${Object.entries({ friends: 'heart', treasures: 'gift', skillStars: 'star', cup: 'cup' }).map(([k, i]) => `<button data-act="book" data-k="${k}" aria-pressed="${k === page}" aria-label="${T[k]}">${icon(i)}</button>`).join('')}</nav>${BOOK[page]()}`, 'wide'); $('sheet').setAttribute('aria-label', T.album); }
function menu() { sheet(`<div class="menu"><button data-act="mute" aria-pressed="${F.sound}" aria-label="${F.sound ? T.soundOn : T.soundOff}">${icon(F.sound ? 'loud' : 'quiet')}</button>${F.kids.length > 1 ? `<button data-act="whoAsk" aria-label="${T.who}">${icon('kids')}</button>` : ''}<button data-act="grown">${icon('people')}${T.grown}</button></div><h4>${icon('globe')}</h4>${tongues()}`); $('sheet').setAttribute('aria-label', T.menu); }
function askTongue() { F.spoke = 1; saveF(); sheet(`<h2>${T.langs} / <span lang="${native}">${TEXT[native].langs}</span></h2>${tongues()}`); asking = true; }
function evening() {
  bedtime = true; save(); const own = S.own.filter(g => g.last !== dayKey());
  sheet(`<div class="happy">${icon('moon', 'huge')}${pic('sleep')}<p class="sr">${T.evening}. ${T.eveningText}</p><p class="nums"><span>${icon('learn')}${S.day.jobs}</span><span>${icon('coin')}+${S.day.coins}</span></p></div>
  <div class="forgrown">${icon('people')}<div><b>${T.mission}</b><br>${T.missions[S.days.length % T.missions.length]}${own.length ? `<br><b>${T.ownKid}:</b> ${own.map(g => esc(g.t)).join(', ')}` : ''}</div></div><button class="soft" data-act="grown">${T.grown}</button>${F.kids.length > 1 ? `<button class="soft" data-act="whoAsk" aria-label="${T.who}">${icon('kids')}</button>` : ''}`, '', true);
}
function skillWon(k) { sheet(`<div class="happy">${pic('pip')}${little(8)}<span class="badge" role="img" aria-label="${T.skills[k]}">${SKILLSIGN[k] || icon('star')}</span><h2 style="margin:0">${T.mastered}</h2><span class="pill">${icon('coin')}+${MASTER}</span>${S.reward ? `<p class="prize">${icon('gift')}${esc(S.reward)}</p>` : ''}</div><button class="big" data-act="close" aria-label="${T.go}">${icon('play')}</button>`); }
