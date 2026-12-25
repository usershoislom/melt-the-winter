// Math jobs: making them, levels, mastery, and coming back to missed facts.
const SKILLS = ['add20', 'sub20', 'add100', 'groups', 'times'];
const rnd = (lo, hi) => lo + Math.floor(Math.random() * (hi - lo + 1));

// One job at a level from 1 to 3: { k: skill, op, a, b, ans, lv }
function makeTask(k, lv) {
  let op = 'add', a, b;
  if (k === 'add20') {
    if (lv === 1) { a = rnd(2, 7); b = rnd(2, 10 - a); }
    else { a = rnd(4, 9); b = rnd(11 - a, 9); if (lv === 3) op = 'need'; }
  } else if (k === 'sub20') {
    op = 'sub';
    if (lv === 1) { a = rnd(5, 10); b = rnd(2, a - 2); }
    else if (lv === 2) { a = rnd(12, 19); b = rnd(2, a - 10); }
    else { a = rnd(11, 17); b = rnd(a - 9, 9); }
  } else if (k === 'add100') {
    if (lv === 1) { a = rnd(2, 8) * 10 + rnd(1, 6); b = rnd(2, 9 - a % 10); }
    else if (lv === 2) { const u = rnd(1, 6), t = rnd(1, 5); a = t * 10 + u; b = rnd(1, 8 - t) * 10 + rnd(1, 9 - u); }
    else { const u = rnd(4, 9), t = rnd(1, 5); a = t * 10 + u; b = rnd(1, 8 - t) * 10 + rnd(11 - u, 9); }
  } else {
    op = 'mul';
    if (k === 'groups') { a = rnd(2, [3, 4, 5][lv - 1]); b = rnd(3, lv === 3 ? 6 : 5); }
    else { a = rnd(2, 9); b = [[2, 5, 10], [3, 4], [6, 7, 8, 9]][lv - 1][rnd(0, lv === 1 ? 2 : lv === 2 ? 1 : 3)]; }
  }
  return finish({ k, op, a, b, lv });
}
function finish(t) {
  t.ans = t.op === 'sub' ? t.a - t.b : t.op === 'mul' ? t.a * t.b : t.op === 'need' ? t.b : t.a + t.b;
  return t;
}
const signs = t => t.op === 'need' ? `${t.a} + ? = ${t.a + t.b}` : `${t.a} ${{ add: '+', sub: '−', mul: '×' }[t.op]} ${t.b}`;
const newSkill = () => ({ lv: 1, up: 0, down: 0, last: [], planks: 0, done: 0, solved: 0, first: 0 });

// A missed fact returns after at least three other jobs.
function nextTask(S, k, avoid) {
  const s = S.sk[k] ||= newSkill();
  const due = S.miss.find(m => m.k === k && S.n - m.at >= 3 && (!avoid || signs(m) !== signs(avoid)));
  if (due) return finish({ k, op: due.op, a: due.a, b: due.b, lv: due.lv });
  let t, tries = 0;
  do t = makeTask(k, s.lv); while (tries++ < 20 && [avoid, S.prev].some(p => p && signs(p) === signs(t)));
  return t;
}
function twoTasks(S) {
  const g = S.goals.slice().sort(() => Math.random() - .5), one = nextTask(S, g[0]);
  return [one, nextTask(S, g[1] || g[0], one)];
}
// Record a finished job. Returns true when it completes the skill.
function record(S, t, firstTry, ms) {
  const s = S.sk[t.k] ||= newSkill(), same = m => m.k === t.k && signs(m) === signs(t);
  S.n++; S.prev = t; s.solved++;
  S.log.push({ d: dayKey(), k: t.k, q: signs(t), ok: firstTry ? 1 : 0, s: Math.round(ms / 1000), style: S.style });
  if (S.log.length > 400) S.log.shift();
  S.miss = S.miss.filter(m => !same(m));
  if (firstTry) {
    s.first++; s.up++; s.down = 0;
    if (s.up >= 2 && s.lv < 3) { s.lv++; s.up = 0; }
  } else {
    S.miss.push({ k: t.k, op: t.op, a: t.a, b: t.b, lv: t.lv, at: S.n });
    s.up = 0; s.down++;
    if (s.down >= 2 && s.lv > 1) { s.lv--; s.down = 0; }
  }
  // Mastery: 8 of the last 10 jobs above level 1 solved on the first try. Planks never disappear.
  if (t.lv > 1) { s.last.push(firstTry ? 1 : 0); if (s.last.length > 10) s.last.shift(); }
  s.planks = Math.max(s.planks, s.last.reduce((x, y) => x + y, 0));
  if (s.planks >= 8 && !s.done) { s.done = Date.now(); return true; }
  return false;
}
function dayKey(d = new Date()) { return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }
