// Task screens. No words: things with amounts on them, a sign between them, and the answer.
let job = null;
const tile = (good, n, c = '') => `<span class="tile ${c}">${pic(good)}<b>${n}</b></span>`;
const hole = () => `<output id="ans" class="hole" aria-label="${T.answer}">?</output>`;
const sign = s => `<i class="op">${s}</i>`;
const dots = (list, r, color) => list.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${color}"/>`).join('');
const svg = (w, h, d, c = 'help') => `<svg class="${c}" viewBox="0 0 ${w} ${h}" aria-hidden="true">${d}</svg>`;
const say = (x, y, s, size = 20, color = '#14324a') => `<text x="${x}" y="${y}" text-anchor="middle" font-size="${size}" font-weight="700" fill="${color}">${s}</text>`;
const FIRST = '#3a9be0', SECOND = '#f4503f', GREYED = '#c9bfa6';

// A picture that helps after a mistake: it shows how the amounts are built, and leaves the last step to the child.
// Ten in a frame for small numbers, sticks of ten and single cubes for big ones, a jump line, rows.
function tenFrames(total, paint) { let d = ''; for (let i = 0; i < (total > 10 ? 20 : 10); i++) { const x = 24 + i % 5 * 34 + (i > 9 ? 196 : 0), y = 24 + (i % 10 > 4 ? 34 : 0); d += `<rect x="${x - 15}" y="${y - 15}" width="30" height="30" rx="6" fill="#fff" stroke="#d9c79f" stroke-width="2"/>` + paint(i, x, y); } return svg(total > 10 ? 380 : 184, 82, d); }
const tens = (n, x, color) => { let d = '', at = x; for (let i = 0; i < Math.floor(n / 10); i++, at += 13) { d += `<rect x="${at}" y="6" width="10" height="70" rx="3" fill="${color}"/>`; for (let k = 1; k < 10; k++) d += `<path d="M${at} ${6 + k * 7}h10" stroke="#fff" stroke-width="1.200"/>`; } at += 4; for (let i = 0; i < n % 10; i++) d += `<rect x="${at + Math.floor(i / 5) * 13}" y="${66 - i % 5 * 14}" width="10" height="10" rx="2.500" fill="${color}"/>`; return [d, at + (n % 10 ? Math.ceil(n % 10 / 5) * 13 : 0)]; };
function jumps(from, steps, hide) { // steps along a line: [how far, colour]
  const at = [from]; steps.forEach(([d]) => at.push(at[at.length - 1] + d)); const lo = Math.min(...at), hi = Math.max(...at), X = v => 34 + (v - lo) / (hi - lo || 1) * 312; let d = '<path d="M10 74H370" stroke="#14324a" stroke-width="4" stroke-linecap="round"/>';
  steps.forEach(([v, color], i) => { const a = X(at[i]), b = X(at[i + 1]), y = 72 - 20 * (i % 2 + 1.4); d += `<path d="M${a} 70Q${(a + b) / 2} ${y - 20} ${b} 70" fill="none" stroke="${color}" stroke-width="4"/>` + say((a + b) / 2, y - 6, (v > 0 ? '+' : '−') + Math.abs(v), 19, color); });
  at.forEach((v, i) => { d += `<circle cx="${X(v)}" cy="74" r="6" fill="#14324a"/>` + say(X(v), 102, i === hide ? '?' : v, 20); }); return svg(380, 110, d);
}
function rows(a, b, open) { const r = Math.min(9, 96 / a / 2.3), g = r * 2.3, w = b * g; let d = ''; for (let i = 0; i < a; i++) { d += dots(Array.from({ length: b }, (_, j) => [30 + g * (j + .5), 8 + g * (i + .5)]), r, i % 2 ? FIRST : SECOND) + say(56 + w, 8 + g * (i + .5) + Math.min(7, g / 2.6), open && i === a - 1 ? '?' : (i + 1) * b, Math.min(19, g)); } return svg(90 + w, 16 + a * g, d); }
function helpFor(t) {
  if (t.kind === 'sum') {
    const [a, op, b] = t.parts;
    if (t.parts.length > 5) return jumps(t.parts[0], [[t.parts[2], FIRST], [-t.parts[4], SECOND]], 2);
    if (b === null) return t.parts[4] <= 20 ? tenFrames(t.parts[4], (i, x, y) => i < a ? dots([[x, y]], 11, FIRST) : i < t.parts[4] ? say(x, y + 7, '?', 20, SECOND) : '') : jumps(a, [[t.ans, FIRST]], 1);
    if (op === '+' && a + b <= 20) return tenFrames(a + b, (i, x, y) => i < a + b ? dots([[x, y]], 11, i < a ? FIRST : SECOND) : '');
    if (op === '−' && a <= 20) return tenFrames(a, (i, x, y) => i >= a ? '' : i < a - b ? dots([[x, y]], 11, FIRST) : dots([[x, y]], 11, GREYED) + `<path d="M${x - 9} ${y - 9}l18 18m0-18l-18 18" stroke="${SECOND}" stroke-width="3.500"/>`);
    if (op === '+') { const [d, x] = tens(a, 6, FIRST), [e, z] = tens(b, x + 30, SECOND); return svg(z + 8, 82, d + say(x + 14, 50, '+', 26) + e); }
    if (op === '−') return b % 10 && b > 9 ? jumps(a, [[-(b - b % 10), SECOND], [-(b % 10), FIRST]], 2) : (([d, x]) => svg(x + 8, 82, d))(tens(a, 6, FIRST));
    if (op === '×') return a <= b || b > 10 ? rows(a, b, true) : rows(a, b, true);
    return (() => { const each = t.ans, w = 340 / b, r = Math.min(8, w / 7); let d = ''; for (let i = 0; i < b; i++) { const x = 10 + w * i; d += `<rect x="${x + 2}" y="4" width="${w - 6}" height="74" rx="9" fill="#fff" stroke="#d9c79f" stroke-width="2"/>` + dots(Array.from({ length: Math.min(each, 9) }, (_, k) => [x + w / 2 + (k % 3 - 1) * r * 2.3, 20 + Math.floor(k / 3) * r * 2.4]), r, i % 2 ? FIRST : SECOND); } return svg(356, 82, d); })();
  }
  if (t.kind === 'sign') { const [d, x] = tens(t.a, 6, FIRST), [e, z] = tens(t.b, x + 44, SECOND); return svg(z + 8, 82, d + e); }
  if (t.kind === 'row') return jumps(t.list[0], t.list.slice(1).map((v, i) => [v - t.list[i], i % 2 ? SECOND : FIRST]), t.hole);
  if (t.kind === 'scales') { const [good, n] = t.rows[0][0][0], w = t.rows[0][1][0]; return `<div class="eq small">${tile(good, '×' + n)}${sign('=')}<b class="num">${w}</b>${sign('→')}${pic(good, 'mini')}${sign('=')}<b class="num">${n > 1 ? `${w} ÷ ${n}` : '?'}</b></div>`; }
  return '';
}
function face(h, m, help) { let d = '<circle cx="80" cy="80" r="76" fill="#14324a"/><circle cx="80" cy="80" r="68" fill="#fff"/>'; for (let i = 1; i <= 12; i++) { const a = i * Math.PI / 6; d += say(80 + Math.sin(a) * 54, 87 - Math.cos(a) * 54, i, 19); if (help) d += say(80 + Math.sin(a) * 37, 84 - Math.cos(a) * 37, i * 5 % 60, 11, FIRST); } const hand = (a, l, w, c) => `<path d="M80 80L${80 + Math.sin(a) * l} ${80 - Math.cos(a) * l}" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`; return svg(160, 160, d + hand((h % 12 + m / 60) * Math.PI / 6, 32, 9, SECOND) + hand(m * Math.PI / 30, 50, 6, FIRST) + '<circle cx="80" cy="80" r="6" fill="#14324a"/>', 'face'); }

