// Portraits of figures, sheets, short news, numbers around the screen, and small signs over the things in the world.
Object.assign(ICON, {
  ff: '<path d="M4 6l12 10L4 26z M16 6l12 10-12 10z" fill="currentColor"/>', wrench: '<path d="M28 9.500a7 7 0 0 1-9.500 7L9.500 26a3.200 3.200 0 0 1-4.500-4.500l9-9A7 7 0 0 1 22.500 4L18.500 8l1 4.500 4.500 1z" fill="#6d8496"/>',
  sofa: '<rect x="4" y="7" width="24" height="13" rx="5" fill="#4aa84a"/><rect x="2" y="13" width="7" height="12" rx="3.500" fill="#2f8a36"/><rect x="23" y="13" width="7" height="12" rx="3.500" fill="#2f8a36"/><rect x="8" y="16" width="16" height="8" rx="3" fill="#7dd06a"/><path d="M7 25v3M25 25v3" stroke="#8a5a32" stroke-width="3" stroke-linecap="round"/>',
  turn: '<path d="M25 11A10.500 10.500 0 1 0 26.500 17" fill="none" stroke="#3a9be0" stroke-width="4" stroke-linecap="round"/><path d="M27.500 4v9h-9z" fill="#3a9be0"/>', away: '<path d="M4 13h24l-2.500 15h-19z" fill="#d39b5c"/><path d="M2.500 11h27v5h-27z" fill="#b97a45"/><path d="M16 1.500v7M12 6l4 4 4-4" fill="none" stroke="#f4503f" stroke-width="3.200" stroke-linecap="round" stroke-linejoin="round"/>',
  snowy: '<circle cx="16" cy="16" r="14" fill="#8fd6ea"/><path d="M4 19c4-9 20-9 24 0-3 6-21 6-24 0z" fill="#fff"/><path d="M9 20c3-4 11-4 14 0-3 3-11 3-14 0z" fill="#58b04a"/>'
});
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), TINTS = { tree: '#5fb84a' };
const PICSIZE = 256, shots = {}, studio = new THREE.Scene(), lens = new THREE.PerspectiveCamera(30, 1, .05, 80); let picsWanted = false;
{ const key = new THREE.DirectionalLight('#fff4e0', 2.7), back = new THREE.DirectionalLight('#cfe6ff', 1.1); key.position.set(-3, 5, 6); back.position.set(4, 3, -4); studio.add(new THREE.HemisphereLight('#ffffff', '#b9cfc2', 1.6), key, back); }
function figure(id) {
  const g = new THREE.Group();
  if (id === 'pip') g.add(makeFox(MAIN?.hero)); else if (id === 'gift') g.add(makeGift()); else if (id === 'broom') { const m = model('tool.1.1'); m.rotation.set(.75, .5, 0); g.add(m); g.rotation.z = -.8; return group(g); }
  else if (id === 'boat') g.add(...boat.children.map(m => m.clone())); else g.add(model(id, TINTS[id]));
  if (id === 'home.carrot') g.children[0].rotation.z = -.5; if (id === 'home.log') g.children[0].rotation.y = .5;
  g.rotation.y = id === 'boat' ? .75 : id === 'home.log' ? 0 : id === 'home.bundle' ? -.6 : -.45; return g;
}
// late: pictures whose figures are still on their way; they are tried again when a pack arrives.
const late = new Set(); MODELS.onpack(() => { late.clear(); picsWanted = true; });
function shoot(ids) {
  const pr = renderer.getPixelRatio(), size = renderer.getSize(new THREE.Vector2()); renderer.setPixelRatio(1); renderer.setSize(PICSIZE, PICSIZE, false); renderer.setClearColor(0, 0);
  for (const id of ids) {
    const g = figure(id); if (!MODELS.has(g)) { late.add(id); continue; } studio.add(g); g.updateMatrixWorld(true); const box = new THREE.Box3().setFromObject(g, true), c = box.getCenter(new Vector3()), d = box.getSize(new Vector3()), r = Math.hypot(Math.max(d.x, d.z * .8), d.y) / 2 + d.z * .11;
    if (id === 'broom') lens.zoom = 1.45; else lens.zoom = 1; lens.updateProjectionMatrix(); lens.position.set(c.x, c.y + r * .85, c.z + r * 3.8); lens.lookAt(c); renderer.render(studio, lens);
    const cv = document.createElement('canvas'); cv.width = cv.height = PICSIZE; cv.getContext('2d').drawImage(renderer.domElement, 0, 0); shots[id] = cv.toDataURL(); studio.remove(g);
  }
  renderer.setPixelRatio(pr); renderer.setSize(size.x, size.y, false);
}
function pic(id, c = '') { if (!shots[id]) picsWanted = true; return `<img alt="" class="${c}" data-pic="${id}"${shots[id] ? ` src="${shots[id]}"` : ''}>`; }
function fillPics(most = 3) {
  if (!picsWanted) return; const empty = [...document.querySelectorAll('img[data-pic]:not([src])')], ids = [...new Set(empty.map(i => i.dataset.pic))].filter(k => !shots[k] && !late.has(k)).slice(0, most);
  if (ids.length) shoot(ids); for (const i of empty) if (shots[i.dataset.pic]) i.src = shots[i.dataset.pic]; picsWanted = empty.some(i => !shots[i.dataset.pic]);
}
const show = (k, c = '') => ICON[k] ? icon(k, c) : pic(k, c);

let toastT = 0;
function toast(what, text = '', n = 0, ms = 2600) { const t = $('toast'); t.className = 'off'; void t.offsetWidth; t.className = ''; t.innerHTML = show(what) + (text ? `<span>${esc(text)}</span>` : '') + (n ? `<span>+${n}</span>${icon('coin', 's')}` : ''); clearTimeout(toastT); toastT = setTimeout(() => t.classList.add('off'), ms); }

let T = TEXT.en, shown = {}, closing = null;
function sheet(html, c = '', after) { letGo(); closing = after || null; $('sheet').className = c; $('sheet').innerHTML = `<button class="x" data-act="close" aria-label="${T.close}">${icon('x')}</button>${html}`; $('veil').hidden = false; $('sheet').scrollTop = 0; $('sheet').focus({ preventScroll: true }); }
function close() { const f = closing; closing = null; job = null; $('veil').hidden = true; $('sheet').innerHTML = ''; f?.(); hud(); $('view').focus({ preventScroll: true }); }
const busy = () => !$('veil').hidden;

// Signs over the world: a picture in a bubble, moved with the camera.
const tags = new Map();
function tag(id, on, html, x, y, z, c = '') {
  let t = tags.get(id); if (!on) { if (t) { t.el.remove(); tags.delete(id); } return; }
  if (!t) { t = { el: document.createElement('div'), html: '' }; $('tags').append(t.el); tags.set(id, t); }
  if (t.html !== html) { t.el.className = 'tag ' + c; t.el.innerHTML = html; t.html = html; } t.at = [x, y, z];
}
const place3 = new Vector3();
function moveTags(W, H) { for (const t of tags.values()) { place3.set(...t.at).project(camera); const x = (place3.x * .5 + .5) * W, y = (-place3.y * .5 + .5) * H, on = place3.z < 1 && x > -40 && x < W + 40 && y > 50 && y < H + 40; t.el.style.display = on ? '' : 'none'; if (on) t.el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%)`; } }

// The numbers. Logs are counted in bundles of ten and single ones.
function hud() {
  const set = (k, v, f) => { if (shown[k] !== v) { const old = shown[k]; shown[k] = v; f(old); } }, bump = e => { e.classList.remove('bump'); void e.offsetWidth; e.classList.add('bump'); };
  set('coins', S.coins, old => { $('coins').textContent = S.coins; if (old !== undefined) bump($('purse')); });
  set('logs', S.logs, old => { $('wood').innerHTML = `${pic('home.bundle')}<span>${Math.floor(S.logs / 10)}</span>${pic('home.log')}<span>${S.logs % 10}</span>`; $('wood').setAttribute('aria-label', `${T.log}: ${S.logs}`); if (old !== undefined) bump($('wood')); });
  set('crop', S.carrot + '/' + S.gourd + inside, old => { $('crop').hidden = inside || !S.carrot && !S.gourd; $('crop').innerHTML = (S.carrot ? `${pic('home.carrot')}<span>${S.carrot}</span>` : '') + (S.gourd ? `${pic('gourd')}<span>${S.gourd}</span>` : ''); if (old !== undefined) bump($('crop')); });
  const b = S.build, on = b && !ff; set('site', b ? b.to + (on ? 1 : 0) : '', () => { $('site').hidden = !b; if (b) $('site').innerHTML = `${pic(b.to === 1 ? 'home.hut' : 'house')}<div>${icon(b.to === 1 ? 'clock' : 'sun')}<i><b id="siteBar"></b></i><span class="left" id="siteLeft" role="timer"></span></div>${on && F.tests ? `<button data-act="skip">${icon('ff')}<span>${T.skip}<small>${T.skipNote}</small></span></button>` : ''}`; });
  if (b) { $('siteBar').style.width = Math.round(progress() * 100) + '%'; set('left', timeLeft(), () => { $('siteLeft').textContent = timeLeft(); }); }
  const sweeping = inside && dustLeft > 0; set('dust', sweeping ? Math.round((1 - dustLeft / dustFull) * 100) : '', () => { $('sweep').hidden = !sweeping; if (sweeping) { if (!$('sweep').firstChild) $('sweep').innerHTML = `${pic('broom')}<i><b></b></i>`; $('sweep').querySelector('b').style.width = shown.dust + '%'; } });
  set('in', inside ? 1 : 0, () => { $('things').hidden = !inside; });
}
function labels() {
  T = TEXT[F.lang] || TEXT.en; document.documentElement.lang = F.lang === 'pt' ? 'pt-BR' : F.lang; $('sheet').dir = SPEAK.rtl(F.lang) ? 'rtl' : 'ltr'; document.title = T.title; shown = {}; $('things').innerHTML = `${icon('sofa')}<span>${T.furnish}</span>`; $('menuBtn').innerHTML = icon(F.tests ? 'wrench' : F.sound ? 'loud' : 'quiet'); $('menuBtn').setAttribute('aria-label', F.tests ? T.menu : T.sound); $('pauseBtn').innerHTML = icon('pause'); $('pauseBtn').setAttribute('aria-label', { ru: 'Пауза', es: 'Pausa', pt: 'Pausa' }[F.lang] || 'Pause'); $('photoBtn').innerHTML = icon('camera'); $('photoBtn').setAttribute('aria-label', PHOTO.text().photo); $('view').setAttribute('aria-label', T.title);
  if (!$('purse').querySelector('.i')) $('purse').insertAdjacentHTML('afterbegin', icon('coin')); hud();
}
