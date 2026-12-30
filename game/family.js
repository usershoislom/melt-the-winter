// The family: one profile per child, the grown-ups' area with its PIN, the honor board. Everything stays on this device.
const FKEY = 'melt-family', FIRSTKEY = 'melt-1';
let F = null, tab = 'learn', editing = null, pad = null, sure = null, planIsle = null;
const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } }, drop(k) { try { localStorage.removeItem(k); } catch { /* nothing was kept */ } } };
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
  // Islands that were open before there was a price stay open for the family.
  if (!F.owned) { const far = Math.max(0, ...F.kids.map(k => upgrade(store.get(k.key), k.age).open || 0)); F.owned = ISLES.map((_, i) => i).filter(i => i <= far); }
}
function addKid(name, age) { const id = Math.max(0, ...F.kids.map(k => k.id)) + 1, k = { id, name, photo: '', age, key: `${FIRSTKEY}-${id}` }; F.kids.push(k); store.set(k.key, fresh()); saveF(); return k; }
function playAs(k) { if (k !== kid()) { save(); F.cur = k.id; saveF(); begin(upgrade(store.get(k.key), k.age)); if (!MODELS.all(standing())) { $('fade').classList.add('on'); unveil(); } } }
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
function enter(then) {
  if (!F.pin) return multiply(then || (() => F.offered ? parents('learn') : (F.offered = 1, saveF(), newPin(true))));
  askPin(T.pinEnter, v => { if (v === F.pin) { misses = 0; (then || parents)(then ? undefined : 'learn'); } else { if (++misses % 5 === 0) F.wait = Date.now() + 30000; wrongPin(T.pinWrong); } }, `<button class="soft" data-act="forgot">${T.pinForgot}</button>`);
}
function newPin(first) { askPin(T.pinNew, one => askPin(T.pinAgain, two => { if (one !== two) { newPin(first); wrongPin(T.pinDiff); return; } F.pin = one; saveF(); parents(first ? 'learn' : 'settings'); }), first ? `<button class="soft" data-act="tab" data-k="learn">${T.later}</button>` : ''); }
let gate = null;
function multiply(then) { const a = rnd(13, 19), b = rnd(12, 18); gate = { then, sum: a * b }; sheet(`<h2>${T.grown}</h2><p>${T.gateText}</p><form id="gate" class="row"><label for="gateIn" class="num">${a} × ${b} =</label><input id="gateIn" type="text" inputmode="numeric" autocomplete="off" maxlength="4"><button class="soft" aria-label="${T.check}">${icon('ok')}</button></form>`); $('gateIn').focus(); }

