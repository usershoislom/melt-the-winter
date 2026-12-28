// The tasks: making them, levels, mastery, and coming back to missed ones. Nothing here draws or reads the screen.
// A task: { k: skill, lv: 1 to 3, kind, ans, ... }. kind says how it is shown and answered:
//   sum    a row of amounts and signs with one empty box: parts [number | sign | null], ans is a number
//   sign   two amounts, the answer is <, = or >
//   row    a train of numbers with one empty wagon
//   clock  a clock face, the answer is one of opts
//   letter a picture, the answer is one of opts
//   pattern, odd, shadow   pictures, the answer is the place in opts
//   pairs  cards that lie face down
//   scales pictures of a balance, ans is a number
// The tasks that are said aloud are in voice-tasks.js.
const SKILL_SETS = {
  math: ['add10', 'add20', 'sub20', 'add100', 'sub100', 'groups', 'times', 'divide', 'chain'],
  number: ['compare', 'row', 'clock', 'letter'],
  logic: ['pattern', 'odd', 'shadow', 'pairs', 'scales'],
  voice: ['sayName', 'sayCount', 'sayNum', 'sayLetter', 'sayAbc', 'sayMath', 'sayRead']
};
const SKILLS = Object.values(SKILL_SETS).flat(), LOGIC = SKILL_SETS.logic, ALOUD = SKILL_SETS.voice;
// Every part of every island trains one skill. Our own choice follows this ladder: a child starts at the step for the age,
// five skills take turns on one island, and the next islands go on a little higher. Grown-ups can change any part.
// When they turned voice on, one part in four is a task that is said aloud.
const LADDER = ['add10', 'pattern', 'compare', 'odd', 'letter', 'shadow', 'add20', 'row', 'sub20', 'pairs', 'groups', 'scales', 'add100', 'clock', 'times', 'sub100', 'chain', 'divide'], AGESTEP = { 4: 0, 5: 0, 6: 0, 7: 5, 8: 8, 9: 11, 10: 13 };
function planFor(age, isle, parts, voice) { const from = Math.min(LADDER.length - 5, (AGESTEP[age] ?? 5) + Math.floor(isle * .55)), five = LADDER.slice(from, from + 5), first = five.findIndex(k => !LOGIC.includes(k)); return Array.from({ length: parts }, (_, i) => voice && i % 4 === 1 ? ALOUD[(Math.max(0, (AGESTEP[age] ?? 5) >> 2) + isle + (i >> 2)) % ALOUD.length] : five[(first + i) % 5]); }
const rnd = (lo, hi) => lo + Math.floor(Math.random() * (hi - lo + 1));
const pick = list => list[rnd(0, list.length - 1)];
const shuffle = list => { const l = list.slice(); for (let i = l.length - 1; i > 0; i--) { const j = rnd(0, i); [l[i], l[j]] = [l[j], l[i]]; } return l; };

// What is counted, and what logic tasks are made of. Every name is a picture in the game.
const GOODS = ['item.jar', 'tool.0.1', 'item.apple', 'item.snowball', 'item.cake', 'find.star', 'find.acorn', 'find.shell', 'find.duck', 'find.fish', 'find.bell', 'find.mitten', 'gourd', 'mushroom'];
const KINDS = {
  animals: ['pet.bunny', 'pet.penguin', 'pet.bear', 'pet.pig', 'pet.chick', 'pet.hedgehog', 'pet.owl', 'pet.squirrel', 'pet.turtle', 'pet.frog', 'pet.camel', 'pet.parrot', 'pet.crab', 'pet.elephant', 'pet.monkey'],
  clothes: ['wear.hat', 'wear.crown', 'wear.party', 'wear.bow', 'find.mitten', 'wear.wizard', 'boot.0'],
  houses: ['house', 'barn', 'mill', 'light', 'pyramid'],
  rides: ['decor.train', 'boat', 'balloon', 'digger', 'rocket', 'ufo'],
  plants: ['pine', 'palm', 'cactus', 'birch', 'mushroom', 'flower']
};
const LETTERS = { // the first letter of every animal's name comes from the texts; these are the letters offered beside it
  en: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', es: 'ABCDEFGHIJLMNOPRSTUVZ', fr: 'ABCDEFGHIJLMNOPQRSTUVZ', pt: 'ABCDEFGHIJLMNOPQRSTUVXZ', ru: 'АБВГДЕЁЖЗИКЛМНОПРСТУФХЦЧШЭЮЯ'
};

