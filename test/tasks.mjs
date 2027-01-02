// Checks thousands of tasks of every kind. Run: node test/tasks.mjs
import fs from 'fs';
import vm from 'vm';
const game = new URL('../game/', import.meta.url), read = f => fs.readFileSync(new URL(f, game), 'utf8'), box = vm.createContext({});
vm.runInContext(read('math.js') + read('text.js') + ['es', 'fr', 'pt'].map(l => read(`text-${l}.js`)).join('') + read('lang.js') + read('models.js') + ';this.api={SKILLS,MAKE,makeTask,signs,record,nextTask,newSkill,TEXT,KINDS,GOODS,MODEL_HEAD,advised,focusOf,LADDER,LETTERS}', box);
const { SKILLS, makeTask, signs, record, nextTask, TEXT, KINDS, GOODS, MODEL_HEAD, advised, focusOf, LADDER, LETTERS } = box.api;
let bad = 0, n = 0; const fail = (...m) => { if (bad++ < 20) console.log('FAIL', ...m); };
for (const m of [...Object.values(KINDS).flat(), ...GOODS]) if (!MODEL_HEAD[m]) fail('no picture', m);
// Our choice: three skills for every age, and when one is learned the next comes, until all are learned.
if (new Set(LADDER).size !== SKILLS.length || SKILLS.some(k => !LADDER.includes(k))) fail('ladder', LADDER);
for (const age of [4, 5, 6, 7, 8, 9, 10, undefined]) { const sk = {}; for (let i = 0; i < SKILLS.length; i++) { const now = advised(age, sk); if (!now.length || now.length > 3 || new Set(now).size !== now.length || now.some(k => sk[k] || !SKILLS.includes(k))) fail('advised', age, i, now); sk[now[0]] = { done: 1 }; } if (advised(age, sk).length !== 3) fail('all learned', age); }
if (focusOf({ focus: ['sayNum', 'clock'], sk: {} }, 7).join() !== 'clock' || focusOf({ focus: ['sayNum'], sk: {} }, 7).length !== 3) fail('an old choice');
const top = { add10: [10, 10, 10], add20: [10, 20, 20], sub20: [10, 20, 20], add100: [100, 100, 100], sub100: [100, 100, 100], groups: [15, 20, 30], times: [90, 36, 81], divide: [10, 25, 81], chain: [10, 20, 50] };
for (const lang of Object.keys(TEXT)) for (const k of SKILLS) for (let lv = 1; lv <= 3; lv++) for (let i = 0; i < (k === 'letter' || lang === 'en' ? 400 : 20); i++) {
  const t = makeTask(k, lv, lang, TEXT[lang].pets), id = `${lang} ${k} ${lv} ${signs(t)}`; n++;
  if (t.ans === undefined || t.ans === null || Number.isNaN(t.ans) || /undefined|NaN/.test(JSON.stringify(t) + id)) { fail(id); continue; }
  if (t.kind === 'sum') {
    const s = t.parts.map(p => p ?? t.ans).join('').replace(/−/g, '-').replace(/×/g, '*').replace(/÷/g, '/').split('=');
    if (eval(s[0]) !== +s[1]) fail('wrong', id, t.ans); if (!(Number.isInteger(t.ans) && t.ans >= (k === 'sub100' || k === 'add10' ? 0 : 1))) fail('range', id, t.ans);
    if (t.parts.some(p => typeof p === 'number' && (p < 1 || p > top[k][lv - 1])) || t.ans > top[k][lv - 1]) fail('too big', id, t.ans);
  }
  if (t.kind === 'sign' && (t.ans === '<') !== (t.a < t.b) || t.kind === 'sign' && (t.ans === '=') !== (t.a === t.b)) fail('sign', id);
  if (t.kind === 'row') { const d = t.list[1] - t.list[0]; if (t.list.some((v, j) => v < 0 || j && v - t.list[j - 1] !== d) || t.list[t.hole] !== t.ans || t.ans > 100) fail('row', id); }
  if (t.opts) { if (typeof t.ans === 'number' ? !(t.ans >= 0 && t.ans < t.opts.length) : t.opts.filter(o => o === t.ans).length !== 1) fail('options', id, t.opts); if (k !== 'odd' && new Set(t.opts).size !== t.opts.length) fail('twice', id, t.opts); }
  if (k === 'odd') { const o = t.opts[t.ans]; if (t.opts.filter(x => x === o).length !== 1) fail('odd', id); if (lv > 1 && !Object.values(KINDS).some(l => t.opts.filter(x => l.includes(x)).length === t.opts.length - 1 && !l.includes(o))) fail('odd kind', id); }
  if (k === 'odd' && lv > 1 && Object.values(KINDS).some(l => l.includes(t.opts[t.ans]) && t.opts.filter(x => l.includes(x)).length > 1)) fail('odd unclear', id);
  if (k === 'letter' && !LETTERS[lang].includes(t.ans)) fail('letter', id, t.ans);
  if (k === 'pairs' && t.cards.some(c => t.cards.filter(x => x === c).length !== 2)) fail('pairs', id);
  if (k === 'scales') { const w = {}; for (const [l, [r]] of t.rows) { const free = l.filter(([x]) => !(x in w)), done = l.filter(([x]) => x in w).reduce((s, [x, c]) => s + w[x] * c, 0); if (free.length !== 1) { fail('scales', id); break; } w[free[0][0]] = (r - done) / free[0][1]; } if (w[t.ask[0][0]] !== t.ans) fail('scales', id, w, t.ans); }
}
// A child who always answers right learns the skill; a missed task comes back.
{ const S = { sk: {}, miss: [], n: 0, log: [], lang: 'en' }; let i = 0, done = false; while (!done && i++ < 40) done = record(S, nextTask(S, 'add20', {}), true, 3000); if (!done || i > 14) fail('mastery', i); const t = nextTask(S, 'add20', {}); record(S, t, false, 1); for (let j = 0; j < 3; j++) record(S, makeTask('groups', 1), true, 1); if (signs(nextTask(S, 'add20', {})) !== signs(t)) fail('a missed task did not return'); JSON.parse(JSON.stringify(S)); }
console.log(`${n} tasks, ${bad} problems`); process.exit(bad ? 1 : 0);
