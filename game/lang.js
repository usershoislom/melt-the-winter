// The languages. English, Spanish, French, Portuguese and Russian are part of the code (text-*.js). Every other one is a pack, lang/<code>.json,
// that comes only when somebody chooses it. A pack holds the words by the place of the English ones ("F.pin"); what it lacks is shown in English.
//   code: [own name, locale, { rtl: read from right to left, sign: a letter for the picture where no flag fits, back: the colour behind it }]
const LANGS = {
  en: ['English', 'en-US'], es: ['Español', 'es-US'], fr: ['Français', 'fr-FR'], pt: ['Português', 'pt-BR'], ru: ['Русский', 'ru-RU'],
  uz: ['Özbekça', 'uz-UZ'], ar: ['العربية', 'ar', { rtl: 1, sign: 'ع', back: '#1f8a5b' }], kk: ['Қазақша', 'kk-KZ'], ky: ['Кыргызча', 'ky-KG'], tg: ['Тоҷикӣ', 'tg-TJ'], tk: ['Türkmençe', 'tk-TM'],
  tr: ['Türkçe', 'tr-TR'], az: ['Azərbaycanca', 'az-AZ'], de: ['Deutsch', 'de-DE'], it: ['Italiano', 'it-IT'], pl: ['Polski', 'pl-PL'], uk: ['Українська', 'uk-UA'], id: ['Bahasa Indonesia', 'id-ID'], vi: ['Tiếng Việt', 'vi-VN'], ja: ['日本語', 'ja-JP'],
  zh: ['中文', 'zh-CN', { sign: '文', back: '#d0303a' }], ko: ['한국어', 'ko-KR', { sign: '한', back: '#2f6fb8' }], hi: ['हिन्दी', 'hi-IN', { sign: 'अ', back: '#e07a1f' }], fa: ['فارسی', 'fa-IR', { rtl: 1, sign: 'ف', back: '#2f8a7a' }],
  nl: ['Nederlands', 'nl-NL'], ro: ['Română', 'ro-RO'], cs: ['Čeština', 'cs-CZ'], hu: ['Magyar', 'hu-HU'], el: ['Ελληνικά', 'el-GR'], sv: ['Svenska', 'sv-SE'], ms: ['Bahasa Melayu', 'ms-MY'], tl: ['Filipino', 'fil-PH'], th: ['ไทย', 'th-TH'], bn: ['বাংলা', 'bn-BD'],
  sw: ['Kiswahili', 'sw-KE', { sign: 'Sw', back: '#3a7d3a' }], ur: ['اردو', 'ur-PK', { rtl: 1, sign: 'ٹ', back: '#2a6e4a' }]
};
const SPEAK = (() => {
  const packs = {}, made = {}, inside = l => ['en', 'es', 'fr', 'pt', 'ru'].includes(l), isGame = typeof FAMILY !== 'undefined';
  const roots = () => isGame ? { T: TEXT.en, F: FAMILY.en, N: NAMES.en, P: PRIVACY.en } : { H: TEXT.en };
  // {0} is the first number or name. {0|one|many} takes the form the language needs for the number. "a || b" is b when the last number is missing.
  const PLURAL = ['zero', 'one', 'two', 'few', 'many', 'other'];
  const fillIn = (t, l, a) => (t.includes(' || ') ? t.split(' || ')[a.at(-1) ? 0 : 1] : t).replace(/\{(\d)(?:\|([^}]*))?\}/g, (_, i, forms) => {
    if (!forms) return a[i]; const list = forms.split('|'), rule = new Intl.PluralRules(l), cases = PLURAL.filter(c => rule.resolvedOptions().pluralCategories.includes(c)); return list[Math.min(list.length - 1, Math.max(0, cases.indexOf(rule.select(+a[i]))))];
  });
  // The words of the pack in the shape of the English ones. Lines with the same English words stand in the pack only once.
  function shape(root, en, l) {
    const words = packs[l], same = new Map(), learn = (o, p) => { for (const k in o) { const v = o[k], at = `${p}.${k}`; if (v && typeof v === 'object') learn(v, at); else if (words[at] && !same.has(String(v))) same.set(String(v), words[at]); } };
    for (const [r, o] of Object.entries({ ...roots(), [root]: en })) learn(o, r);
    const make = (o, p) => { const out = Array.isArray(o) ? [] : {}; for (const k in o) { const v = o[k], at = `${p}.${k}`; if (v && typeof v === 'object') { out[k] = make(v, at); continue; } const t = words[at] ?? same.get(String(v)); out[k] = t === undefined ? p === 'F.ages' ? v.replace(' to ', '–') : v : typeof v === 'function' ? (...a) => fillIn(t, l, a) : t; } return out; };
    return make(en, root);
  }
  const has = l => inside(l) || !!packs[l];
  return {
    has, rtl: l => has(l) && !!LANGS[l]?.[2]?.rtl,
    put(l, words) {
      packs[l] = words; for (const k in made) delete made[k]; if (!isGame) { TEXT[l] = shape('H', TEXT.en, l); return; }
      TEXT[l] = shape('T', TEXT.en, l); FAMILY[l] = shape('F', FAMILY.en, l); NAMES[l] = shape('N', NAMES.en, l); if (words['P.title']) PRIVACY[l] = shape('P', PRIVACY.en, l); if (words.letters) LETTERS[l] = words.letters.replace(/ /g, '');
    },
    // Brings the pack of a language when it is not there yet.
    async load(l) { if (!has(l) && LANGS[l]) this.put(l, JSON.parse(new TextDecoder().decode(await NET.get(`lang/${l}.json`)))); },
    // At the start: the words of the chosen language. On a very bad line the game begins in English and changes over when they come.
    start() { const l = NET.lang; if (!l || has(l) || !LANGS[l]) return Promise.resolve(); let late = false; return Promise.race([this.load(l).then(() => { if (late) labels(); }).catch(e => console.warn('language:', e.message)), new Promise(r => setTimeout(r, 8000))]).then(() => { late = true; }); },
    // Words that stand in their own table of languages (the shop, the photo): the same from the pack.
    of: (root, table, l) => table[l] || (packs[l] ? made[root + l] ||= shape(root, table.en, l) : table.en),
    // The first letter of a word as a child learns it: no accents that are not letters of their own, a consonant and not the vowel sign before it, in Korean a letter and not a syllable.
    letter(word, l, all) {
      const up = word.toLocaleUpperCase(l), bare = s => all.includes(s) ? s : [/[\u0300\u0301\u0303\u0309\u0323]/g, /[\u0300-\u036f]/g].map(r => s.normalize('NFD').replace(r, '').normalize('NFC')).find(x => all.includes(x)) || s;
      const c = up.replace(/^[เแโใไ]/, '')[0], jamo = c.normalize('NFD').charCodeAt(0) - 0x1100; return jamo >= 0 && jamo < 19 ? 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'[jamo] : bare(c);
    },
    // Days and dates. Browsers do not know all our languages, and the Uzbek of most of them is the old spelling, so packs bring the names of the days.
    day: (d, l) => packs[l]?.['D.' + d.getDay()] || d.toLocaleDateString(LANGS[l][1], { weekday: 'short' }),
    date: (d, l, how) => inside(l) ? d.toLocaleDateString(LANGS[l][1], { day: 'numeric', month: how }) : `${d.getDate()}.${String(d.getMonth() + 1).padStart(2, '0')}`,
    money: (n, l, currency = 'USD') => new Intl.NumberFormat(inside(l) ? LANGS[l][1] : 'en-US', { style: 'currency', currency }).format(n),
    mark: l => ICON['flag-' + l] ? icon('flag-' + l) : `<svg class="i" viewBox="0 0 32 32" aria-hidden="true"><rect x="1" y="6" width="30" height="20" rx="3" fill="${LANGS[l][2].back}"/><text x="16" y="21.500" text-anchor="middle" font-size="15" font-weight="700" fill="#fff" font-family="system-ui,sans-serif">${LANGS[l][2].sign}</text></svg>`,
    // The languages to choose from: the one of the device first, then English and the others by their own names.
    list: first => Object.keys(LANGS).sort((a, b) => (b === first) - (a === first) || (b === 'en') - (a === 'en') || LANGS[a][0].localeCompare(LANGS[b][0]))
  };
})();
