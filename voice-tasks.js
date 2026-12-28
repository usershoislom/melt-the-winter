// The tasks that are said aloud: making them. Nothing here draws or listens. SAY knows how everything is called.
//   sayNum     a number is shown, the child says it
//   sayCount   things are counted aloud and light up one by one: by one, later by 2, 5 and 10
//   sayName    a picture, the child names it
//   sayLetter  a letter and a few pictures: say the one that begins with it
//   sayAbc     neighbours in the alphabet, said in order
//   sayRead    a written word is read aloud, and its picture appears
//   sayMath    a sum with a spoken answer
// v: what has to be said, a number, a picture or a list. touch: the same task without a voice, { list, ans: place in the list }.
const EASY = ['pet.bunny', 'pet.bear', 'pet.pig', 'find.duck', 'find.fish', 'find.star', 'item.apple', 'house', 'boat', 'find.key', 'decor.train', 'flower', 'item.cake', 'balloon'],
  HARD = ['pet.hedgehog', 'pet.squirrel', 'pet.camel', 'pet.parrot', 'palm', 'cactus', 'gourd', 'rocket', 'find.bell', 'pet.crab', 'pet.owl'];
const plainLetter = w => w.normalize('NFD').replace(/([AEIOUaeiouCc])[\u0300-\u036f]/g, '$1').normalize('NFC')[0];
const beginsWith = (lang, id, c) => SAY[lang].items[id].some(w => plainLetter(w) === c);
const touchList = (right, others, n) => { const list = shuffle([right, ...shuffle([...new Set(others)].filter(o => o !== right)).slice(0, n - 1)]); return { list, ans: list.indexOf(right) }; };
const known = lang => SAY[lang] ? lang : 'en';
Object.assign(MAKE, {
  sayNum(lv, lang) { const v = lv === 1 ? rnd(0, 10) : lv === 2 ? rnd(11, 20) : rnd(21, 100), top = [10, 20, 100][lv - 1]; return { kind: 'vnum', lang: known(lang), v, ans: v, touch: touchList(v, Array.from({ length: 24 }, () => clampTo(v + pick([-1, 1]) * (lv === 3 && Math.random() < .5 ? 10 : rnd(1, 3)), lv === 3 ? 11 : 0, top)), 4) }; },
  sayCount(lv, lang) { const by = lv < 3 ? 1 : pick([2, 5, 10]), n = lv === 1 ? rnd(3, 5) : lv === 2 ? rnd(6, 10) : 5; return { kind: 'vcount', lang: known(lang), by, v: Array.from({ length: n }, (_, i) => (i + 1) * by), ans: n * by, what: pick(GOODS) }; },
  sayName(lv, lang) {
    lang = known(lang); const all = Object.keys(SAY[lang].items), v = pick(lv === 1 ? EASY : lv === 3 ? HARD : all.filter(k => !EASY.includes(k) && !HARD.includes(k))), first = plainLetter(SAY[lang].items[v][0]);
    return { kind: 'vname', lang, v, ans: v, touch: touchList(first, Object.keys(SAY[lang].letters).filter(c => !beginsWith(lang, v, c)), 4) };
  },
  sayLetter(lv, lang) {
    lang = known(lang); const all = Object.keys(SAY[lang].items), v = pick(lv === 1 ? EASY : all), c = plainLetter(SAY[lang].items[v][0]), touch = touchList(v, all.filter(k => !beginsWith(lang, k, c)), [3, 4, 6][lv - 1]);
    return { kind: 'vfirst', lang, letter: c, v, ans: v, touch };
  },
  sayAbc(lv, lang) {
    lang = known(lang); const abc = ABC[lang], n = lv === 1 ? 4 : 5, from = [];
    for (let i = 0; i + n <= (lv === 1 ? Math.ceil(abc.length / 2) : abc.length); i++) if ([...abc.slice(i, i + n)].every(c => SAY[lang].letters[c])) from.push(i);
    const i = pick(from), v = [...abc.slice(i, i + n)]; return { kind: 'vabc', lang, v, ans: v.join(''), gaps: lv === 3 ? shuffle([1, 2, 3, 4]).slice(0, 2) : [], mix: shuffle(v) };
  },
  sayRead(lv, lang) {
    lang = known(lang); const all = Object.keys(SAY[lang].items), size = k => { const n = SAY[lang].items[k][0].length; return n < 5 ? 1 : n < 7 ? 2 : 3; }, few = all.filter(k => size(k) === lv), v = pick(few.length > 4 ? few : all.filter(k => size(k) <= Math.max(2, lv)));
    return { kind: 'vread', lang, word: SAY[lang].items[v][0], v, ans: v, touch: touchList(v, all, 4) };
  },
  sayMath(lv, lang) { const t = MAKE[lv === 3 ? 'times' : lv === 2 ? pick(['add20', 'sub20']) : Math.random() < .6 ? 'add10' : 'sub20'](lv === 3 ? 1 : lv === 2 ? 2 : 1); return { ...t, lang: known(lang), aloud: true }; }
});
// What may be said in a task, as [value, phrases]. The recogniser gets the phrases, spoken() gives back the values.
const numbersTo = (lang, top) => Array.from({ length: top + 1 }, (_, v) => [v, SAY[lang].n(v)]);
function choicesFor(t) {
  const L = SAY[t.lang];
  if (t.kind === 'vabc') return Object.entries(L.letters);
  if (t.kind === 'vcount') return numbersTo(t.lang, Math.min(100, t.ans + 2 * t.by));
  if (t.kind === 'vname' || t.kind === 'vfirst' || t.kind === 'vread') return Object.entries(L.items);
  return numbersTo(t.lang, (t.v ?? t.ans) <= 20 ? 30 : 100);
}
// Finds what was said among what may be said. choices: [value, phrases]. Gives the values in the order they were heard, longest phrase first.
function spoken(text, choices) {
  const said = text.split(' ').filter(Boolean), list = choices.flatMap(([v, names]) => names.map(p => [p.split(' '), v])).sort((a, b) => b[0].length - a[0].length), out = [];
  for (let i = 0; i < said.length;) { const hit = list.find(([p]) => p.every((w, k) => said[i + k] === w)); if (hit) { out.push(hit[1]); i += hit[0].length; } else i++; }
  return out;
}
// Thirteen and thirty sound almost the same, also to a grown-up.
const nearly = (lang, a, b) => a === b || lang === 'en' && [[a, b], [b, a]].some(([x, y]) => x > 12 && x < 20 && y === (x - 10) * 10);
// Was the answer said? got: the values heard in one go. Someone who runs through every number does not get it.
const saidIt = (t, got) => got.length < 4 && got.some(g => t.kind === 'vfirst' ? beginsWith(t.lang, g, t.letter) : typeof g === 'number' ? nearly(t.lang, g, t.v ?? t.ans) : g === t.v);
// A row that is said in order: how far the child is after these words. One skipped word in a row is forgiven, because the ear loses some.
function rowAt(t, text, at, skipped = 0) {
  // Numbers are read whole first, so that the five in "twenty five" is not a five.
  const said = t.kind === 'vabc' ? text.split(' ') : spoken(text, choicesFor(t)), fits = (v, s) => t.kind === 'vabc' ? SAY[t.lang].letters[v].includes(s) : nearly(t.lang, s, v);
  for (const s of said) { if (at >= t.v.length) break; if (fits(t.v[at], s)) at++; else if (!skipped && at && at + 1 < t.v.length && fits(t.v[at + 1], s)) { at += 2; skipped = 1; } }
  return [at, skipped];
}