// The area itself.
const pct = n => Math.round(n * 100) + '%', TABS = { learn: 'learn', voice: 'mic', rewards: 'gift', time: 'clock', kids: 'kids', sounds: 'loud', settings: 'gear' };
const hardOnes = () => { const seen = {}; S.log.filter(l => !l.ok && l.q).forEach(l => { seen[l.q] = (seen[l.q] || 0) + 1; }); return Object.keys(seen).sort((a, b) => seen[b] - seen[a]).slice(0, 6); };
const little = n => `<span class="stars" role="img" aria-label="${n} / 8">${Array.from({ length: 8 }, (_, i) => icon(i < n ? 'star' : 'staroff')).join('')}</span>`;
const chips = (list, act, on) => `<div class="chips">${list.map((t, i) => `<button data-act="${act}" data-i="${i}"${on?.(t) ? ' aria-pressed="true"' : ''}>${esc(t)}</button>`).join('')}</div>`;
const span = n => !n ? T.nolimit : n % 60 ? n < 60 ? T.mins(n) : `${T.hours(Math.floor(n / 60))} ${T.mins(n % 60)}` : T.hours(n / 60);
const tongues = () => `<div class="picks langs">${Object.keys(LANGS).map(k => `<button data-act="speak" data-k="${k}" lang="${k}" aria-pressed="${F.lang === k}">${icon('flag-' + k)}<b>${LANGS[k][0]}</b></button>`).join('')}</div>`;
const PAGES = {
  learn() {
    const rows = SKILLS.filter(k => S.sk[k]?.solved), age = kid().age, hard = hardOnes(), i = clamp(planIsle ?? S.isle, 0, ISLES.length - 1), own = plansOf(i), mine = S.plan[i] || [];
    return `${VOICE.can() && !VOICE.on() ? `<p class="newline">${icon('mic')}<b>${T.vNew}</b><button class="soft" data-act="tab" data-k="voice">${T.vMore}</button></p>` : ''}<h3>${T.goals}</h3><p>${T.planNote}</p><div class="islepick">${ISLES.map((_, n) => `<button data-act="planIsle" data-i="${n}" aria-pressed="${n === i}" aria-label="${T.names[n]}">${n + 1}${S.plan[n]?.some(Boolean) ? '<i></i>' : ''}</button>`).join('')}</div><h4>${T.names[i]}${i === S.isle ? `. ${T.here}` : ''}</h4>
    ${own.map((k, z) => `<div class="planrow"><span class="part" style="--c:${SIGNS[z][1]}">${icon(SIGNS[z][0])}</span><label for="plan${z}">${T.signs[z]}</label><select id="plan${z}" data-z="${z}"><option value="">${T.ourChoice}: ${T.skills[k]}</option>${Object.entries(SKILL_SETS).filter(([g]) => g !== 'voice' || VOICE.on()).map(([g, list]) => `<optgroup label="${T.groups[g]}">${list.map(q => `<option value="${q}"${mine[z] === q ? ' selected' : ''}>${T.skills[q]} (${T.ages[q]})</option>`).join('')}</optgroup>`).join('')}</select></div>`).join('')}
    <div class="row"><button class="soft" data-act="advise"${mine.some(Boolean) ? '' : ' disabled'}>${T.advise(age)}</button><button class="soft" data-act="planAll"${mine.some(Boolean) ? '' : ' disabled'}>${T.planAll}</button></div>
    <h3>${T.progress}</h3>${rows.length ? `<p>${T.starsNote}</p>${rows.map(k => { const s = S.sk[k]; return `<div class="line"><b>${T.skills[k]}</b><span>${T.solved}: ${s.solved}. ${T.first}: ${pct(s.first / s.solved)}</span>${little(s.done ? 8 : s.planks)}</div>`; }).join('')}${hard.length ? `<p><b>${T.dinner}:</b> ${hard.map(esc).join(';  ')}</p>` : ''}<p>${T.days}: ${S.days.length}</p>` : `<p>${T.noTasks}</p>`}`;
  },
  // Voice is off until a grown-up turns it on here: the speech file comes, the device asks about the microphone, and there is a place to try it.
  voice() {
    const top = `<h3>${T.vTitle}</h3><p>${T.vNote}</p><p class="safe">${icon('lock')}<span>${T.vSafe}</span></p>`; if (!VOICE.can()) return top + `<p><b>${T.vNo}</b></p>`;
    const weak = VOICE.lang() === 'fr' || VOICE.lang() === 'pt' ? `<p>${T.vWeak}</p>` : '', list = `<h3>${T.vMine}</h3><p>${T.vPlan}</p>${ALOUD.map(k => `<div class="line"><b>${T.skills[k]}</b><span>${T.age}: ${T.ages[k]}</span></div>`).join('')}<p>${T.vHandNote}</p>`;
    if (getting) return top + `<div class="load"><i style="width:${Math.round(getting.part * 100)}%"></i><b>${getting.part < 1 && getting.web ? `${T.vLoading} ${Math.round(getting.part * 100)}%` : T.vPrepare}</b></div>` + list;
    if (!VOICE.on()) return top + `${VOICE.inApp() ? '' : `<p>${T.vLoad(VOICE.mb())}</p>`}${weak}${voiceTrouble ? `<p class="trouble">${T[voiceTrouble]}</p>` : ''}<button class="big" data-act="voiceOn">${icon('mic')}${T.vStart}</button>` + list;
    return top + `<p class="ready">${icon('ok')}<b>${T.vReady}</b></p>${weak}${voiceTrouble ? `<p class="trouble">${T[voiceTrouble]}</p>` : ''}<div class="voicebox try">${MIC('small')}<p id="heard" aria-live="polite">${tryText()}</p></div><p class="small" id="earNote" hidden></p><div class="row"><button class="soft" data-act="voiceOff">${T.vStop}</button>${VOICE.inApp() ? '' : `<button class="soft" data-act="voiceWipe">${T.vWipe}</button>`}</div>` + list;
  },
  rewards: () => `<h3>${T.reward}</h3><p>${T.rewardNote}</p><input id="rewardIn" type="text" maxlength="60" autocomplete="off" aria-label="${T.reward}" placeholder="${T.rewards[0]}" value="${esc(S.reward)}"><h4>${T.ideas}</h4>${chips(T.rewards, 'reward', t => t === S.reward)}
    <h3>${T.own}</h3><p>${T.ownNote(OWN)}</p>${S.own.map((g, i) => `<div class="row own"><span>${esc(g.t)}</span>${g.last === dayKey() ? `<em>${T.confirmed}</em>` : `<button class="soft" data-act="ownYes" data-i="${i}">${T.yes}</button>`}<button class="soft" data-act="ownDel" data-i="${i}" aria-label="${T.remove}">${icon('bin')}</button></div>`).join('')}<form id="ownForm" class="row"><input id="ownIn" type="text" maxlength="60" autocomplete="off" placeholder="${T.ownPh}" aria-label="${T.ownPh}"><button class="soft" aria-label="${T.add}">${icon('plus')}</button></form><h4>${T.ideas}</h4>${chips(T.goals15, 'idea', t => S.own.some(g => g.t === t))}
    <h3>${T.give}</h3><p>${T.giveNote} ${T.has(S.coins)}</p><div class="row">${[10, 50, 100].map(n => `<button class="soft pay" data-act="give" data-i="${n}">${icon('coin')}+${n}</button>`).join('')}</div>`,
  time: () => `<h3>${T.limit}</h3><p>${T.limitNote}</p><div class="picks four">${[20, 60, 120, 0].map(n => `<button data-act="limit" data-i="${n}" aria-pressed="${S.limit === n}"><b>${span(n)}</b></button>`).join('')}</div><div class="stepper"><button class="soft" data-act="limit" data-i="${Math.max(20, (S.limit || 180) - 20)}" aria-label="${T.less}"${S.limit === 20 ? ' disabled' : ''}>${icon('minus')}</button><b>${span(S.limit)}</b><button class="soft" data-act="limit" data-i="${Math.min(300, S.limit + 20)}" aria-label="${T.longer}"${S.limit && S.limit < 300 ? '' : ' disabled'}>${icon('plus')}</button></div><p>${T.spent(Math.round(S.day.s / 60))}${S.day.extra ? ` ${T.extra(S.day.extra)}` : ''}</p>${S.limit ? `<button class="soft" data-act="more">${T.today20}</button>` : ''}`,
  kids: () => editing ? editKid(editing) : `<h3>${T.cup}</h3><p>${T.kidsNote} ${T.photoNote}</p>${F.kids.map(k => { const s = kidState(k); return `<div class="kidrow">${avatar(k)}<div><b>${esc(kidName(k))}</b><span>${T.boardLine(starsOf(s), s.jobs, islesOf(s))}</span></div><button class="soft" data-act="edit" data-i="${k.id}">${icon('pen')}${T.edit}</button></div>`; }).join('')}${F.kids.length < 6 ? `<button class="soft" data-act="addKid">${icon('plus')}${T.addKid}</button>` : ''}`,
  sounds: () => `<h3>${T.tabsBig.sounds}</h3><p>${T.soundsNote}</p><button class="soft" data-act="mute" aria-pressed="${F.sound}">${icon(F.sound ? 'loud' : 'quiet')}${F.sound ? T.soundOn : T.soundOff}</button><div class="stepper"><button class="soft" data-act="volume" data-i="${F.vol - 1}" aria-label="${T.quieter}"${F.vol < 2 ? ' disabled' : ''}>${icon('minus')}</button><b role="img" aria-label="${T.volume}: ${F.vol} / ${SOUND.most}">${Array.from({ length: SOUND.most }, (_, i) => `<i class="bar${i < F.vol ? ' on' : ''}" style="height:${14 + i * 8}px"></i>`).join('')}</b><button class="soft" data-act="volume" data-i="${F.vol + 1}" aria-label="${T.louder}"${F.vol >= SOUND.most ? ' disabled' : ''}>${icon('plus')}</button></div>${SOUND.moments.map(k => `<div class="line sounds"><b>${T.sounds[k]}</b><div><button data-act="hear" data-k="${k}" data-i="-1" aria-pressed="${SOUND.which(k) < 0}" aria-label="${T.sounds[k]}: ${T.noSound}">${icon('quiet')}</button>${Array.from({ length: SOUND.count(k) }, (_, i) => `<button data-act="hear" data-k="${k}" data-i="${i}" aria-pressed="${SOUND.which(k) === i}" aria-label="${T.sounds[k]}: ${T.listen(i + 1)}">${icon('play')}${i + 1}</button>`).join('')}</div></div>`).join('')}<h3>${T.voices}</h3><p>${T.voicesNote}</p><div class="chips">${SOUND.voices.map(k => `<button data-act="voice" data-k="${k}">${icon('play')}${T.pets[k] || T.mates[k] || (k === 'elder' ? T.elder : T.hero)}</button>`).join('')}</div>`,
  settings: () => `<h3>${T.langs}</h3>${tongues()}<h3>${T.pin}</h3><p>${T.pinNote}</p><div class="row"><button class="soft" data-act="setPin">${icon('pin')}${F.pin ? T.pinChange : T.pinSet}</button>${F.pin ? `<button class="soft" data-act="noPin">${T.pinOff}</button>` : ''}</div>
    <h3>${T.islands}</h3>${OFFERS.list()}${!OFFER.live && ISLES.some((_, i) => !canLand(i)) ? `<button class="soft" data-act="peek">${T.peek}</button>` : ''}${twiceBtn('again', T.again, T.sure)}<h3>${T.resetOne}</h3><p>${T.resetNote}</p>${twiceBtn('resetKid', `${T.resetOne}: ${esc(kidName(kid()))}`, T.resetSure, kid().id)}<p class="small">${T.store}</p>`
};
const twiceBtn = (act, text, again, i = '') => `<button class="soft warn" data-act="${act}" data-i="${i}">${sure === act ? again : text}</button>`;
// Two taps for what cannot be undone.
const twice = (act, f) => { if (sure === act) { sure = null; f(); } else { sure = act; parents(tab, true); } };
function editKid(id) { const k = F.kids.find(x => x.id === id); return `<div class="editkid">${avatar(k, 'large')}<div><label class="soft file">${icon('camera')}${T.photo}<input id="photoIn" type="file" accept="image/*"></label>${k.photo ? `<button class="soft" data-act="noPhoto">${T.noPhoto}</button>` : ''}</div></div><label for="kidName">${T.name}</label><input id="kidName" type="text" maxlength="20" autocomplete="off" value="${esc(k.name)}" placeholder="${T.child(F.kids.indexOf(k) + 1)}"><button class="soft herobar" data-act="heroPage"${k === kid() ? '' : ' hidden'}>${pic('face.' + (kidState(k).hero || 'fox'))}${T.change}</button><h4>${T.age}</h4><div class="picks ages">${[4, 5, 6, 7, 8, 9, 10].map(a => `<button data-act="age" data-i="${a}" aria-pressed="${k.age === a}"><b>${a}</b></button>`).join('')}</div><p class="small">${T.photoNote}</p><button class="big" data-act="doneKid">${T.save}</button>${twiceBtn('resetKid', T.resetOne, T.resetSure, id)}${F.kids.length > 1 ? twiceBtn('delKid', T.del, T.delSure, id) : ''}`; }
function parents(which = tab, keep) {
  const top = keep ? $('sheet').scrollTop : 0; if (!keep) sure = null; if (which !== 'kids') editing = null; if (which !== 'learn') planIsle = null; tab = which; pad = gate = null;
  sheet(`<h2>${T.grown}</h2>${F.kids.length > 1 ? `<div class="chips who">${F.kids.map(k => `<button data-act="manage" data-i="${k.id}" aria-pressed="${k === kid()}">${avatar(k, 'mini')}${esc(kidName(k))}</button>`).join('')}</div>` : ''}<nav class="tabs">${Object.entries(TABS).map(([k, i]) => `<button data-act="tab" data-k="${k}" aria-pressed="${k === tab}">${icon(i)}<span>${T.tabsBig[k]}</span></button>`).join('')}</nav><div class="page">${PAGES[tab]()}</div>`, 'wide grown'); $('sheet').scrollTop = top;
}
// A photo becomes a small square picture and is kept beside the progress.
function takePhoto(file) {
  if (!file) return; const im = new Image(), url = URL.createObjectURL(file), k = F.kids.find(x => x.id === editing);
  im.onload = () => { const c = document.createElement('canvas'), m = Math.min(im.naturalWidth, im.naturalHeight); c.width = c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 256, 256); g.drawImage(im, (im.naturalWidth - m) / 2, (im.naturalHeight - m) / 2.6, m, m, 0, 0, 256, 256); URL.revokeObjectURL(url); k.photo = c.toDataURL('image/jpeg', .85); saveF(); parents('kids', true); };
  im.onerror = () => URL.revokeObjectURL(url); im.src = url;
}
function resetKid(id) { const k = F.kids.find(x => x.id === id); store.drop(k.key + '-home'); const s = kidState(k), clean = { ...fresh(), plan: s.plan, own: s.own, reward: s.reward, limit: s.limit, day: { ...s.day, jobs: 0, coins: 0 } }; if (k === kid()) { begin(clean); save(); } else store.set(k.key, clean); }
// Turning voice on: the file with a progress line, then the question about the microphone, while a grown-up holds the phone.
let getting = null, voiceTrouble = '';
const voicePage = () => { if (tab === 'voice' && document.querySelector('.grown')) parents('voice', true); };
function voiceOn() {
  if (getting) return; const lang = VOICE.lang(); getting = { part: 0, web: false }; voiceTrouble = ''; let shownPart = -1;
  const asked = VOICE.ask().then(() => '', () => 'vMic'); voicePage();
  VOICE.load((part, web) => { getting = { part, web }; const now = Math.floor(part * 50); if (now !== shownPart) { shownPart = now; voicePage(); } })
    .then(() => asked).then(trouble => { voiceTrouble = trouble; if (!trouble) F.voice = { on: true, got: { ...F.voice?.got, [lang]: 1 } }; }, () => { voiceTrouble = 'vFail'; }).then(() => { getting = null; saveF(); voicePage(); });
}
// What to say, with the flag of the language that the ear knows now.
const tryText = () => { const l = VOICE.lang(); return `${icon('flag-' + l)}<span>${T.vTry(`<b lang="${l}">${[1, 2, 7].map(n => SAY[l].n(n)[0]).join(', ')}</b>`)}</span>`; };
// A grown-up tries the ear. Below stand a few numbers about the microphone: with them a screenshot is enough to find out what is wrong.
function tryVoice() {
  if (VOICE.busy()) return VOICE.stop(); const list = numbersTo(VOICE.lang(), 20); micState('wait', T.vWait); $('earNote').hidden = true; let last = '', since = 0;
  VOICE.listen({
    phrases: list.flatMap(([, p]) => p), wait: 6000, opened: () => $('mic') && micState('on', `${icon('flag-' + VOICE.lang())}${T.vHear}`), level: v => $('mic')?.style.setProperty('--lv', v.toFixed(2)),
    words(text, end) { if (!$('heard')) return VOICE.stop(); const got = spoken(text, list).join(' '); if (!got) return; const t = performance.now(); if (got !== last) { last = got; since = t; $('heard').innerHTML = `${T.vHeard}: <b class="got">${last}</b>`; } if (end || t - since > 900) VOICE.stop(); },
    unclear() { if (!last) VOICE.stop('unclear'); },
    done(why, about) {
      const m = $('mic'); if (!m) return; m.style.setProperty('--lv', 0); if (why === 'closed') return micState('', tryText());
      micState('', last ? `${icon('ok')}${T.vHeard}: <b class="got">${last}</b>` : why === 'denied' ? T.vMic : why === 'silent' ? T.vSilent : why === 'error' ? T.vBroken : why === 'unclear' ? T.vOddTry : why === 'quiet' ? T.vQuiet : tryText());
      if (about?.rate) { $('earNote').textContent = `${about.way} · ${about.rate / 1000} kHz · ${Math.round(about.top * 100)}% · ×${about.speed.toFixed(2)} · ${VOICE.lang()}${about.text ? ' · ' + about.text : ''}`; $('earNote').hidden = false; }
    }
  });
}
const redo = () => { save(); parents(tab, true); };
Object.assign(ACT, {
  who: d => { playAs(F.kids.find(k => k.id === +d.i)); close(); }, whoAsk: () => askWho(), manage: d => { playAs(F.kids.find(k => k.id === +d.i)); parents(tab, true); }, grown: () => enter(), pin: d => { SOUND.play('button'); pinKey(d.i); }, forgot: () => multiply(() => newPin()), setPin: () => newPin(), noPin: () => { F.pin = ''; saveF(); redo(); }, tab: d => parents(d.k),
  planIsle: d => { planIsle = +d.i; parents('learn', true); }, advise: () => { S.plan = ISLES.map((_, n) => n === (planIsle ?? S.isle) ? [] : S.plan[n] || []); redo(); }, planAll: () => { const mine = S.plan[planIsle ?? S.isle], set = mine.filter(Boolean); S.plan = ISLES.map((w, n) => n === (planIsle ?? S.isle) ? mine : w.spots.map((_, z) => mine[z] || (z < mine.length ? '' : set[z % set.length]))); redo(); note(T.planAll + ' ✓'); },
  reward: d => { S.reward = T.rewards[+d.i]; redo(); }, idea: d => { const t = T.goals15[+d.i], i = S.own.findIndex(g => g.t === t); if (i >= 0) S.own.splice(i, 1); else if (S.own.length < 15) S.own.push({ t, last: '' }); redo(); }, ownYes: d => { S.own[+d.i].last = dayKey(); S.coins += OWN; SOUND.play('coin'); redo(); }, ownDel: d => { S.own.splice(+d.i, 1); redo(); }, give: d => { S.coins += +d.i; SOUND.play('coin'); redo(); },
  limit: d => { S.limit = +d.i; warned = false; redo(); }, more: () => { S.day.extra += 20 + Math.max(0, Math.ceil(-remain() / 60)); warned = false; redo(); },
  edit: d => { editing = +d.i; sure = null; parents('kids'); }, addKid: () => { editing = addKid('', 7).id; parents('kids'); }, age: d => { F.kids.find(x => x.id === editing).age = +d.i; saveF(); parents('kids', true); }, noPhoto: () => { F.kids.find(x => x.id === editing).photo = ''; saveF(); parents('kids', true); }, doneKid: () => { editing = null; parents('kids'); },
  resetKid: d => twice('resetKid', () => { resetKid(+d.i); parents(tab); note(T.resetOne + ' ✓'); }), delKid: d => twice('delKid', () => { const k = F.kids.find(x => x.id === +d.i); if (k === kid()) playAs(F.kids.find(x => x !== k)); F.kids = F.kids.filter(x => x !== k); store.drop(k.key); store.drop(k.key + '-home'); editing = null; saveF(); parents('kids'); }),
  voiceOn, voiceOff: () => { F.voice.on = false; voiceTrouble = ''; saveF(); VOICE.close(); parents('voice', true); }, voiceWipe: () => { F.voice = { on: false, got: {} }; voiceTrouble = ''; saveF(); VOICE.close(); VOICE.forget(); parents('voice', true); },
  mute: () => { F.sound = !F.sound; SOUND.set(F.sound, F.sounds, F.vol); saveF(); tab === 'sounds' && document.querySelector('.grown') ? redo() : menu(); }, volume: d => { F.vol = clamp(+d.i, 1, SOUND.most); SOUND.set(F.sound, F.sounds, F.vol); saveF(); parents('sounds', true); SOUND.play('coin', { test: true, i: Math.max(0, SOUND.which('coin')) }); }, voice: d => SOUND.voice(d.k, .9, { test: true }),
  hear: d => { F.sounds[d.k] = +d.i; saveF(); SOUND.set(F.sound, F.sounds, F.vol); SOUND.play(d.k, { test: true, i: +d.i }); document.querySelectorAll(`[data-act=hear][data-k=${d.k}]`).forEach(b => b.setAttribute('aria-pressed', b.dataset.i === d.i)); },
  peek: () => { S.open = last(); F.owned = ISLES.map((_, i) => i); saveF(); redo(); note(T.peek + ' ✓'); }, again: () => twice('again', () => { close(); begin({ ...S, ...freshIsle(), tut: Math.max(S.tut, 9) }); save(); }), speak: d => { F.lang = d.k; F.spoke = 1; voiceTrouble = ''; saveF(); S.lang = d.k; labels(); const g = document.querySelector('.grown'); if (g) parents(tab, true); else if (asking) { asking = false; close(); hello(); } else menu(); }
});
function familyInput(e) { const t = e.target; if (t.dataset.z && e.type === 'change') { const i = planIsle ?? S.isle; S.plan = ISLES.map((_, n) => S.plan[n] || []); S.plan[i] = ISLES[i].spots.map((_, z) => z === +t.dataset.z ? t.value : S.plan[i][z] || ''); redo(); } if (t.id === 'rewardIn') { S.reward = t.value.trim(); save(); } if (t.id === 'kidName') { F.kids.find(x => x.id === editing).name = t.value.trim(); saveF(); } if (t.id === 'photoIn' && e.type === 'change') takePhoto(t.files[0]); }
function familySubmit(e) { e.preventDefault(); if (e.target.dataset.form === 'hi') return ACT.hiNext(); if (e.target.id === 'gate') { if (+$('gateIn').value === gate.sum) gate.then(); else multiply(gate.then); } else { const v = $('ownIn').value.trim(); if (v && S.own.length < 15) { S.own.push({ t: v, last: '' }); redo(); } } }
