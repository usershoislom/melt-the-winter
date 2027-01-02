// The first setup, made by a grown-up in short windows: each has one question, and an answer that fits is already chosen, so a tap on "Next" is enough.
// Then the child gets the game and picks a hero. The same windows serve for another child, and for families that played before there was a setup.
const HELLO = {
  en: { hiDice: 'Another name', hiHero: 'Who will you be?', hiGo: 'Play', heroes: { fox: 'Fox', bunny: 'Bunny', cat: 'Cat', bear: 'Bear', panda: 'Panda', dino: 'Dino' }, change: 'Change hero',
    nicks: 'Comet,Sparky,Snowball,Rocket,Pancake,Pixel,Biscuit,Thunder,Muffin,Sunny,Turbo,Noodle,Star,Pepper,Captain,Bubble,Cookie,Ziggy' },
  es: { hiDice: 'Otro nombre', hiHero: '¿Quién quieres ser?', hiGo: 'Jugar', heroes: { fox: 'Zorro', bunny: 'Conejo', cat: 'Gato', bear: 'Oso', panda: 'Panda', dino: 'Dino' }, change: 'Cambiar de héroe',
    nicks: 'Cometa,Chispa,Copito,Cohete,Churro,Pixel,Galleta,Trueno,Mango,Solete,Turbo,Fideo,Estrella,Pimienta,Capi,Burbuja,Coco,Rayo' },
  fr: { hiDice: 'Un autre nom', hiHero: 'Qui veux-tu être ?', hiGo: 'Jouer', heroes: { fox: 'Renard', bunny: 'Lapin', cat: 'Chat', bear: 'Ours', panda: 'Panda', dino: 'Dino' }, change: 'Changer de héros',
    nicks: 'Comète,Flocon,Fusée,Crêpe,Pixel,Biscuit,Tonnerre,Soleil,Turbo,Nouille,Étoile,Poivre,Capitaine,Bulle,Cookie,Éclair,Noisette,Zébulon' },
  pt: { hiDice: 'Outro nome', hiHero: 'Quem você quer ser?', hiGo: 'Jogar', heroes: { fox: 'Raposa', bunny: 'Coelho', cat: 'Gato', bear: 'Urso', panda: 'Panda', dino: 'Dino' }, change: 'Trocar de herói',
    nicks: 'Cometa,Faísca,Floquinho,Foguete,Panqueca,Pixel,Biscoito,Trovão,Mingau,Solzinho,Turbo,Estrela,Pimenta,Capitão,Bolha,Pipoca,Raio,Paçoca' },
  ru: { hiDice: 'Другое имя', hiHero: 'Кем ты будешь?', hiGo: 'Играть', heroes: { fox: 'Лисёнок', bunny: 'Зайка', cat: 'Котик', bear: 'Мишка', panda: 'Панда', dino: 'Дино' }, change: 'Сменить героя',
    nicks: 'Комета,Искорка,Снежок,Ракета,Блинчик,Пиксель,Пончик,Гром,Кексик,Солнышко,Турбо,Звезда,Перчик,Капитан,Пузырёк,Печенька,Молния,Орешек' }
};
for (const l in HELLO) Object.assign(FAMILY[l], HELLO[l]);
const nick = (not = '') => pick(T.nicks.split(',').filter(n => n !== not && !F.kids.some(k => k.name === n)));
const heroCards = act => `<div class="heroes">${HEROES.map(k => `<button data-act="${act}" data-k="${k}" aria-pressed="${S.hero === k}">${pic('hero.' + k)}<b>${T.heroes[k]}</b></button>`).join('')}</div>`;