const MAKE = {
  add10(lv) { const a = rnd(1, lv === 1 ? 4 : 8), b = rnd(1, lv === 1 ? 5 - a : 10 - a); return lv === 3 ? need(a, b) : sum(a, '+', b); },
  add20(lv) { let a, b; if (lv === 1) { a = rnd(2, 7); b = rnd(2, 10 - a); } else { a = rnd(4, 9); b = rnd(11 - a, 9); } return lv === 3 ? need(a, b) : sum(a, '+', b); },
  sub20(lv) { let a, b; if (lv === 1) { a = rnd(5, 10); b = rnd(2, a - 2); } else if (lv === 2) { a = rnd(12, 19); b = rnd(2, a - 10); } else { a = rnd(11, 17); b = rnd(a - 9, 9); } return sum(a, '−', b); },
  add100(lv) {
    let a, b; if (lv === 1) { a = rnd(2, 8) * 10 + rnd(1, 6); b = rnd(2, 9 - a % 10); }
    else { const u = lv === 2 ? rnd(1, 6) : rnd(4, 9), t = rnd(1, 5); a = t * 10 + u; b = rnd(1, 8 - t) * 10 + (lv === 2 ? rnd(1, 9 - u) : rnd(11 - u, 9)); }
    return sum(a, '+', b);
  },
  sub100(lv) {
    let a, b; if (lv === 1) { a = rnd(3, 9) * 10; b = rnd(1, a / 10 - 1) * 10; }
    else { const u = lv === 2 ? rnd(2, 9) : rnd(1, 7), t = rnd(3, 9); a = t * 10 + u; b = rnd(1, t - 2) * 10 + (lv === 2 ? rnd(1, u) : rnd(u + 1, 9)); }
    return sum(a, '−', b);
  },
  groups(lv) { return sum(rnd(2, [3, 4, 5][lv - 1]), '×', rnd(3, lv === 3 ? 6 : 5)); },
  times(lv) { return sum(rnd(2, 9), '×', pick([[2, 5, 10], [3, 4], [6, 7, 8, 9]][lv - 1])); },
  divide(lv) { const b = lv === 1 ? 2 : lv === 2 ? rnd(2, 5) : rnd(3, 9), q = lv === 1 ? rnd(1, 5) : lv === 2 ? rnd(2, 5) : rnd(3, 9); return sum(b * q, '÷', b); },
  chain(lv) {
    const top = [10, 20, 50][lv - 1], a = rnd(2, top / 2), b = rnd(2, top - a), c = lv === 1 ? rnd(1, Math.min(4, a + b - 1)) : rnd(2, Math.min(top / 2, a + b - 1));
    return { kind: 'sum', parts: [a, '+', b, '−', c, '=', null], ans: a + b - c };
  },
  compare(lv) {
    const top = [10, 20, 100][lv - 1], a = rnd(1, top); let b = Math.random() < .2 ? a : clampTo(a + pick([-1, 1]) * rnd(1, Math.max(2, top / 5)), 1, top);
    if (lv === 3 && Math.random() < .4) b = clampTo(+String(a).split('').reverse().join('') || a, 1, top);
    return { kind: 'sign', a, b, opts: ['<', '=', '>'], ans: a < b ? '<' : a > b ? '>' : '=' };
  },
  row(lv) {
    const d = lv === 1 ? 1 : lv === 2 ? pick([2, 5, 10]) : pick([3, 4, -1, -2, -5, -10]), n = 5, from = d > 0 ? rnd(lv === 2 ? 0 : 1, lv === 1 ? 14 : lv === 2 ? 5 : 12) * (lv === 2 ? d : 1) : -d * rnd(n, n + 4) + (d === -1 ? 6 : 0), list = Array.from({ length: n }, (_, i) => from + d * i), hole = lv === 1 ? rnd(2, 4) : rnd(1, 4);
    return { kind: 'row', list, hole, ans: list[hole] };
  },
  clock(lv) {
    const say = (h, m) => `${h}:${String(m).padStart(2, '0')}`, steps = [[0], [0, 30], [0, 5, 10, 15, 20, 25, 35, 40, 45, 50, 55]][lv - 1], h = rnd(1, 12), m = lv === 2 && Math.random() < .7 ? 30 : pick(steps), opts = new Set([say(h, m)]);
    if (m) opts.add(say(h % 12 + 1, m)); if (m % 60 && m >= 5 && lv === 3) opts.add(say(m / 5 || 12, h % 12 * 5));
    while (opts.size < 4) opts.add(say(rnd(1, 12), pick(steps)));
    return { kind: 'clock', h, m, opts: shuffle([...opts]), ans: say(h, m) };
  },
  letter(lv, lang, names) {
    const who = pick(KINDS.animals), word = names[who.slice(4)].normalize('NFD').replace(/([AEIOUaeiouCc])[\u0300-\u036f]/g, '$1').normalize('NFC').toUpperCase(), first = word[0], all = LETTERS[lang] || LETTERS.en, at = all.indexOf(first), opts = new Set([first]);
    if (lv === 3) for (const c of word.slice(1)) if (all.includes(c) && opts.size < 3) opts.add(c);
    while (opts.size < (lv === 1 ? 3 : 4)) opts.add(lv === 1 ? pick([...all]) : all[(at + rnd(-6, 6) + all.length) % all.length]);
    return { kind: 'letter', who, opts: shuffle([...opts]), ans: first };
  },
  pattern(lv) {
    const plan = pick([['AB', 'AB', 'ABC'], ['AAB', 'ABB', 'ABC', 'ABCB'], ['AABB', 'ABAC', 'AABC', 'ABBC']][lv - 1]), what = shuffle(Object.values(KINDS).flat().concat(GOODS).filter((v, i, l) => l.indexOf(v) === i)).slice(0, 4), len = lv === 1 ? 5 : 7, list = Array.from({ length: len + 1 }, (_, i) => what['ABCD'.indexOf(plan[i % plan.length])]), right = list.pop();
    const opts = shuffle([...new Set([right, ...what])].slice(0, lv === 1 ? 3 : 4));
    return { kind: 'pattern', list, opts, ans: opts.indexOf(right) };
  },
  odd(lv) {
    const names = shuffle(Object.keys(KINDS)); let opts;
    if (lv === 1) { const [a, b] = shuffle(KINDS[names[0]]); opts = [a, a, a, b]; }
    else opts = [...shuffle(KINDS[names[0]]).slice(0, lv === 2 ? 3 : 5), pick(KINDS[names[1]].filter(v => !KINDS[names[0]].includes(v)))];
    const odd = opts[opts.length - 1]; opts = shuffle(opts); return { kind: 'odd', opts, ans: opts.indexOf(odd) };
  },
  shadow(lv) {
    const from = lv === 3 ? KINDS.animals : lv === 2 ? pick(Object.values(KINDS)) : null, all = from ? shuffle(from) : shuffle(Object.values(KINDS)).map(l => pick(l)), opts = all.slice(0, lv === 1 ? 3 : 4), ans = rnd(0, opts.length - 1);
    return { kind: 'shadow', what: opts[ans], opts, ans };
  },
  pairs(lv) { const n = [3, 4, 6][lv - 1], what = shuffle([...KINDS.animals, ...GOODS]).slice(0, n); return { kind: 'pairs', cards: shuffle([...what, ...what]), ans: n }; },
  scales(lv) {
    const [x, y] = shuffle(GOODS);
    if (lv === 1) { const w = rnd(2, 9); return { kind: 'scales', rows: [[[[x, 1]], [w]]], ask: [[x, 1]], ans: w }; }
    if (lv === 2) { const w = rnd(2, 6), n = rnd(2, 3); return { kind: 'scales', rows: [[[[x, n]], [w * n]]], ask: [[x, 1]], ans: w }; }
    const w = rnd(2, 5), v = rnd(1, 6); return { kind: 'scales', rows: [[[[x, 2]], [w * 2]], [[[x, 1], [y, 1]], [w + v]]], ask: [[y, 1]], ans: v };
  }
};
const clampTo = (v, a, b) => Math.max(a, Math.min(b, v));
const RESULT = { '+': (a, b) => a + b, '−': (a, b) => a - b, '×': (a, b) => a * b, '÷': (a, b) => a / b };
const sum = (a, sign, b) => ({ kind: 'sum', parts: [a, sign, b, '=', null], ans: RESULT[sign](a, b) });
const need = (a, b) => ({ kind: 'sum', parts: [a, '+', null, '=', a + b], ans: b });