const choice = (list, draw, c = '') => `<div class="opts ${c}">${list.map((o, i) => `<button data-act="choose" data-i="${i}">${draw(o, i)}</button>`).join('')}</div>`;
const KEYPAD = () => `<div class="keys">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<button data-act="key" data-i="${n}">${n}</button>`).join('')}<button class="del" data-act="del" aria-label="${T.erase}">${icon('del')}</button><button data-act="key" data-i="0">0</button><button class="ok" id="ok" data-act="check" disabled aria-label="${T.check}">${icon('ok')}</button></div>`;
const SHOW = {
  sum(t) {
    const op = t.parts[1], [g, h] = t.good, sharing = op === '÷', times = op === '×', eq = t.parts.map((p, i) => p === null ? hole() : typeof p === 'string' ? sign(p) : times && !i || sharing && i === 2 ? `<b class="num">${p}</b>` : tile(sharing || times ? g : t.parts.length > 5 && i === 4 ? g : g, p)).join('');
    // Equal groups: as many packs as the first number says. Sharing: as many friends as the second one says.
    const above = times && t.parts[0] <= 10 ? `<div class="packs">${Array.from({ length: t.parts[0] }, () => tile(g, t.parts[2], 'tiny')).join('')}</div>` : sharing ? `<div class="packs">${Array.from({ length: t.parts[2] }, (_, i) => pic(KINDS.animals[(i + h.length) % 8], 'mini')).join('')}</div>` : '';
    return above + `<div class="eq${t.parts.length > 5 ? ' long' : ''}">${eq}</div><div id="help"></div>${KEYPAD()}`;
  },
  sign: t => `<div class="eq">${tile(t.good[0], t.a)}<output id="ans" class="hole">?</output>${tile(t.good[0], t.b)}</div><div id="help"></div>${choice(t.opts, o => `<b>${o.replace('<', '&lt;')}</b>`, 'big3')}`,
  row: t => `<div class="wagons">${pic('decor.train', 'engine')}${t.list.map((n, i) => i === t.hole ? hole() : `<b class="wagon">${n}</b>`).join('')}</div><div id="help"></div>${KEYPAD()}`,
  clock: t => `<div id="help">${face(t.h, t.m)}</div>${choice(t.opts, o => `<b>${o}</b>`)}`,
  letter: t => `<div class="look">${pic(t.who)}<span class="bubble">?…</span></div>${choice(t.opts, o => `<b class="letter">${o}</b>`)}`,
  pattern: t => `<div class="chainrow${t.list.length > 5 ? ' much' : ''}">${t.list.map(p => pic(p)).join('')}<span class="hole">?</span></div>${choice(t.opts, o => pic(o))}`,
  odd: t => `${choice(t.opts, o => pic(o), 'grid n' + t.opts.length)}<div class="bin" id="bin">${icon('bin')}</div>`,
  shadow: t => `<div class="look">${pic(t.what, 'dark')}</div>${choice(t.opts, o => pic(o))}`,
  pairs: t => `<div class="cardsgame n${t.cards.length}">${t.cards.map((c, i) => `<button data-act="card" data-i="${i}" aria-label="${i + 1}"><span>${icon('ask')}</span>${pic(c)}</button>`).join('')}</div>`,
  scales: t => `<div class="balances">${t.rows.map(([l, r]) => `<div class="balance"><div class="pan">${l.map(([g, n]) => Array.from({ length: n }, () => pic(g, 'mini')).join('')).join('')}</div><div class="pan"><b class="weight">${r[0]}</b></div><i></i></div>`).join('')}</div><div class="eq">${pic(t.ask[0][0], 'mini')}${sign('=')}${hole()}</div><div id="help"></div>${KEYPAD()}`
};
// How a puzzle works, shown with plain shapes and a hand, because the children cannot read yet. The one for the extra thing is always
// there, the others only for the first few times.
const DEMO = (() => {
  const O = x => `<circle cx="${x}" cy="24" r="15" fill="${FIRST}"/>`, Q = (x, c = '') => `<rect class="${c}" x="${x - 14}" y="10" width="28" height="28" rx="6" fill="${SECOND}"/>`, hand = x => `<g class="point" style="--x:${x}px"><g transform="translate(${x - 9} 26) scale(1.050)">${ICON.hand}</g></g>`, box = (x, d) => `<rect x="${x - 20}" y="4" width="40" height="40" rx="9" fill="#fff" stroke="#b8a67c" stroke-width="3" stroke-dasharray="6 5"/>${d}`;
  const star = (x, c) => `<g transform="translate(${x - 17} 7) scale(1.060)"><path fill="${c}" d="M16 2.500l4.200 8.800 9.600 1.200-7.100 6.700 1.900 9.600L16 24.100l-8.600 4.700 1.900-9.600-7.100-6.700 9.600-1.200z"/></g>`, arrowTo = x => `<path d="M${x - 9} 24h16m-7-8l8 8-8 8" fill="none" stroke="#8fa68a" stroke-width="4.500" stroke-linecap="round" stroke-linejoin="round"/>`;
  return {
    odd: svg(290, 66, O(30) + O(72) + Q(114, 'out') + O(156) + arrowTo(200) + `<g transform="translate(226 4) scale(1.300)">${ICON.bin}</g>` + hand(114), 'demo'),
    pattern: svg(290, 66, O(30) + Q(72) + O(114) + Q(156) + arrowTo(194) + box(236, `<g class="in">${O(236)}</g>`) + hand(236), 'demo'),
    shadow: svg(220, 66, star(40, '#7c97a8') + arrowTo(84) + O(130) + star(176, '#ffc02e') + hand(176), 'demo'),
    pairs: svg(220, 66, box(40, star(40, '#ffc02e')) + box(180, star(180, '#ffc02e')) + `<path d="M66 24h88" stroke="${'#6cc65a'}" stroke-width="5" stroke-dasharray="3 9" stroke-linecap="round"/>` + hand(180), 'demo')
  };
})();
// What comes now: the skills of the child take turns. A part of an island can have a task of its own, chosen by the grown-ups (S.plan).
const nowSkills = () => focusOf(S, kid().age), planned = (isle, part) => { const own = S.plan[isle]?.[part]; return MAKE[own] ? own : ''; };
const skillOf = (isle, part) => planned(isle, part) || nowSkills()[(S.jobs + (S.puzzles || 0)) % nowSkills().length], planOf = isle => [...new Set([...nowSkills(), ...ISLES[isle].spots.map((_, k) => planned(isle, k)).filter(Boolean)])];
// A locked chest asks for a puzzle with pictures when the child practises some, and else for the next task in turn.
const chestSkill = () => { const own = nowSkills().filter(k => LOGIC.includes(k)); return own.length ? own[(S.puzzles || 0) % own.length] : skillOf(-1, 0); };
// The task at the campfire belongs to the part of the island where most of this load comes from.
const loadPart = () => +(Object.entries(S.by).sort((a, b) => b[1] - a[1])[0]?.[0] ?? 0);
// chest: the locked chest this puzzle opens. elder: tasks from the grown-up fox, one after another; done counts them.
function openJob({ chest, elder: lesson, done = 0 } = {}) {
  const part = lesson ? S.jobs % spots.length : loadPart(), k = chest ? chestSkill() : skillOf(S.isle, part), t = nextTask(S, k, T.pets), n = chest ? chestPay(true) : lesson ? elderPay() : worth();
  job = { t, chest, elder: lesson, done, v: '', bad: 0, at: Date.now(), open: [], found: 0, tries: 0 };
  const demo = DEMO[t.kind] && (t.kind === 'odd' || (S.sk[k]?.solved || 0) < 3) ? DEMO[t.kind] : '';
  // How many tasks of the day are done stands beside the coins: the child sees how far it is, in every task.
  const aim = S.goal ? `<span class="pill aim${done ? ' bump' : ''}${S.day.jobs >= S.goal ? ' full' : ''}" role="img" aria-label="${T.solvedOf(S.day.jobs, S.goal)}">${icon(S.day.jobs >= S.goal ? 'ok' : 'learn')}${S.day.jobs}/${S.goal}</span>` : lesson && done ? `<span class="pill aim bump">${icon('ok')}${done}</span>` : '';
  sheet(`<div class="top">${lesson ? pic('elder', 'mini') : icon(chest ? 'lock' : 'fire')}${icon('arrow')}<span class="pill">${icon('coin')}${n}</span>${aim}</div><div class="task k-${t.kind}">${demo}${SHOW[t.kind](t)}</div><p class="sr" id="msg" aria-live="polite"></p>`, 'job' + (lesson ? ' lesson' : ''));
  $('sheet').setAttribute('aria-label', chest ? T.locked : t.kind === 'odd' ? T.skills.odd : T.task);
}
function key(n) { if (!job || job.v === undefined || job.hold || !$('ok')) return; job.v = n === '' ? job.v.slice(0, -1) : job.v.length < 3 ? String(+(job.v + n)) : job.v; $('ans').textContent = job.v || '?'; $('ans').classList.remove('hint'); $('ok').disabled = !job.v; }
const shake = el => { el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); };
function miss(el) {
  const t = job.t; job.bad++; SOUND.play('wrong'); buzz(20); shake(el); $('msg').textContent = ''; $('msg').textContent = T.no;
  if (t.kind === 'clock') $('help').innerHTML = face(t.h, t.m, true); else if ($('help')) { $('help').innerHTML = helpFor(t); fillPics(); }
  if (THINK.includes(t.kind)) think();
}
// Sums: after a mistake the answers rest for five seconds, so that the child looks at the picture and does not just try every number.
const THINK = ['sum', 'sign', 'row', 'clock', 'scales'], PAUSE = 5;
function think() {
  const j = job, box = $('sheet').querySelector('.keys,.opts'); if (!box || j.hold) return; j.hold = true; box.inert = true; box.classList.add('resting');
  box.insertAdjacentHTML('beforeend', `<div class="think" aria-hidden="true"><svg viewBox="0 0 80 80"><circle cx="40" cy="40" r="33"/><circle cx="40" cy="40" r="33" pathLength="100" style="animation-duration:${PAUSE}s"/></svg><b>${PAUSE}</b></div>`);
  const w = box.lastChild; let n = PAUSE; const tick = () => { if (job !== j) return; if (--n > 0) { w.lastChild.textContent = n; setTimeout(tick, 1000); return; } w.remove(); box.inert = false; box.classList.remove('resting'); j.hold = false; }; setTimeout(tick, 1000);
}
function check() {
  if (!job || !job.v || job.hold) return; if (+job.v === job.t.ans) return solved();
  miss($('ans')); job.v = ''; $('ok').disabled = true;
  // After three mistakes the answer shows faintly: the child writes it in and goes on.
  $('ans').textContent = job.bad > 2 ? job.t.ans : '?'; $('ans').classList.toggle('hint', job.bad > 2);
}
function choose(i, b) {
  const t = job.t; if (job.wait || job.hold) return; if (!(typeof t.ans === 'number' ? i === t.ans : t.opts[i] === t.ans)) { b.disabled = true; miss(b); return; }
  // The extra thing flies into the bin, so that the child sees what the task was about.
  if (t.kind !== 'odd' || calm) return solved(); const j = job, im = b.firstChild, a = im.getBoundingClientRect(), z = $('bin').getBoundingClientRect(); job.wait = true; b.classList.add('gone'); $('bin').classList.add('eat'); SOUND.play('button'); im.style.transform = `translate(${z.left + z.width / 2 - a.left - a.width / 2}px,${z.top + z.height / 2 - a.top - a.height / 2}px) scale(.2) rotate(40deg)`; setTimeout(() => job === j && solved(), 520);
}
function card(i, b) {
  if (job.wait || b.classList.contains('done')) return; if (job.peek) { const own = job.open.includes(i); job.peek(); if (own) return; } if (job.open.includes(i)) return;
  const all = [...document.querySelectorAll('.cardsgame button')]; b.classList.add('up'); job.open.push(i); SOUND.play('button'); if (job.open.length < 2) return;
  const [p, q] = job.open, same = job.t.cards[p] === job.t.cards[q]; job.tries++;
  if (same) { [p, q].forEach(k => all[k].classList.add('done')); job.open = []; job.found++; SOUND.play('coin'); if (job.found === job.t.ans) { job.bad = job.tries > job.t.ans * 2.4 ? 1 : 0; job.wait = true; const j = job; setTimeout(() => job === j && solved(), 250); } return; }
  // Two different cards close soon by themselves, and at once when the child taps the next one.
  const j = job, shut = () => { clearTimeout(late); j.peek = null; j.open = []; [p, q].forEach(k => all[k].classList.remove('up')); }, late = setTimeout(() => job === j && shut(), 550); j.peek = shut;
}
Object.assign(ACT, { key: d => { key(d.i); SOUND.play('button'); }, del: () => key(''), check, choose: (d, b) => choose(+d.i, b), card: (d, b) => card(+d.i, b) });
