// Checks thousands of tasks of every kind. Run: node test/tasks.mjs
import fs from 'fs';
import vm from 'vm';
const game = new URL('../game/', import.meta.url), read = f => fs.readFileSync(new URL(f, game), 'utf8'), box = vm.createContext({});
vm.runInContext(read('voice-words.js') + read('math.js') + read('voice-tasks.js') + read('text.js') + ['es', 'fr', 'pt'].map(l => read(`text-${l}.js`)).join('') + read('models.js').split('\nconst MODEL_DATA')[0] + ';this.api={SKILLS,MAKE,makeTask,signs,record,nextTask,newSkill,TEXT,KINDS,GOODS,MODEL_HEAD,planFor,LETTERS,SAY,ABC,ALOUD,choicesFor,saidIt,rowAt,beginsWith}', box);
const { SKILLS, makeTask, signs, record, nextTask, TEXT, KINDS, GOODS, MODEL_HEAD, planFor, LETTERS, SAY, ABC, ALOUD, choicesFor, saidIt, rowAt, beginsWith } = box.api;
let bad = 0, n = 0; const fail = (...m) => { if (bad++ < 20) console.log('FAIL', ...m); };
for (const m of [...Object.values(KINDS).flat(), ...GOODS]) if (!MODEL_HEAD[m]) fail('no picture', m);
for (const age of [4, 5, 6, 7, 8, 9]) for (let isle = 0; isle < 12; isle++) for (const parts of [5, 9]) for (const voice of [false, true]) { const plan = planFor(age, isle, parts, voice), aloud = plan.filter(k => ALOUD.includes(k)).length; if (plan.length !== parts || !plan.every(k => SKILLS.includes(k)) || (voice ? aloud < 1 || aloud > 2 : aloud)) fail('plan', age, isle, plan); }
for (const lang in SAY) for (const k in SAY[lang].items) if (!MODEL_HEAD[k]) fail('no picture', lang, k);
const top = { sayMath: [10, 20, 90], add10: [10, 10, 10], add20: [10, 20, 20], sub20: [10, 20, 20], add100: [100, 100, 100], sub100: [100, 100, 100], groups: [15, 20, 30], times: [90, 36, 81], divide: [10, 25, 81], chain: [10, 20, 50] };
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
  // Said aloud: the right words are taken, other words are not, and the task without a voice has one right answer.
  if (t.touch && !(t.touch.ans >= 0 && t.touch.list.length > 2 && new Set(t.touch.list).size === t.touch.list.length)) fail('touch', id, t.touch);
  if (t.kind === 'vfirst' && t.touch.list.filter(x => beginsWith(lang, x, t.letter)).length !== 1) fail('letter fits twice', id, t.touch.list);
  if (k === 'sayAbc' && !(t.v.every(c => SAY[lang].letters[c]) && ABC[lang].includes(t.v.join('')) && t.v.length === (lv === 1 ? 4 : 5))) fail('alphabet', id);
  if (t.kind === 'vabc' || t.kind === 'vcount') {
    const words = t.v.map(v => t.kind === 'vabc' ? v : SAY[lang].n(v)[0]); if (rowAt(t, words.join(' '), 0)[0] !== t.v.length) fail('row said', id);
    if (rowAt(t, words.slice(0, 2).join(' '), 0)[0] !== 2 || rowAt(t, words.slice(2).join(' '), 2)[0] !== t.v.length) fail('row in two goes', id); if (t.kind === 'vcount' && rowAt(t, words[t.v.length - 1], 0)[0]) fail('row from the end', id);
  } else if (t.lang) {
    const all = choicesFor(t), mine = t.v ?? t.ans; if (!all.some(([v]) => v === mine) || !saidIt(t, [mine])) fail('right answer not taken', id); const other = all.find(([v]) => !saidIt(t, [v])); if (!other || saidIt(t, all.slice(0, 9).map(([v]) => v))) fail('takes anything', id);
  }
  if (k === 'pairs' && t.cards.some(c => t.cards.filter(x => x === c).length !== 2)) fail('pairs', id);
  if (k === 'scales') { const w = {}; for (const [l, [r]] of t.rows) { const free = l.filter(([x]) => !(x in w)), done = l.filter(([x]) => x in w).reduce((s, [x, c]) => s + w[x] * c, 0); if (free.length !== 1) { fail('scales', id); break; } w[free[0][0]] = (r - done) / free[0][1]; } if (w[t.ask[0][0]] !== t.ans) fail('scales', id, w, t.ans); }
}
// A child who always answers right learns the skill; a missed task comes back.
{ const S = { sk: {}, miss: [], n: 0, log: [], lang: 'en' }; let i = 0, done = false; while (!done && i++ < 40) done = record(S, nextTask(S, 'add20', {}), true, 3000); if (!done || i > 14) fail('mastery', i); const t = nextTask(S, 'add20', {}); record(S, t, false, 1); for (let j = 0; j < 3; j++) record(S, makeTask('groups', 1), true, 1); if (signs(nextTask(S, 'add20', {})) !== signs(t)) fail('a missed task did not return'); JSON.parse(JSON.stringify(S)); }
console.log(`${n} tasks, ${bad} problems`); process.exit(bad ? 1 : 0);
