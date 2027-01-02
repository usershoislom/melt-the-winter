// The family: one profile per child, the grown-ups' area with its PIN, the honor board. Everything stays on this device.
const FKEY = 'melt-family', FIRSTKEY = 'melt-1';
let F = null, tab = 'learn', editing = null, pad = null, sure = null, planIsle = null;
const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set(k, v) { if (LINK.hold) return true; try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } }, drop(k) { try { localStorage.removeItem(k); } catch { /* nothing was kept */ } } };
const saveF = () => store.set(FKEY, F);
const kid = () => F.kids.find(k => k.id === F.cur) || F.kids[0];
const kidName = k => k.name || T.child(F.kids.indexOf(k) + 1);
const kidState = k => k === kid() ? S : { ...fresh(), ...upgrade(store.get(k.key), k.age) };
const avatar = (k, c = '') => k.photo ? `<img class="face ${c}" alt="" src="${k.photo}">` : pic('face.' + (kidState(k).hero || 'fox'), 'face ' + c);
function loadFamily(old) {
  F = store.get(FKEY);
  if (!F?.kids?.length) F = { v: 1, pin: '', kids: [{ id: 1, name: '', photo: '', age: 7, key: FIRSTKEY }], cur: 1, sound: old?.sound ?? true, sounds: {}, vol: 2, soft: 1, lang: old?.lang || 'en', spoke: old?.spoke || 0 };
  // The sounds were made anew and softer: earlier choices point at sounds that are gone.
  if (!F.soft) { F.soft = 1; F.sounds = {}; F.vol = 2; }
  for (const k of F.kids) if (k.photo && !/^data:image\/(jpeg|png|webp);base64,[\w+/=]+$/.test(k.photo)) k.photo = '';   // only a picture we shrank ourselves
  delete F.voice;   // tasks said aloud are gone since 2.1
  // Islands that were open before there was a price stay open for the family.
  if (!F.owned) { const far = Math.max(0, ...F.kids.map(k => upgrade(store.get(k.key), k.age).open || 0)); F.owned = ISLES.map((_, i) => i).filter(i => i <= far); }
}
function addKid(name, age) { const id = LINK.number(F.kids.map(k => k.id)), k = { id, name, photo: '', age, key: `${FIRSTKEY}-${id}`, anew: 1 }; F.kids.push(k); store.set(k.key, fresh()); saveF(); return k; }
function playAs(k) { if (k !== kid()) { save(); F.cur = k.id; saveF(); begin(upgrade(store.get(k.key), k.age)); if (!MODELS.all(standing())) { $('fade').classList.add('on'); unveil(); } } }

// The door: who plays. It opens at the start, on pause, and when a grown-up has looked at another child. While it is shut the time stands still,
// and a profile opens only with the code of its child.
let shut = false, paused = false;
// Who came in by the code: the home island, which is a page of its own, and the way back from it ask for this.
const mark = id => { try { sessionStorage.setItem('melt-in', id); } catch { /* not kept */ } }, marked = () => { try { return sessionStorage.getItem('melt-in') === String(kid().id); } catch { return true; } };
const minutesLeft = k => { const s = kidState(k), d = s.day?.d === dayKey() ? s.day : { s: 0, extra: 0 }; return s.limit ? Math.max(0, Math.ceil(((s.limit + d.extra) * 60 - d.s) / 60)) : -1; };
function door(rest = paused) {
  shut = true; paused = rest; mark(''); save(); const one = F.kids.length === 1;
  sheet(`<h2 class="mid door">${icon(paused ? 'pause' : 'kids')}<span>${paused ? T.paused : T.who}</span></h2><div class="kids">${F.kids.map(k => { const m = minutesLeft(k); return `<button data-act="who" data-i="${k.id}">${avatar(k)}<b>${esc(kidName(k))}</b><span class="left${m ? '' : ' none'}">${icon(m ? 'clock' : 'moon')}${m < 0 ? '∞' : m ? T.leftMin(m) : T.overMin}</span>${one && !k.code ? icon('play', 'mark') : icon('lock', 'mark')}</button>`; }).join('')}</div><button class="soft" data-act="grown">${icon('people')}${T.grown}</button>`, 'wide', true); $('sheet').setAttribute('aria-label', T.who);
}
// In: with the code; without one the child makes it up first, when there is somebody to keep it from.
function come(k) {
  const go = () => { shut = paused = false; mark(k.id); playAs(k); close(); if (k.anew) heroStep(k); };
  if (k.code) askPin(T.codeAsk, v => { if (v === k.code) { k.miss = 0; go(); } else { failed(k); wrongPin(T.codeWrong); } }, `<p class="small mid">${T.codeHelp}</p><button class="soft" data-act="lostCode" data-i="${k.id}">${T.codeForgot}</button>`, k, avatar(k, 'mini') + esc(kidName(k)));
  else if (F.kids.length > 1) makeCode(T.codeMine, T.codeMineNote, k, go); else go();
}
// Four digits that are chosen, seen while they are typed, and kept with a button.
function makeCode(title, note, k, then, more = '') { askDigits(title, note, k.code || '', v => { k.code = v; k.miss = k.till = 0; saveF(); then(); }, more, avatar(k, 'mini') + esc(kidName(k))); }

// The honour board: photo, name, what has been learned. Children open it from the album, grown-ups fill it in.
const learned = s => SKILLS.filter(k => s.sk[k]?.done), starsOf = s => SKILLS.reduce((n, k) => n + (s.sk[k]?.planks || 0), 0), islesOf = s => (s.saves || []).filter(v => v?.won).length + (s.won ? 1 : 0);
function board() {
  return `<div class="board">${F.kids.map(k => { const s = kidState(k), won = islesOf(s); return `<div class="honour">${icon('cup', 'top')}${avatar(k)}<b>${esc(kidName(k))}</b><p class="nums" role="img" aria-label="${T.boardLine(starsOf(s), s.jobs, won)}"><span>${icon('star')}${starsOf(s)}</span><span>${icon('learn')}${s.jobs}</span><span>${icon('flag')}${won}</span></p>${learned(s).map(n => `<em>${T.skills[n]}</em>`).join('')}${s.reward ? `<p class="prize">${icon('gift')}<span>${esc(s.reward)}</span></p>` : ''}</div>`; }).join('')}</div>`;
}

// The way in: a PIN chosen by the grown-ups, or a multiplication until there is one.
const DIGITS = () => `<div class="keys pin">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<button type="button" data-act="pin" data-i="${n}">${n}</button>`).join('')}<i></i><button type="button" data-act="pin" data-i="0">0</button><button type="button" class="del" data-act="pin" data-i="" aria-label="${T.erase}">${icon('del')}</button></div>`;
const whose = t => t ? `<p class="whose">${t}</p>` : '';
// lock: whose tries are counted, F for the PIN of the grown-ups and the child for a code.
function askPin(title, then, more = '', lock = F, head = '') { pad = { v: '', then, title, more, lock }; sheet(`${whose(head)}<h2>${title}</h2><div class="pins" role="img" aria-label="0 / 4">${'<i></i>'.repeat(4)}</div>${DIGITS()}${more}`, 'job'); resting(); }
function askDigits(title, note, v, then, more = '', head = '') { pad = { v, then, open: true }; sheet(`${whose(head)}<h2>${title}</h2><p>${note}</p>${digitBox(v)}${DIGITS()}<button class="big" id="padOk" data-act="padOk"${v.length === 4 ? '' : ' disabled'}>${icon('ok')}${T.save}</button>${more}`, 'job'); }
const digitBox = v => `<output class="digits" aria-live="polite">${[0, 1, 2, 3].map(i => `<b>${v[i] ?? ''}</b>`).join('')}</output>`;
function pinKey(d) {
  if (!pad || pad.lock && waits(pad.lock)) return; pad.v = d === '' ? pad.v.slice(0, -1) : (pad.v + d).slice(0, 4);
  if (pad.open) { document.querySelector('.digits').outerHTML = digitBox(pad.v); $('padOk').disabled = pad.v.length < 4; return; }
  const p = document.querySelector('.pins'); [...p.children].forEach((el, i) => el.classList.toggle('on', i < pad.v.length)); p.setAttribute('aria-label', `${pad.v.length} / 4`); if (pad.v.length === 4) { const { v, then } = pad; pad.v = ''; setTimeout(() => then(v), 120); }
}
const wrongPin = title => { document.querySelector('.pins').querySelectorAll('i').forEach(i => i.classList.remove('on')); shake(document.querySelector('.pins')); $('sheet').querySelector('h2').textContent = title; SOUND.play('wrong'); resting(); };
// Five wrong tries in a row cost half a minute, the next five a minute, then two, up to a quarter of an hour. It is kept, so a new start does not help.
const waits = o => { const n = (o.till || 0) - Date.now(); return n > 0 && n < 9.1e5 ? Math.ceil(n / 1000) : 0; };
function failed(o) { o.miss = (o.miss || 0) + 1; if (o.miss % 5 === 0) o.till = Date.now() + Math.min(900, 30 * 2 ** (o.miss / 5 - 1)) * 1000; saveF(); }
function resting() {
  const p = pad; if (!p?.lock) return; const keys = $('sheet').querySelector('.keys'), h = $('sheet').querySelector('h2');
  const look = () => { if (pad !== p || !keys.isConnected) return; const n = waits(p.lock); keys.inert = !!n; keys.classList.toggle('resting', !!n); if (n) { h.textContent = T.waitFor(n); setTimeout(look, 500); } else if (keys.dataset.rest) h.textContent = p.title; keys.dataset.rest = n ? 1 : ''; }; look();
}
function enter(then) {
  if (!F.pin) return multiply(then || (() => F.offered || !F.set ? parents('learn') : (F.offered = 1, saveF(), newPin(true))));
  askPin(T.pinEnter, v => { if (v === F.pin) { F.miss = 0; saveF(); then ? then() : parents('learn'); } else { failed(F); wrongPin(T.pinWrong); } }, `<button class="soft" data-act="forgot">${T.pinForgot}</button>`);
}
function newPin(first) { askDigits(T.pinNew, T.sPinNote, '', v => { F.pin = v; F.miss = F.till = 0; saveF(); parents(first ? 'learn' : 'settings'); }, first ? `<button class="soft" data-act="tab" data-k="learn">${T.later}</button>` : ''); }
let gate = null;
function codeFor(id, then) { const k = F.kids.find(x => x.id === id); makeCode(T.codeFor(esc(kidName(k))), T.codeNote, k, then); }
function multiply(then) {
  const a = rnd(13, 19), b = rnd(12, 18); gate = { then, sum: a * b }; sheet(`<h2>${T.grown}</h2><p>${T.gateText}</p><form id="gate" class="row"><label for="gateIn" class="num">${a} × ${b} =</label><input id="gateIn" type="text" inputmode="numeric" autocomplete="off" maxlength="4"><button class="soft" aria-label="${T.check}">${icon('ok')}</button></form><p class="trouble" id="gateWait" hidden></p>`);
  const g = gate, look = () => { if (gate !== g || !$('gateWait')) return; const n = waits(F.sum || {}); $('gateIn').disabled = $('gate').querySelector('button').disabled = !!n; $('gateWait').hidden = !n; if (n) { $('gateWait').textContent = T.waitFor(n); setTimeout(look, 500); } else $('gateIn').focus(); }; look();
}

// The area itself.
const pct = n => Math.round(n * 100) + '%', TABS = { learn: 'learn', progress: 'star', rewards: 'gift', time: 'clock', kids: 'kids', settings: 'gear' };
const hardOnes = () => { const seen = {}; S.log.filter(l => !l.ok && l.q).forEach(l => { seen[l.q] = (seen[l.q] || 0) + 1; }); return Object.keys(seen).sort((a, b) => seen[b] - seen[a]).slice(0, 6); };
const little = n => `<span class="stars" role="img" aria-label="${n} / 8">${Array.from({ length: 8 }, (_, i) => icon(i < n ? 'star' : 'staroff')).join('')}</span>`;
const chips = (list, act, on) => `<div class="chips">${list.map((t, i) => `<button data-act="${act}" data-i="${i}"${on?.(t) ? ' aria-pressed="true"' : ''}>${esc(t)}</button>`).join('')}</div>`;
const span = n => !n ? T.nolimit : n % 60 ? n < 60 ? T.mins(n) : `${T.hours(Math.floor(n / 60))} ${T.mins(n % 60)}` : T.hours(n / 60);
const tongues = () => `<div class="picks langs">${Object.keys(LANGS).map(k => `<button data-act="speak" data-k="${k}" lang="${k}" aria-pressed="${F.lang === k}">${icon('flag-' + k)}<b>${LANGS[k][0]}</b></button>`).join('')}</div>`;
// The same boxes stand in the first setup and in the area. s is the progress of the child, k the child.
function focusBox(s, k, wide) {
  const on = focusOf(s, k.age), at = LADDER.indexOf(advised(k.age)[0]), near = LADDER.slice(clamp(at - 2, 0, LADDER.length - 8), clamp(at - 2, 0, LADDER.length - 8) + 8), all = wide ? SKILLS : [...new Set([...advised(k.age, s.sk), ...LADDER.filter(q => near.includes(q) || on.includes(q))])];
  const one = q => `<button data-act="focus" data-k="${q}" aria-pressed="${on.includes(q)}"><span class="badge">${SKILLSIGN[q] || LOGICSIGN[q]}</span><b>${T.skills[q]}</b>${s.sk[q]?.done ? icon('star', 'got') : ''}</button>`;
  return `<div class="skills">${wide ? Object.entries(SKILL_SETS).map(([g, list]) => `<h4>${T.groups[g]}</h4>${list.map(one).join('')}`).join('') : all.map(one).join('')}</div><div class="row">${wide ? '' : `<button class="soft" data-act="focusAll">${icon('plus')}${T.sMore}</button>`}${s.focus?.length ? `<button class="soft" data-act="focusAuto">${icon('redo')}${T.focusBack}</button>` : ''}</div>`;
}
const limitBox = s => `<div class="picks four">${[20, 40, 60, 90, 0].map(n => `<button data-act="limit" data-i="${n}" aria-pressed="${s.limit === n}"><b>${span(n)}</b></button>`).join('')}</div>`;
const goalBox = s => `<div class="picks four">${[5, 10, 15, 20, 0].map(n => `<button data-act="goal" data-i="${n}" aria-pressed="${(s.goal || 0) === n}"><b>${n || T.noGoal}</b></button>`).join('')}</div>`;
const rewardBox = (s, most = 99) => `<input id="rewardIn" type="text" maxlength="60" autocomplete="off" enterkeyhint="done" aria-label="${T.reward}" placeholder="${T.rewards[0]}" value="${esc(s.reward)}"><h4>${T.ideas}</h4>${chips(T.rewards.slice(0, most), 'reward', t => t === s.reward)}`;
const moreBox = () => `<div class="row">${[10, 20, 40].map(n => `<button class="soft pay" data-act="more" data-i="${n}">${icon('clock')}${T.plusMin(n)}</button>`).join('')}</div>`;
// The last seven days: how many tasks were solved on each.
function weekBars() {
  const day = new Date(), list = Array.from({ length: 7 }, (_, i) => { const d = new Date(day.getFullYear(), day.getMonth(), day.getDate() - 6 + i); return [dayKey(d), d.toLocaleDateString(S.lang === 'pt' ? 'pt-BR' : S.lang, { weekday: 'short' })]; }), n = list.map(([k]) => S.log.filter(l => l.d === k).length), top = Math.max(S.goal || 0, 5, ...n);
  return `<div class="week" role="img" aria-label="${list.map(([, w], i) => `${w}: ${n[i]}`).join(', ')}">${list.map(([, w], i) => `<div><b>${n[i] || ''}</b><i class="${S.goal && n[i] >= S.goal ? 'full' : ''}" style="height:${Math.round(n[i] / top * 84) + 3}px"></i><span>${esc(w)}</span></div>`).join('')}</div>`;
}
const PAGES = {
  learn() {
    const i = clamp(planIsle ?? S.isle, 0, ISLES.length - 1), mine = S.plan[i] || [], any = S.plan.some(p => p?.some(k => MAKE[k]));
    return `${F.set ? '' : newCard()}<h3>${T.focus}<em class="tagged">${S.focus.length ? T.focusHand : T.focusAuto}</em></h3><p>${S.focus.length ? T.focusMax + '.' : T.sTasksNote(kid().age)} ${T.sAuto}</p>${focusBox(S, kid(), wideFocus)}
    <h3>${T.perDay}</h3><p>${T.perDayNote(DAYPRIZE)}</p>${goalBox(S)}
    <details class="fine"${planIsle !== null || any ? ' open' : ''}><summary>${T.fine}</summary><p>${T.fineNote}</p><div class="islepick">${ISLES.map((_, n) => `<button data-act="planIsle" data-i="${n}" aria-pressed="${n === i}" aria-label="${T.names[n]}">${n + 1}${S.plan[n]?.some(k => MAKE[k]) ? '<i></i>' : ''}</button>`).join('')}</div><h4>${T.names[i]}${i === S.isle ? `. ${T.here}` : ''}</h4>
    ${ISLES[i].spots.map((_, z) => `<div class="planrow"><span class="part" style="--c:${SIGNS[z][1]}">${icon(SIGNS[z][0])}</span><label for="plan${z}">${T.signs[z]}</label><select id="plan${z}" data-z="${z}"><option value="">${T.same}</option>${Object.entries(SKILL_SETS).map(([g, list]) => `<optgroup label="${T.groups[g]}">${list.map(q => `<option value="${q}"${mine[z] === q ? ' selected' : ''}>${T.skills[q]} (${T.ages[q]})</option>`).join('')}</optgroup>`).join('')}</select></div>`).join('')}
    <div class="row"><button class="soft" data-act="planAll"${mine.some(Boolean) ? '' : ' disabled'}>${T.planAll}</button><button class="soft" data-act="planNone"${any ? '' : ' disabled'}>${icon('redo')}${T.same}</button></div></details>`;
  },
  progress() {
    const rows = SKILLS.filter(k => S.sk[k]?.solved), hard = hardOnes();
    return `<h3>${T.today}</h3><p class="nums today"><span>${icon('learn')}${T.solvedOf(S.day.jobs, S.goal)}</span><span>${icon('clock')}${T.playedMin(Math.round(S.day.s / 60))}</span></p><h3>${T.week}</h3>${weekBars()}<h3>${T.skillsNow}</h3>${rows.length ? `<p>${T.starsNote}</p>${rows.map(k => { const s = S.sk[k]; return `<div class="line"><b>${T.skills[k]}</b><span>${T.solved}: ${s.solved}. ${T.first}: ${pct(s.first / s.solved)}</span>${little(s.done ? 8 : s.planks)}</div>`; }).join('')}${hard.length ? `<p class="safe">${icon('learn')}<span><b>${T.dinner}:</b> ${hard.map(esc).join(';  ')}</span></p>` : ''}<p>${T.days}: ${S.days.length}</p>` : `<p>${T.noTasks}</p>`}`;
  },
  rewards: () => `${S.owed.length ? `<h3>${T.owed}</h3><p>${T.owedNote}</p>${S.owed.map((o, i) => `<div class="row own"><span>${icon('gift')}${esc(o.r)}<small>${T.skills[o.k] || ''}</small></span><button class="soft" data-act="given" data-i="${i}">${icon('ok')}${T.given}</button></div>`).join('')}` : ''}<h3>${T.reward}</h3><p>${T.rewardNote}</p>${rewardBox(S)}
    <h3>${T.own}</h3><p>${T.ownNote(OWN)}</p>${S.own.map((g, i) => `<div class="row own"><span>${esc(g.t)}</span>${g.last === dayKey() ? `<em>${T.confirmed}</em>` : `<button class="soft" data-act="ownYes" data-i="${i}">${T.yes}</button>`}<button class="soft" data-act="ownDel" data-i="${i}" aria-label="${T.remove}">${icon('bin')}</button></div>`).join('')}<form id="ownForm" class="row"><input id="ownIn" type="text" maxlength="60" autocomplete="off" placeholder="${T.ownPh}" aria-label="${T.ownPh}"><button class="soft" aria-label="${T.add}">${icon('plus')}</button></form><h4>${T.ideas}</h4>${chips(T.goals15, 'idea', t => S.own.some(g => g.t === t))}
    <h3>${T.give}</h3><p>${T.giveNote} ${T.has(S.coins)}</p><div class="row">${[10, 50, 100].map(n => `<button class="soft pay" data-act="give" data-i="${n}">${icon('coin')}+${n}</button>`).join('')}</div>`,
  time: () => `<p class="nums today"><span>${icon('clock')}${T.spent(Math.round(S.day.s / 60))}${S.day.extra ? ` ${T.extra(S.day.extra)}` : ''}</span></p>${S.limit ? `<h3>${T.timeAdd}</h3>${moreBox()}` : ''}<h3>${T.limit}</h3><p>${T.limitNote}</p>${limitBox(S)}<div class="stepper"><button class="soft" data-act="limit" data-i="${Math.max(10, (S.limit || 180) - 10)}" aria-label="${T.less}"${S.limit === 10 ? ' disabled' : ''}>${icon('minus')}</button><b>${span(S.limit)}</b><button class="soft" data-act="limit" data-i="${Math.min(300, S.limit + 10)}" aria-label="${T.longer}"${S.limit && S.limit < 300 ? '' : ' disabled'}>${icon('plus')}</button></div><p class="small">${T.idle}</p>`,
  kids: () => editing ? editKid(editing) : `<h3>${T.cup}</h3><p>${T.kidsNote} ${T.photoNote}</p>${F.kids.map(k => { const s = kidState(k); return `<div class="kidrow">${avatar(k)}<div><b>${esc(kidName(k))}</b><span>${T.boardLine(starsOf(s), s.jobs, islesOf(s))}</span><span class="codeline">${icon('lock')}${k.code ? `${T.code}: <b>${esc(k.code)}</b>` : F.kids.length > 1 ? T.codeNone : T.codeSolo}</span></div><button class="soft" data-act="edit" data-i="${k.id}">${icon('pen')}${T.edit}</button></div>`; }).join('')}${F.kids.length < 6 ? `<button class="soft" data-act="addKid">${icon('plus')}${T.addKid}</button>` : ''}`,
  sounds: () => `<button class="soft back" data-act="tab" data-k="settings">${icon('arrow')}${T.tabsBig.settings}</button><h3>${T.tabsBig.sounds}</h3><p>${T.soundsNote}</p><button class="soft" data-act="mute" aria-pressed="${F.sound}">${icon(F.sound ? 'loud' : 'quiet')}${F.sound ? T.soundOn : T.soundOff}</button><div class="stepper"><button class="soft" data-act="volume" data-i="${F.vol - 1}" aria-label="${T.quieter}"${F.vol < 2 ? ' disabled' : ''}>${icon('minus')}</button><b role="img" aria-label="${T.volume}: ${F.vol} / ${SOUND.most}">${Array.from({ length: SOUND.most }, (_, i) => `<i class="bar${i < F.vol ? ' on' : ''}" style="height:${14 + i * 8}px"></i>`).join('')}</b><button class="soft" data-act="volume" data-i="${F.vol + 1}" aria-label="${T.louder}"${F.vol >= SOUND.most ? ' disabled' : ''}>${icon('plus')}</button></div>${SOUND.moments.map(k => `<div class="line sounds"><b>${T.sounds[k]}</b><div><button data-act="hear" data-k="${k}" data-i="-1" aria-pressed="${SOUND.which(k) < 0}" aria-label="${T.sounds[k]}: ${T.noSound}">${icon('quiet')}</button>${Array.from({ length: SOUND.count(k) }, (_, i) => `<button data-act="hear" data-k="${k}" data-i="${i}" aria-pressed="${SOUND.which(k) === i}" aria-label="${T.sounds[k]}: ${T.listen(i + 1)}">${icon('play')}${i + 1}</button>`).join('')}</div></div>`).join('')}<h3>${T.voices}</h3><p>${T.voicesNote}</p><div class="chips">${SOUND.voices.map(k => `<button data-act="voice" data-k="${k}">${icon('play')}${T.pets[k] || T.mates[k] || (k === 'elder' ? T.elder : T.hero)}</button>`).join('')}</div>`,
  settings: () => `<div class="row"><button class="soft" data-act="where">${icon('ask')}${T.whereBtn}</button><button class="soft" data-act="tab" data-k="sounds">${icon('loud')}${T.soundsBtn}</button></div><h3>${T.langs}</h3>${tongues()}<h3>${T.pin}</h3><p>${T.pinNote}</p><div class="row"><button class="soft" data-act="setPin">${icon('pin')}${F.pin ? T.pinChange : T.pinSet}</button>${F.pin ? `<button class="soft" data-act="noPin">${T.pinOff}</button>` : ''}</div>
    <h3>${T.islands}</h3>${OFFERS.list()}${!STORE && !OFFER.live && ISLES.some((_, i) => !canLand(i)) ? `<button class="soft" data-act="peek">${T.peek}</button>` : ''}${twiceBtn('again', T.again, T.sure)}${STORE ? '' : `<button class="soft" data-act="tests" aria-pressed="${!!F.tests}">${icon(F.tests ? 'ok' : 'house')}${T.testBtn}</button>`}<h3>${T.resetOne}</h3><p>${T.resetNote}</p>${twiceBtn('resetKid', `${T.resetOne}: ${esc(kidName(kid()))}`, T.resetSure, kid().id)}<p class="small">${T.store}</p><button class="soft" data-act="privacy">${icon('lock')}${privacy().title}</button>`
};
// The privacy policy, the same text as on the site. Lines that begin with "- " are a list.
const privacy = () => PRIVACY[S.lang] || PRIVACY.en;
function privacyPage() {
  const p = privacy(), body = list => list.map(x => x.startsWith('- ') ? `<li>${x.slice(2)}</li>` : `<p>${x}</p>`).join('').replace(/(<li>.*<\/li>)/, '<ul>$1</ul>');
  sheet(`<button class="soft back" data-act="tab" data-k="settings">${icon('arrow')}${T.tabsBig.settings}</button><h2>${p.title}</h2><p class="small">${p.since}</p>${p.parts.map(([h, list]) => `<h3>${h}</h3>${body(list)}`).join('')}<p><b>${PRIVACY.mail}</b></p>`, 'wide grown'); $('sheet').scrollTop = 0;
}
const twiceBtn = (act, text, again, i = '') => `<button class="soft warn" data-act="${act}" data-i="${i}">${sure === act ? again : text}</button>`;
// Two taps for what cannot be undone.
const twice = (act, f) => { if (sure === act) { sure = null; f(); } else { sure = act; parents(tab, true); } };
function editKid(id) { const k = F.kids.find(x => x.id === id); return `<div class="editkid">${avatar(k, 'large')}<div><label class="soft file">${icon('camera')}${T.photo}<input id="photoIn" type="file" accept="image/*"></label>${k.photo ? `<button class="soft" data-act="noPhoto">${T.noPhoto}</button>` : ''}</div></div><label for="kidName">${T.name}</label><input id="kidName" type="text" maxlength="20" autocomplete="off" value="${esc(k.name)}" placeholder="${T.child(F.kids.indexOf(k) + 1)}"><button class="soft herobar" data-act="heroPage"${k === kid() ? '' : ' hidden'}>${pic('face.' + (kidState(k).hero || 'fox'))}${T.change}</button><h4>${T.age}</h4><div class="picks ages">${[4, 5, 6, 7, 8, 9, 10].map(a => `<button data-act="age" data-i="${a}" aria-pressed="${k.age === a}"><b>${a}</b></button>`).join('')}</div><h4>${T.code}</h4><p>${k.code ? `<span class="digits small">${[...String(k.code)].map(c => `<b>${esc(c)}</b>`).join('')}</span>` : F.kids.length > 1 ? T.codeNone : T.codeSolo}</p><div class="row"><button class="soft" data-act="setCode" data-i="${id}">${icon('lock')}${k.code ? T.codeChange : T.codeSet}</button>${k.code ? `<button class="soft" data-act="noCode">${T.codeOff}</button>` : ''}</div><p class="small">${T.photoNote}</p><button class="big" data-act="doneKid">${T.save}</button>${twiceBtn('resetKid', T.resetOne, T.resetSure, id)}${F.kids.length > 1 ? twiceBtn('delKid', T.del, T.delSure, id) : ''}`; }
function parents(which = tab, keep) {
  const top = keep ? $('sheet').scrollTop : 0; if (!keep) sure = null; if (which !== 'kids') editing = null; if (which !== 'learn') { planIsle = null; wideFocus = false; } tab = which; pad = gate = null;
  sheet(`<h2>${T.grown}</h2>${F.kids.length > 1 ? `<div class="chips who">${F.kids.map(k => `<button data-act="manage" data-i="${k.id}" aria-pressed="${k === kid()}">${avatar(k, 'mini')}${esc(kidName(k))}</button>`).join('')}</div>` : ''}<nav class="tabs${LINK.on ? ' seven' : ''}">${Object.entries(TABS).map(([k, i]) => `<button data-act="tab" data-k="${k}" aria-pressed="${k === tab || k === 'settings' && tab === 'sounds'}">${icon(i)}<span>${T.tabsBig[k]}</span>${k === 'help' && HELP.news ? '<i class="dot"></i>' : ''}</button>`).join('')}</nav><div class="page">${PAGES[tab]()}</div>`, 'wide grown'); $('sheet').scrollTop = top;
}
// A photo becomes a small square picture and is kept beside the progress.
function takePhoto(file) {
  if (!file) return; const im = new Image(), url = URL.createObjectURL(file), k = F.kids.find(x => x.id === editing);
  im.onload = () => { const c = document.createElement('canvas'), m = Math.min(im.naturalWidth, im.naturalHeight); c.width = c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 256, 256); g.drawImage(im, (im.naturalWidth - m) / 2, (im.naturalHeight - m) / 2.6, m, m, 0, 0, 256, 256); URL.revokeObjectURL(url); k.photo = c.toDataURL('image/jpeg', .85); saveF(); parents('kids', true); };
  im.onerror = () => URL.revokeObjectURL(url); im.src = url;
}
function resetKid(id) { const k = F.kids.find(x => x.id === id); store.drop(k.key + '-home'); const s = kidState(k), clean = { ...fresh(), plan: s.plan, focus: s.focus, goal: s.goal, owed: s.owed, own: s.own, reward: s.reward, limit: s.limit, day: { ...s.day, jobs: 0, coins: 0 } }; if (k === kid()) { begin(clean); save(); } else store.set(k.key, clean); }
// The setup and the area change the same things: cared() is the progress in question, redo() keeps it and shows the page anew.
let wideFocus = false;
const cared = () => WZ?.s || S, caredKid = () => WZ?.k || kid(), redo = () => { if (WZ) { keepW(); drawSetup(true); } else { save(); parents(tab, true); } };
Object.assign(ACT, {
  who: d => come(F.kids.find(k => k.id === +d.i)), pause: () => { SOUND.play('button'); door(remain() > 0); }, grown: () => enter(), addTime: () => enter(() => { tab = 'time'; parents('time'); }),
  // The grown-ups look at another child: afterwards the door asks who plays.
  manage: d => { const k = F.kids.find(x => x.id === +d.i); if (k !== kid()) shut = true; playAs(k); parents(tab, true); }, padOk: () => { if (pad?.open && pad.v.length === 4) { SOUND.play('button'); pad.then(pad.v); } },
  lostCode: d => enter(() => codeFor(+d.i, () => door())), setCode: d => codeFor(+d.i, () => parents('kids')), noCode: () => { F.kids.find(x => x.id === editing).code = ''; saveF(); parents('kids', true); },
  focus: d => { const s = cared(), on = focusOf(s, caredKid().age), list = on.includes(d.k) ? on.filter(k => k !== d.k) : [...on, d.k]; if (list.length > MOST) return note(T.focusMax); if (!list.length) return; s.focus = list; s.plan = []; SOUND.play('button'); redo(); }, focusAuto: () => { cared().focus = []; redo(); }, focusAll: () => { wideFocus = true; redo(); },
  goal: d => { cared().goal = +d.i; redo(); }, tests: () => { F.tests = F.tests ? 0 : 1; redo(); saveF(); }, given: d => { S.owed.splice(+d.i, 1); SOUND.play('coin'); redo(); }, privacy: () => privacyPage(), where: () => sheet(`${wherePage()}<button class="big" data-act="tab" data-k="settings">${icon('ok')}</button>`, 'setup'),
  pin: d => { SOUND.play('button'); pinKey(d.i); }, forgot: () => multiply(() => newPin()), setPin: () => newPin(), noPin: () => { F.pin = ''; saveF(); redo(); }, tab: d => parents(d.k),
  planIsle: d => { planIsle = +d.i; parents('learn', true); }, planNone: () => { S.plan = []; redo(); }, planAll: () => { const mine = S.plan[planIsle ?? S.isle], set = mine.filter(Boolean); S.plan = ISLES.map((w, n) => n === (planIsle ?? S.isle) ? mine : w.spots.map((_, z) => mine[z] || (z < mine.length ? '' : set[z % set.length]))); redo(); note(T.planAll + ' ✓'); },
  reward: d => { const s = cared(), t = T.rewards[+d.i]; s.reward = s.reward === t ? '' : t; redo(); }, idea: d => { const t = T.goals15[+d.i], i = S.own.findIndex(g => g.t === t); if (i >= 0) S.own.splice(i, 1); else if (S.own.length < 15) S.own.push({ t, last: '' }); redo(); }, ownYes: d => { S.own[+d.i].last = dayKey(); S.coins += OWN; SOUND.play('coin'); redo(); }, ownDel: d => { S.own.splice(+d.i, 1); redo(); }, give: d => { S.coins += +d.i; SOUND.play('coin'); redo(); },
  limit: d => { cared().limit = +d.i; warned = false; redo(); }, more: d => { S.day.extra += +d.i + Math.max(0, Math.ceil(-remain() / 60)); warned = false; redo(); },
  edit: d => { editing = +d.i; sure = null; parents('kids'); }, addKid: () => anotherKid(() => parents('kids')), age: d => { if (WZ) { WZ.k.age = +d.i; WZ.s.limit = WZ.k.age < 7 ? 40 : 60; WZ.s.goal = WZ.k.age < 6 ? 5 : 10; redo(); return; } F.kids.find(x => x.id === editing).age = +d.i; saveF(); parents('kids', true); }, noPhoto: () => { F.kids.find(x => x.id === editing).photo = ''; saveF(); parents('kids', true); }, doneKid: () => { editing = null; parents('kids'); },
  resetKid: d => twice('resetKid', () => { resetKid(+d.i); parents(tab); note(T.resetOne + ' ✓'); }), delKid: d => twice('delKid', () => { const k = F.kids.find(x => x.id === +d.i); if (k === kid()) playAs(F.kids.find(x => x !== k)); F.kids = F.kids.filter(x => x !== k); store.drop(k.key); store.drop(k.key + '-home'); LINK.dropped(k.id); editing = null; saveF(); parents('kids'); }),
  mute: () => { F.sound = !F.sound; SOUND.set(F.sound, F.sounds, F.vol); saveF(); tab === 'sounds' && document.querySelector('.grown') ? redo() : menu(); }, volume: d => { F.vol = clamp(+d.i, 1, SOUND.most); SOUND.set(F.sound, F.sounds, F.vol); saveF(); parents('sounds', true); SOUND.play('coin', { test: true, i: Math.max(0, SOUND.which('coin')) }); }, voice: d => SOUND.voice(d.k, .9, { test: true }),
  hear: d => { F.sounds[d.k] = +d.i; saveF(); SOUND.set(F.sound, F.sounds, F.vol); SOUND.play(d.k, { test: true, i: +d.i }); document.querySelectorAll(`[data-act=hear][data-k=${d.k}]`).forEach(b => b.setAttribute('aria-pressed', b.dataset.i === d.i)); },
  peek: () => { S.open = last(); F.owned = ISLES.map((_, i) => i); saveF(); redo(); note(T.peek + ' ✓'); }, again: () => twice('again', () => { close(); begin({ ...S, ...freshIsle(), tut: Math.max(S.tut, 9) }); save(); }), speak: d => { F.lang = d.k; F.spoke = 1; saveF(); S.lang = d.k; labels(); const g = document.querySelector('.grown'); if (g) parents(tab, true); else if (asking) { asking = false; close(); hello(); } else menu(); }
});
function familyInput(e) { const t = e.target; if (t.dataset.z && e.type === 'change') { const i = planIsle ?? S.isle; S.plan = ISLES.map((_, n) => S.plan[n] || []); S.plan[i] = ISLES[i].spots.map((_, z) => z === +t.dataset.z ? t.value : S.plan[i][z] || ''); redo(); } if (t.id === 'rewardIn') { cared().reward = t.value.trim(); WZ ? keepW() : save(); } if (t.id === 'hiIn' && WZ?.k) WZ.k.name = t.value.trim().slice(0, 20); if (t.id === 'kidName') { F.kids.find(x => x.id === editing).name = t.value.trim(); saveF(); } if (t.id === 'photoIn' && e.type === 'change') takePhoto(t.files[0]); }
function familySubmit(e) { e.preventDefault(); if (e.target.dataset.form === 'hi') return $('hiIn').blur(); if (e.target.id === 'gate') { if (waits(F.sum || {})) return; if (+$('gateIn').value === gate.sum) gate.then(); else { failed(F.sum ||= {}); multiply(gate.then); } } else { const v = $('ownIn').value.trim(); if (v && S.own.length < 15) { S.own.push({ t: v, last: '' }); redo(); } } }
