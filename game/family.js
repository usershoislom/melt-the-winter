// The family: one profile per child, the grown-ups' area with its PIN, the honor board. Everything stays on this device.
const FKEY = 'melt-family', FIRSTKEY = 'melt-1';
let F = null, tab = 'learn', editing = null, pad = null, sure = null;
const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } }, drop(k) { try { localStorage.removeItem(k); } catch { /* nothing was kept */ } } };
const saveF = () => store.set(FKEY, F);
const kid = () => F.kids.find(k => k.id === F.cur) || F.kids[0];
const kidName = k => k.name || T.child(F.kids.indexOf(k) + 1);
const kidState = k => k === kid() ? S : { ...fresh(), ...(store.get(k.key) || {}) };
const avatar = (k, c = '') => k.photo ? `<img class="face ${c}" alt="" src="${k.photo}">` : pic(KINDS.animals[k.id % KINDS.animals.length], 'face ' + c);
function loadFamily(old) {
  F = store.get(FKEY);
  if (!F?.kids?.length) F = { v: 1, pin: '', kids: [{ id: 1, name: '', photo: '', age: 7, key: FIRSTKEY }], cur: 1, sound: old?.sound ?? true, sounds: {}, lang: old?.lang || 'en', spoke: old?.spoke || 0 };
}
function addKid(name, age) { const id = Math.max(0, ...F.kids.map(k => k.id)) + 1, k = { id, name, photo: '', age, key: `${FIRSTKEY}-${id}` }; F.kids.push(k); store.set(k.key, { ...fresh(), goals: goalsFor(age) }); saveF(); return k; }
function playAs(k) { if (k !== kid()) { save(); F.cur = k.id; saveF(); begin({ ...fresh(), goals: goalsFor(k.age), ...upgrade(store.get(k.key)) }); } }
function askWho() { sheet(`<div class="kids">${F.kids.map(k => `<button data-act="who" data-i="${k.id}">${avatar(k)}<b>${esc(kidName(k))}</b></button>`).join('')}</div>`, 'wide', true); $('sheet').setAttribute('aria-label', T.who); }

// The honour board: photo, name, what has been learned. Children open it from the album, grown-ups fill it in.
const learned = s => SKILLS.filter(k => s.sk[k]?.done), starsOf = s => SKILLS.reduce((n, k) => n + (s.sk[k]?.planks || 0), 0), islesOf = s => (s.saves || []).filter(v => v?.won).length + (s.won ? 1 : 0);
function board() {
  return `<div class="board">${F.kids.map(k => { const s = kidState(k), won = islesOf(s); return `<div class="honour">${icon('cup', 'top')}${avatar(k)}<b>${esc(kidName(k))}</b><p class="nums" role="img" aria-label="${T.boardLine(starsOf(s), s.jobs, won)}"><span>${icon('star')}${starsOf(s)}</span><span>${icon('learn')}${s.jobs}</span><span>${icon('flag')}${won}</span></p>${learned(s).map(n => `<em>${T.skills[n]}</em>`).join('')}${s.reward ? `<p class="prize">${icon('gift')}<span>${esc(s.reward)}</span></p>` : ''}</div>`; }).join('')}</div>`;
}

// The way in: a PIN chosen by the grown-ups, or a multiplication until there is one.
const DIGITS = () => `<div class="keys pin">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<button data-act="pin" data-i="${n}">${n}</button>`).join('')}<i></i><button data-act="pin" data-i="0">0</button><button class="del" data-act="pin" data-i="" aria-label="${T.erase}">${icon('del')}</button></div>`;
function askPin(title, then, more = '') { pad = { v: '', then, title, more }; sheet(`<h2>${title}</h2><div class="pins" role="img" aria-label="0 / 4">${'<i></i>'.repeat(4)}</div>${DIGITS()}${more}`, 'job'); }
function pinKey(d) { if (!pad || Date.now() < (F.wait || 0)) return; pad.v = d === '' ? pad.v.slice(0, -1) : (pad.v + d).slice(0, 4); const p = document.querySelector('.pins'); [...p.children].forEach((el, i) => el.classList.toggle('on', i < pad.v.length)); p.setAttribute('aria-label', `${pad.v.length} / 4`); if (pad.v.length === 4) { const { v, then } = pad; pad.v = ''; setTimeout(() => then(v), 120); } }
const wrongPin = title => { document.querySelector('.pins').querySelectorAll('i').forEach(i => i.classList.remove('on')); shake(document.querySelector('.pins')); $('sheet').querySelector('h2').textContent = title; SOUND.play('wrong'); };
let misses = 0;
function enter() {
  if (!F.pin) return multiply(() => F.offered ? parents('learn') : (F.offered = 1, saveF(), newPin(true)));
  askPin(T.pinEnter, v => { if (v === F.pin) { misses = 0; parents('learn'); } else { if (++misses % 5 === 0) F.wait = Date.now() + 30000; wrongPin(T.pinWrong); } }, `<button class="soft" data-act="forgot">${T.pinForgot}</button>`);
}
function newPin(first) { askPin(T.pinNew, one => askPin(T.pinAgain, two => { if (one !== two) { newPin(first); wrongPin(T.pinDiff); return; } F.pin = one; saveF(); parents(first ? 'learn' : 'settings'); }), first ? `<button class="soft" data-act="tab" data-k="learn">${T.later}</button>` : ''); }
let gate = null;
function multiply(then) { const a = rnd(13, 19), b = rnd(12, 18); gate = { then, sum: a * b }; sheet(`<h2>${T.grown}</h2><p>${T.gateText}</p><form id="gate" class="row"><label for="gateIn" class="num">${a} × ${b} =</label><input id="gateIn" type="text" inputmode="numeric" autocomplete="off" maxlength="4"><button class="soft" aria-label="${T.check}">${icon('ok')}</button></form>`); $('gateIn').focus(); }

// The area itself.
const pct = n => Math.round(n * 100) + '%', TABS = { learn: 'learn', rewards: 'gift', time: 'clock', kids: 'kids', sounds: 'loud', settings: 'gear' };
const hardOnes = () => { const seen = {}; S.log.filter(l => !l.ok && l.q).forEach(l => { seen[l.q] = (seen[l.q] || 0) + 1; }); return Object.keys(seen).sort((a, b) => seen[b] - seen[a]).slice(0, 6); };
const little = n => `<span class="stars" role="img" aria-label="${n} / 8">${Array.from({ length: 8 }, (_, i) => icon(i < n ? 'star' : 'staroff')).join('')}</span>`;
const chips = (list, act, on) => `<div class="chips">${list.map((t, i) => `<button data-act="${act}" data-i="${i}"${on?.(t) ? ' aria-pressed="true"' : ''}>${esc(t)}</button>`).join('')}</div>`;
const span = n => !n ? T.nolimit : n % 60 ? n < 60 ? T.mins(n) : `${T.hours(Math.floor(n / 60))} ${T.mins(n % 60)}` : T.hours(n / 60);
const tongues = () => `<div class="picks langs">${Object.keys(LANGS).map(k => `<button data-act="speak" data-k="${k}" lang="${k}" aria-pressed="${F.lang === k}"><b>${LANGS[k][0]}</b></button>`).join('')}</div>`;
const PAGES = {
  learn() {
    const rows = SKILLS.filter(k => S.sk[k]?.solved), age = kid().age, hard = hardOnes();
    return `<h3>${T.goals}</h3><p>${T.goalsNote}</p><button class="soft" data-act="advise">${T.advise(age)}</button>${Object.entries(SKILL_SETS).map(([g, list]) => `<h4>${T.groups[g]}</h4><div class="picks">${list.map(k => `<button data-act="goal" data-k="${k}" aria-pressed="${S.goals.includes(k)}"><b>${T.skills[k]}</b><span>${T.age} ${T.ages[k]}${S.sk[k]?.done ? `. ${T.learned}` : ''}</span></button>`).join('')}</div>`).join('')}
    <h3>${T.progress}</h3>${rows.length ? `<p>${T.starsNote}</p>${rows.map(k => { const s = S.sk[k]; return `<div class="line"><b>${T.skills[k]}</b><span>${T.solved}: ${s.solved}. ${T.first}: ${pct(s.first / s.solved)}</span>${little(s.done ? 8 : s.planks)}</div>`; }).join('')}${hard.length ? `<p><b>${T.dinner}:</b> ${hard.map(esc).join(';  ')}</p>` : ''}<p>${T.days}: ${S.days.length}</p>` : `<p>${T.noTasks}</p>`}`;
  },
  rewards: () => `<h3>${T.reward}</h3><p>${T.rewardNote}</p><input id="rewardIn" type="text" maxlength="60" autocomplete="off" aria-label="${T.reward}" placeholder="${T.rewards[0]}" value="${esc(S.reward)}"><h4>${T.ideas}</h4>${chips(T.rewards, 'reward', t => t === S.reward)}
    <h3>${T.own}</h3><p>${T.ownNote(OWN)}</p>${S.own.map((g, i) => `<div class="row own"><span>${esc(g.t)}</span>${g.last === dayKey() ? `<em>${T.confirmed}</em>` : `<button class="soft" data-act="ownYes" data-i="${i}">${T.yes}</button>`}<button class="soft" data-act="ownDel" data-i="${i}" aria-label="${T.remove}">${icon('bin')}</button></div>`).join('')}<form id="ownForm" class="row"><input id="ownIn" type="text" maxlength="60" autocomplete="off" placeholder="${T.ownPh}" aria-label="${T.ownPh}"><button class="soft" aria-label="${T.add}">${icon('plus')}</button></form><h4>${T.ideas}</h4>${chips(T.goals15, 'idea', t => S.own.some(g => g.t === t))}
    <h3>${T.give}</h3><p>${T.giveNote} ${T.has(S.coins)}</p><div class="row">${[10, 50, 100].map(n => `<button class="soft pay" data-act="give" data-i="${n}">${icon('coin')}+${n}</button>`).join('')}</div>`,
  time: () => `<h3>${T.limit}</h3><p>${T.limitNote}</p><div class="picks four">${[20, 60, 120, 0].map(n => `<button data-act="limit" data-i="${n}" aria-pressed="${S.limit === n}"><b>${span(n)}</b></button>`).join('')}</div><div class="stepper"><button class="soft" data-act="limit" data-i="${Math.max(20, (S.limit || 180) - 20)}" aria-label="${T.less}"${S.limit === 20 ? ' disabled' : ''}>${icon('minus')}</button><b>${span(S.limit)}</b><button class="soft" data-act="limit" data-i="${Math.min(300, S.limit + 20)}" aria-label="${T.longer}"${S.limit && S.limit < 300 ? '' : ' disabled'}>${icon('plus')}</button></div><p>${T.spent(Math.round(S.day.s / 60))}${S.day.extra ? ` ${T.extra(S.day.extra)}` : ''}</p>${S.limit ? `<button class="soft" data-act="more">${T.today20}</button>` : ''}`,
  kids: () => editing ? editKid(editing) : `<h3>${T.cup}</h3><p>${T.kidsNote} ${T.photoNote}</p>${F.kids.map(k => { const s = kidState(k); return `<div class="kidrow">${avatar(k)}<div><b>${esc(kidName(k))}</b><span>${T.boardLine(starsOf(s), s.jobs, islesOf(s))}</span></div><button class="soft" data-act="edit" data-i="${k.id}">${icon('pen')}${T.edit}</button></div>`; }).join('')}${F.kids.length < 6 ? `<button class="soft" data-act="addKid">${icon('plus')}${T.addKid}</button>` : ''}`,
  sounds: () => `<h3>${T.tabsBig.sounds}</h3><p>${T.soundsNote}</p><button class="soft" data-act="mute" aria-pressed="${F.sound}">${icon(F.sound ? 'loud' : 'quiet')}${F.sound ? T.soundOn : T.soundOff}</button>${SOUND.moments.map(k => `<div class="line sounds"><b>${T.sounds[k]}</b><div>${Array.from({ length: SOUND.count(k) }, (_, i) => `<button data-act="hear" data-k="${k}" data-i="${i}" aria-pressed="${SOUND.which(k) === i}" aria-label="${T.sounds[k]}: ${T.listen(i + 1)}">${icon('play')}${i + 1}</button>`).join('')}</div></div>`).join('')}`,
  settings: () => `<h3>${T.langs}</h3>${tongues()}<h3>${T.pin}</h3><p>${T.pinNote}</p><div class="row"><button class="soft" data-act="setPin">${icon('pin')}${F.pin ? T.pinChange : T.pinSet}</button>${F.pin ? `<button class="soft" data-act="noPin">${T.pinOff}</button>` : ''}</div>
    <h3>${T.islands}</h3>${S.open < ISLES.length - 1 ? `<button class="soft" data-act="peek">${T.peek}</button>` : ''}${twiceBtn('again', T.again, T.sure)}<h3>${T.resetOne}</h3><p>${T.resetNote}</p>${twiceBtn('resetKid', `${T.resetOne}: ${esc(kidName(kid()))}`, T.resetSure, kid().id)}<p class="small">${T.store}</p>`
};
const twiceBtn = (act, text, again, i = '') => `<button class="soft warn" data-act="${act}" data-i="${i}">${sure === act ? again : text}</button>`;
// Two taps for what cannot be undone.
const twice = (act, f) => { if (sure === act) { sure = null; f(); } else { sure = act; parents(tab, true); } };
function editKid(id) { const k = F.kids.find(x => x.id === id); return `<div class="editkid">${avatar(k, 'large')}<div><label class="soft file">${icon('camera')}${T.photo}<input id="photoIn" type="file" accept="image/*"></label>${k.photo ? `<button class="soft" data-act="noPhoto">${T.noPhoto}</button>` : ''}</div></div><label for="kidName">${T.name}</label><input id="kidName" type="text" maxlength="20" autocomplete="off" value="${esc(k.name)}" placeholder="${T.child(F.kids.indexOf(k) + 1)}"><h4>${T.age}</h4><div class="picks ages">${[4, 5, 6, 7, 8, 9, 10].map(a => `<button data-act="age" data-i="${a}" aria-pressed="${k.age === a}"><b>${a}</b></button>`).join('')}</div><p class="small">${T.photoNote}</p><button class="big" data-act="doneKid">${T.save}</button>${twiceBtn('resetKid', T.resetOne, T.resetSure, id)}${F.kids.length > 1 ? twiceBtn('delKid', T.del, T.delSure, id) : ''}`; }
function parents(which = tab, keep) {
  const top = keep ? $('sheet').scrollTop : 0; if (!keep) sure = null; if (which !== 'kids') editing = null; tab = which; pad = gate = null;
  sheet(`<h2>${T.grown}</h2>${F.kids.length > 1 ? `<div class="chips who">${F.kids.map(k => `<button data-act="manage" data-i="${k.id}" aria-pressed="${k === kid()}">${avatar(k, 'mini')}${esc(kidName(k))}</button>`).join('')}</div>` : ''}<nav class="tabs">${Object.entries(TABS).map(([k, i]) => `<button data-act="tab" data-k="${k}" aria-pressed="${k === tab}">${icon(i)}<span>${T.tabsBig[k]}</span></button>`).join('')}</nav><div class="page">${PAGES[tab]()}</div>`, 'wide grown'); $('sheet').scrollTop = top;
}
// A photo becomes a small square picture and is kept beside the progress.
function takePhoto(file) {
  if (!file) return; const im = new Image(), url = URL.createObjectURL(file), k = F.kids.find(x => x.id === editing);
  im.onload = () => { const c = document.createElement('canvas'), m = Math.min(im.naturalWidth, im.naturalHeight); c.width = c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 256, 256); g.drawImage(im, (im.naturalWidth - m) / 2, (im.naturalHeight - m) / 2.6, m, m, 0, 0, 256, 256); URL.revokeObjectURL(url); k.photo = c.toDataURL('image/jpeg', .85); saveF(); parents('kids', true); };
  im.onerror = () => URL.revokeObjectURL(url); im.src = url;
}
function resetKid(id) { const k = F.kids.find(x => x.id === id), s = kidState(k), clean = { ...fresh(), goals: s.goals, own: s.own, reward: s.reward, limit: s.limit, day: { ...s.day, jobs: 0, coins: 0 } }; if (k === kid()) { begin(clean); save(); } else store.set(k.key, clean); }
const redo = () => { save(); parents(tab, true); };
Object.assign(ACT, {
  who: d => { playAs(F.kids.find(k => k.id === +d.i)); close(); }, whoAsk: () => askWho(), manage: d => { playAs(F.kids.find(k => k.id === +d.i)); parents(tab, true); }, grown: enter, pin: d => { SOUND.play('button'); pinKey(d.i); }, forgot: () => multiply(() => newPin()), setPin: () => newPin(), noPin: () => { F.pin = ''; saveF(); redo(); }, tab: d => parents(d.k),
  advise: () => { S.goals = goalsFor(kid().age); redo(); }, goal: d => { const on = S.goals.includes(d.k); if (on ? S.goals.length < 2 : S.goals.length >= MOST_GOALS) return note(on ? T.oneGoal : T.sixGoals); S.goals = on ? S.goals.filter(k => k !== d.k) : [...S.goals, d.k]; redo(); },
  reward: d => { S.reward = T.rewards[+d.i]; redo(); }, idea: d => { const t = T.goals15[+d.i], i = S.own.findIndex(g => g.t === t); if (i >= 0) S.own.splice(i, 1); else if (S.own.length < 15) S.own.push({ t, last: '' }); redo(); }, ownYes: d => { S.own[+d.i].last = dayKey(); S.coins += OWN; SOUND.play('coin'); redo(); }, ownDel: d => { S.own.splice(+d.i, 1); redo(); }, give: d => { S.coins += +d.i; SOUND.play('coin'); redo(); },
  limit: d => { S.limit = +d.i; warned = false; redo(); }, more: () => { S.day.extra += 20 + Math.max(0, Math.ceil(-remain() / 60)); warned = false; redo(); },
  edit: d => { editing = +d.i; sure = null; parents('kids'); }, addKid: () => { editing = addKid('', 7).id; parents('kids'); }, age: d => { const k = F.kids.find(x => x.id === editing); const untouched = kidState(k).goals.join() === goalsFor(k.age).join(); k.age = +d.i; saveF(); if (untouched) { if (k === kid()) S.goals = goalsFor(k.age); else store.set(k.key, { ...kidState(k), goals: goalsFor(k.age) }); } parents('kids', true); }, noPhoto: () => { F.kids.find(x => x.id === editing).photo = ''; saveF(); parents('kids', true); }, doneKid: () => { editing = null; parents('kids'); },
  resetKid: d => twice('resetKid', () => { resetKid(+d.i); parents(tab); note(T.resetOne + ' ✓'); }), delKid: d => twice('delKid', () => { const k = F.kids.find(x => x.id === +d.i); if (k === kid()) playAs(F.kids.find(x => x !== k)); F.kids = F.kids.filter(x => x !== k); store.drop(k.key); editing = null; saveF(); parents('kids'); }),
  mute: () => { F.sound = !F.sound; SOUND.set(F.sound, F.sounds); saveF(); tab === 'sounds' && document.querySelector('.grown') ? redo() : menu(); }, hear: d => { F.sounds[d.k] = +d.i; saveF(); SOUND.set(F.sound, F.sounds); const loop = ['melt', 'fire', 'fan', 'air'].includes(d.k); SOUND.play(d.k, { test: true, i: +d.i }).then(p => { if (loop && p) setTimeout(() => p.g.gain.setTargetAtTime(0, p.s.context.currentTime, .2), 2500); }); document.querySelectorAll(`[data-act=hear][data-k=${d.k}]`).forEach(b => b.setAttribute('aria-pressed', b.dataset.i === d.i)); },
  peek: () => { S.open = ISLES.length - 1; redo(); note(T.peek + ' ✓'); }, again: () => twice('again', () => { close(); begin({ ...S, ...freshIsle(), tut: 9 }); save(); }), speak: d => { F.lang = d.k; F.spoke = 1; saveF(); S.lang = d.k; labels(); const g = document.querySelector('.grown'); if (g) parents(tab, true); else if (asking) { asking = false; close(); hello(); } else menu(); }
});
function familyInput(e) { const t = e.target; if (t.id === 'rewardIn') { S.reward = t.value.trim(); save(); } if (t.id === 'kidName') { F.kids.find(x => x.id === editing).name = t.value.trim(); saveF(); } if (t.id === 'photoIn' && e.type === 'change') takePhoto(t.files[0]); }
function familySubmit(e) { e.preventDefault(); if (e.target.id === 'gate') { if (+$('gateIn').value === gate.sum) gate.then(); else multiply(gate.then); } else { const v = $('ownIn').value.trim(); if (v && S.own.length < 15) { S.own.push({ t: v, last: '' }); redo(); } } }