// WZ: the windows that are open now. steps: [what, child]; at: which one; k and s: the child of this window and the child's progress; end: what comes after the last.
let WZ = null;
const LOGICSIGN = { clock: icon('clock'), pattern: '●▲●▲', odd: '●●▲●', shadow: '★ ★', pairs: '▲ ▲' };
function setup(steps, end, from) { WZ = { steps, at: 0, end, from }; wideFocus = false; openStep(0); }
const keepW = () => { if (!WZ?.k) return; if (WZ.k === kid()) save(); else store.set(WZ.k.key, WZ.s); saveF(); };
function openStep(at) {
  if (at >= WZ.steps.length) { const { end } = WZ; WZ = null; pad = null; return end(); }
  WZ.at = at; const k = WZ.steps[at][1]; WZ.k = k || null; WZ.s = k ? kidState(k) : null; wideFocus = false; drawSetup();
}
function drawSetup(stay) {
  const top = stay ? $('sheet').scrollTop : 0, [what] = WZ.steps[WZ.at], n = WZ.steps.length, next = `<div class="goon">${WZ.at ? `<button class="soft prev" data-act="wBack" aria-label="${T.sBack}">${icon('arrow')}</button>` : ''}<button class="big" data-act="wNext">${what === 'reward' && !WZ.s.reward ? T.sSkip : T.sNext}${icon('arrow')}</button></div>`;
  pad = null; if (what === 'pin' || what === 'code') pad = { v: what === 'pin' ? F.pin : WZ.k.code || '', open: true, then: v => { if (what === 'pin') { F.pin = v; F.miss = F.till = 0; } else { WZ.k.code = v; WZ.k.miss = WZ.k.till = 0; } saveF(); openStep(WZ.at + 1); } };
  const keys = skip => `${digitBox(pad.v)}${DIGITS()}<div class="goon">${WZ.at ? `<button class="soft prev" data-act="wBack" aria-label="${T.sBack}">${icon('arrow')}</button>` : ''}<button class="big" id="padOk" data-act="padOk"${pad.v.length === 4 ? '' : ' disabled'}>${T.sNext}${icon('arrow')}</button></div><button class="soft" data-act="wSkip">${skip}</button>`;
  const page = {
    lang: () => `<h2 class="mid">${icon('globe')}</h2><div class="flags">${SPEAK.list(native).map(k => `<button data-act="wLang" data-k="${k}" lang="${k}" aria-pressed="${k === (F.spoke ? F.lang : native)}">${SPEAK.mark(k)}<b>${LANGS[k][0]}</b></button>`).join('')}</div>`,
    kid: () => `<h2>${T.sKid}</h2><form class="naming" data-form="hi"><input id="hiIn" type="text" maxlength="20" autocomplete="off" autocapitalize="words" spellcheck="false" enterkeyhint="done" aria-label="${T.name}" value="${esc(WZ.k.name)}"><button type="button" class="dice" data-act="hiDice" aria-label="${T.hiDice}">${icon('dice')}</button></form><p class="small">${T.sKidNote}</p><h4>${T.age}</h4><div class="picks ages">${[4, 5, 6, 7, 8, 9, 10].map(a => `<button data-act="age" data-i="${a}" aria-pressed="${WZ.k.age === a}"><b>${a}</b></button>`).join('')}</div>${next}${WZ.from === 'first' && WZ.at === 1 ? HELP.have() : ''}`,
    meet: () => `<h2>${T.hMeet}</h2><div class="kidrow">${avatar(WZ.k, 'large')}<div><b>${T.age}: ${WZ.k.age}</b><span>${T.boardLine(starsOf(WZ.s), WZ.s.jobs, islesOf(WZ.s))}</span></div></div><form class="naming" data-form="hi"><input id="hiIn" type="text" maxlength="20" autocomplete="off" autocapitalize="words" spellcheck="false" enterkeyhint="done" aria-label="${T.name}" placeholder="${T.name}" value="${esc(WZ.k.name)}"></form><p class="small">${T.hMeetNote}</p>${next}`,
    tasks: () => `<h2>${T.sTasks(esc(kidName(WZ.k)))}</h2><p>${T.sTasksNote(WZ.k.age)}</p>${focusBox(WZ.s, WZ.k, wideFocus)}<p class="small">${T.sAuto}</p>${next}`,
    time: () => `<h2>${T.sTime}</h2><h4>${icon('clock')}${T.limit}</h4>${limitBox(WZ.s)}<p class="small">${T.sTimeNote}</p><h4>${icon('learn')}${T.perDay}</h4>${goalBox(WZ.s)}<p class="small">${T.perDayNote(SHOP.prize)}</p>${next}`,
    reward: () => `<h2>${T.sReward}</h2><p>${T.sRewardNote}</p>${rewardBox(WZ.s, 6)}${next}`,
    pin: () => `<h2>${T.sPin}</h2><p>${T.sPinNote}</p>${keys(T.sPinLater)}`,
    code: () => `<h2>${T.codeFor(esc(kidName(WZ.k)))}</h2><p>${T.codeNote}</p>${keys(T.codeLater)}`,
    help: HELP.step, enter: HELP.come,
    where: () => `${wherePage()}${WZ.from === 'first' ? `<button class="soft" data-act="wKid">${icon('plus')}${T.sAnother}</button>` : ''}<div class="goon"><button class="big" data-act="wNext">${WZ.from === 'area' ? icon('ok') : icon('play') + T.sGive}</button></div>`
  };
  sheet(`<div class="setupbar"><div class="steps3" role="img" aria-label="${WZ.at + 1} / ${n}">${WZ.steps.map((_, i) => `<i class="${i < WZ.at ? 'was' : i === WZ.at ? 'on' : ''}"></i>`).join('')}</div>${what === 'lang' ? '' : `<span>${icon('people')}${T.sBy}</span>`}</div>${page[what]()}`, 'setup', true);
  $('sheet').scrollTop = top;
}
const wherePage = () => `<h2>${T.sWhere}</h2><p class="path">${icon('gear')}${icon('arrow')}<b>${T.sPath}</b></p><ul class="where">${[['learn', T.tab1, T.wTasks], ['star', T.tab2, T.wProgress], ['gift', T.tabsBig.rewards, T.wReward], ['clock', T.tabsBig.time, T.wTime], ['moon', T.wOver, T.wOverNote], ['pause', T.pause, T.wPause]].map(([i, a, b]) => `<li>${icon(i)}<span><b>${a}:</b> ${b}</span></li>`).join('')}</ul>`;
const stepsOf = k => [['kid', k], ['tasks', k], ['time', k], ['reward', k]], codeless = () => F.kids.filter(k => !k.code).map(k => ['code', k]);

// The very first start.
function welcome() {
  const k = kid(); if (!k.name) k.name = nick(); if (k.anew === undefined) { k.anew = 1; S.limit = 60; S.goal = 10; }
  setup([['lang'], ...stepsOf(k), ['pin'], ...HELP.steps(), ['where']], () => { F.hi = F.set = F.offered = 1; saveF(); save(); handOver(); }, 'first');
}
// After signing in on a new device: the progress is here, the names, the PIN and the codes are not, because they never leave a device.
function signedIn() { setup([...F.kids.filter(k => !k.name).map(k => ['meet', k]), ...(F.pin ? [] : [['pin']]), ...(F.kids.length > 1 ? codeless() : []), ['where']], () => { F.meet = 0; saveF(); handOver(); }, 'old'); }
// The child's turn: with one child at once the heroes, with more the door, where each finds the own picture.
function handOver() { if (F.kids.length > 1) return door(); shut = false; kid().anew ? heroStep(kid()) : close(); }
function heroStep(k) { sheet(`<h2 class="mid">${T.hiHero}</h2>${heroCards('hiHero')}<button class="big" data-act="hiDone">${icon('play')}${T.hiGo}</button>`, 'hi', true); $('sheet').setAttribute('aria-label', T.hiHero); k.anew = 1; }
// One more child. then: where to go afterwards. Children without a code get one now, so that nobody plays in the profile of another.
function anotherKid(then) {
  if (F.kids.length > 5) return; const k = addKid(nick(), 7); store.set(k.key, { ...fresh(), goal: 10 }); editing = null;
  setup(stepsOf(k), () => setup(codeless(), then, 'area'), 'area');
}
// Families that played before: the same windows for every child, with what is set now already chosen. Nothing of the progress changes.
function setupAll(then) { setup([...F.kids.flatMap(stepsOf), ...(F.kids.length > 1 ? codeless() : []), ...(F.pin ? [] : [['pin']]), ...HELP.steps(), ['where']], () => { F.set = F.offered = 1; saveF(); then(); }, 'old'); }
const newCard = () => `<div class="newcard">${icon('people')}<div><b>${T.newT}</b><p>${T.newN}</p></div><button class="soft" data-act="setAll">${T.newGo}</button></div>`;
function offerSetup() { sheet(`<div class="happy">${icon('people', 'huge')}<h2 style="margin:0">${T.newT}</h2><p>${T.newN}</p></div><button class="big" data-act="setAll">${T.newGo}${icon('arrow')}</button><button class="soft" data-act="setLater">${T.later}</button>`, '', true); }

function heroPage() { sheet(`<h2>${T.change}</h2>${heroCards('beHero')}`, 'hi'); }
function be(k) { S.hero = k; dressPip(); $('sheet').querySelectorAll('.heroes button').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === k)); SOUND.play('button'); }
const nameNow = () => { const i = $('hiIn'); if (i && WZ?.k) WZ.k.name = i.value.trim() || nick(); };
Object.assign(ACT, {
  wLang: async (d, b) => { b?.setAttribute('aria-busy', 'true'); await SPEAK.load(d.k); if (b && !b.isConnected) return; F.lang = S.lang = d.k; F.spoke = 1; if (T.nicks && Object.values(FAMILY).some(f => f.nicks.split(',').includes(kid().name))) kid().name = ''; labels(); if (!kid().name) kid().name = nick(); SOUND.play('button'); saveF(); openStep(1); },
  wNext: () => { nameNow(); keepW(); SOUND.play('button'); openStep(WZ.at + 1); }, wBack: () => { nameNow(); keepW(); SOUND.play('button'); openStep(WZ.at - 1); }, wSkip: () => { SOUND.play('button'); openStep(WZ.at + 1); },
  wKid: () => { const { end } = WZ; F.set = F.hi = F.offered = 1; saveF(); anotherKid(() => setup([['where']], end, 'first')); },
  setAll: () => { const go = () => setupAll(() => shut || F.kids.length > 1 ? door() : close()); document.querySelector('.grown') || !F.pin ? go() : enter(go); }, setLater: () => { F.later = 1; saveF(); close(); },
  hiDice: () => { WZ.k.name = nick(WZ.k.name); $('hiIn').value = WZ.k.name; SOUND.play('button'); },
  hiHero: d => be(d.k), hiDone: () => { kid().anew = 0; saveF(); save(); SOUND.play('coin'); close(); fox.spin = .7; hello(); },
  heroPage: () => { SOUND.play('button'); heroPage(); }, beHero: d => { be(d.k); save(); setTimeout(() => { if (document.querySelector('.heroes')) { close(); fox.spin = .7; burst(hero.x, hero.z, [C.sun, C.white, C.red], 24, 1.4); } }, 450); }
});
