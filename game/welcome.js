// The first windows, each with one thing to do: the flag of the language, a name, a hero. The hero can be changed at any time later.
const HELLO = {
  en: { hiName: 'What is your name?', hiNote: 'A made-up name is best. It stays on this device.', hiDice: 'Another name', hiHero: 'Who will you be?', hiGo: 'Play', heroes: { fox: 'Fox', bunny: 'Bunny', cat: 'Cat', bear: 'Bear', panda: 'Panda', dino: 'Dino' }, change: 'Change hero',
    nicks: 'Comet,Sparky,Snowball,Rocket,Pancake,Pixel,Biscuit,Thunder,Muffin,Sunny,Turbo,Noodle,Star,Pepper,Captain,Bubble,Cookie,Ziggy' },
  es: { hiName: '¿Cómo te llamas?', hiNote: 'Mejor un nombre inventado. Se queda en este dispositivo.', hiDice: 'Otro nombre', hiHero: '¿Quién quieres ser?', hiGo: 'Jugar', heroes: { fox: 'Zorro', bunny: 'Conejo', cat: 'Gato', bear: 'Oso', panda: 'Panda', dino: 'Dino' }, change: 'Cambiar de héroe',
    nicks: 'Cometa,Chispa,Copito,Cohete,Churro,Pixel,Galleta,Trueno,Mango,Solete,Turbo,Fideo,Estrella,Pimienta,Capi,Burbuja,Coco,Rayo' },
  fr: { hiName: 'Comment t’appelles-tu ?', hiNote: 'Un nom inventé, c’est mieux. Il reste sur cet appareil.', hiDice: 'Un autre nom', hiHero: 'Qui veux-tu être ?', hiGo: 'Jouer', heroes: { fox: 'Renard', bunny: 'Lapin', cat: 'Chat', bear: 'Ours', panda: 'Panda', dino: 'Dino' }, change: 'Changer de héros',
    nicks: 'Comète,Flocon,Fusée,Crêpe,Pixel,Biscuit,Tonnerre,Soleil,Turbo,Nouille,Étoile,Poivre,Capitaine,Bulle,Cookie,Éclair,Noisette,Zébulon' },
  pt: { hiName: 'Qual é o seu nome?', hiNote: 'Um nome inventado é melhor. Ele fica neste aparelho.', hiDice: 'Outro nome', hiHero: 'Quem você quer ser?', hiGo: 'Jogar', heroes: { fox: 'Raposa', bunny: 'Coelho', cat: 'Gato', bear: 'Urso', panda: 'Panda', dino: 'Dino' }, change: 'Trocar de herói',
    nicks: 'Cometa,Faísca,Floquinho,Foguete,Panqueca,Pixel,Biscoito,Trovão,Mingau,Solzinho,Turbo,Estrela,Pimenta,Capitão,Bolha,Pipoca,Raio,Paçoca' },
  ru: { hiName: 'Как тебя зовут?', hiNote: 'Лучше придумать имя. Оно остаётся на этом устройстве.', hiDice: 'Другое имя', hiHero: 'Кем ты будешь?', hiGo: 'Играть', heroes: { fox: 'Лисёнок', bunny: 'Зайка', cat: 'Котик', bear: 'Мишка', panda: 'Панда', dino: 'Дино' }, change: 'Сменить героя',
    nicks: 'Комета,Искорка,Снежок,Ракета,Блинчик,Пиксель,Пончик,Гром,Кексик,Солнышко,Турбо,Звезда,Перчик,Капитан,Пузырёк,Печенька,Молния,Орешек' }
};
for (const l in HELLO) Object.assign(FAMILY[l], HELLO[l]);
let hi = null;
const nick = (not = '') => pick(T.nicks.split(',').filter(n => n !== not && !F.kids.some(k => k !== kid() && k.name === n)));
const steps3 = n => `<div class="steps3" aria-hidden="true">${[0, 1, 2].map(i => `<i class="${i < n ? 'was' : i === n ? 'on' : ''}"></i>`).join('')}</div>`;
const heroCards = act => `<div class="heroes">${HEROES.map(k => `<button data-act="${act}" data-k="${k}" aria-pressed="${S.hero === k}">${pic('hero.' + k)}<b>${T.heroes[k]}</b></button>`).join('')}</div>`;
function welcome(step = 0) {
  hi = { step }; if (step === 1 && !kid().name) kid().name = nick();
  sheet(steps3(step) + (step === 0 ? `<h2 class="mid">${icon('globe')}</h2><div class="flags">${Object.keys(LANGS).map(k => `<button data-act="hiLang" data-k="${k}" lang="${k}" aria-pressed="${k === (F.spoke ? F.lang : native)}">${icon('flag-' + k)}<b>${LANGS[k][0]}</b></button>`).join('')}</div>`
    : step === 1 ? `<h2 class="mid">${T.hiName}</h2><form class="naming" data-form="hi"><input id="hiIn" type="text" maxlength="16" autocomplete="off" autocapitalize="words" spellcheck="false" enterkeyhint="done" aria-label="${T.hiName}" value="${esc(kid().name)}"><button type="button" class="dice" data-act="hiDice" aria-label="${T.hiDice}">${icon('dice')}</button></form><div class="chips nicks">${nicks3()}</div><p class="small mid">${T.hiNote}</p><button class="big" data-act="hiNext" aria-label="${T.hiGo}">${icon('ok')}</button>`
      : `<h2 class="mid">${T.hiHero}</h2>${heroCards('hiHero')}<button class="big" data-act="hiDone">${icon('play')}${T.hiGo}</button>`), 'hi', true);
  $('sheet').setAttribute('aria-label', [T.langs, T.hiName, T.hiHero][step]);
}
const nicks3 = () => shuffle(T.nicks.split(',').filter(n => n !== kid().name)).slice(0, 5).map(n => `<button type="button" data-act="hiNick" data-k="${n}">${n}</button>`).join('');
function named(v) { kid().name = v; $('hiIn').value = v; }
// The same choice later: from the menu, the shop and the grown-ups' page of a child.
function heroPage() { sheet(`<h2>${T.change}</h2>${heroCards('beHero')}`, 'hi'); }
function be(k) { S.hero = k; dressPip(); $('sheet').querySelectorAll('.heroes button').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === k)); SOUND.play('button'); }
Object.assign(ACT, {
  hiLang: d => { F.lang = S.lang = d.k; F.spoke = 1; SOUND.play('button'); labels(); welcome(1); },
  hiDice: () => { named(nick(kid().name)); document.querySelector('.nicks').innerHTML = nicks3(); SOUND.play('button'); }, hiNick: d => { named(d.k); SOUND.play('button'); },
  hiNext: () => { kid().name = $('hiIn').value.trim() || nick(); SOUND.play('button'); saveF(); welcome(2); },
  hiHero: d => be(d.k), hiDone: () => { F.hi = 1; hi = null; saveF(); save(); SOUND.play('coin'); close(); fox.spin = .7; hello(); },
  heroPage: () => { SOUND.play('button'); heroPage(); }, beHero: d => { be(d.k); save(); setTimeout(() => { if (document.querySelector('.heroes')) { close(); fox.spin = .7; burst(hero.x, hero.z, [C.sun, C.white, C.red], 24, 1.4); } }, 450); }
});