// One line that names a task: for the report, and to know it again.
function signs(t) {
  return t.kind === 'sum' ? t.parts.map(p => p ?? '?').join(' ').replace(/ = \?$/, '') : t.kind === 'sign' ? `${t.a} ? ${t.b}` : t.kind === 'row' ? t.list.map((n, i) => i === t.hole ? '?' : n).join(', ') : t.kind === 'clock' ? t.ans : t.kind === 'letter' ? t.ans + ' ' + t.who : t.v !== undefined ? t.k + ' ' + t.v + (t.what || '') : t.kind + ' ' + (t.list || t.opts || t.cards || t.rows?.flat(3) || []).join(' ');
}
const NUMBERS = new Set(['sum', 'sign', 'row', 'clock', 'scales']);   // tasks that can be asked again in the report as text
function makeTask(k, lv, lang = 'en', names = {}) { return { k, lv, good: shuffle(GOODS).slice(0, 2), ...MAKE[k](lv, lang, names) }; }
const newSkill = () => ({ lv: 1, up: 0, down: 0, last: [], planks: 0, done: 0, solved: 0, first: 0 });

// A missed task returns after at least three other ones.
function nextTask(S, k, names) {
  const s = S.sk[k] ||= newSkill(), due = S.miss.find(m => m.k === k && m.t && (m.t.lang || S.lang) === S.lang && S.n - m.at >= 3);
  if (due) return due.t;
  let t, tries = 0;
  do t = makeTask(k, s.lv, S.lang, names); while (tries++ < 20 && S.prev && S.prev === signs(t));
  return t;
}
// Record a finished task. Returns true when it completes the skill.
function record(S, t, firstTry, ms) {
  const s = S.sk[t.k] ||= newSkill(), id = signs(t);
  S.n++; S.prev = id; s.solved++;
  S.log.push({ d: dayKey(), k: t.k, q: NUMBERS.has(t.kind) && t.kind !== 'scales' ? id : '', ok: firstTry ? 1 : 0, s: Math.round(ms / 1000) });
  if (S.log.length > 400) S.log.shift();
  S.miss = S.miss.filter(m => m.t && !(m.k === t.k && signs(m.t) === id));
  if (firstTry) {
    s.first++; s.up++; s.down = 0;
    if (s.up >= 2 && s.lv < 3) { s.lv++; s.up = 0; }
  } else {
    if (t.kind !== 'pairs') S.miss.push({ k: t.k, t, at: S.n });
    s.up = 0; s.down++;
    if (s.down >= 2 && s.lv > 1) { s.lv--; s.down = 0; }
  }
  // Mastery: 8 of the last 10 tasks above level 1 solved on the first try. Stars never disappear.
  if (t.lv > 1) { s.last.push(firstTry ? 1 : 0); if (s.last.length > 10) s.last.shift(); }
  s.planks = Math.max(s.planks, s.last.reduce((x, y) => x + y, 0));
  if (s.planks >= 8 && !s.done) { s.done = Date.now(); return true; }
  return false;
}
function dayKey(d = new Date()) { return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }
