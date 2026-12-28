// Small tasks inside the work, shown in pictures: logs in tens, rows of plants, how many are still missing. A wrong answer costs nothing: the picture then shows how to count.
let job = null;
const any = (a, b) => a + Math.floor(Math.random() * (b - a + 1)), shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = any(0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; };
function near(n, count, low = 1) { const s = new Set([n]); while (s.size < count) { const v = n + any(-3, 3); if (v >= low) s.add(v); } return shuffle([...s]); }
const many = (id, n) => Array.from({ length: n }, () => pic(id)).join('');
const TASK = {
  // 24 logs: two bundles and four.
  bundle({ n }) { const b = Math.floor(n / 10), r = n % 10, set = new Map([[b + '/' + r, [b, r]]]); for (const p of [[r, b], [b + 1, r], [b, r + 1], [Math.max(1, b - 1), r], [b + 1, Math.max(0, r - 1)]]) if (set.size < 3 && p[0]) set.set(p.join('/'), p); return { right: b + '/' + r, say: T.ask.bundle(n), n, options: shuffle([...set.values()]).map(([x, y]) => [x + '/' + y, `<span class="duo">${pic('home.bundle')}<b>${x}</b>${pic('home.log')}<b>${y}</b></span>`]), look: hint => `<div class="logs${hint ? ' tied' : ''}">${Array.from({ length: Math.ceil(n / 10) }, (_, i) => `<div${(i + 1) * 10 <= n ? ' class="ten"' : ''}>${many('home.log', Math.min(10, n - i * 10))}</div>`).join('')}</div>` }; },
  pay({ n }) { const b = n / 10; return { right: String(b), say: T.ask.pay(n), n, options: near(b, 3).map(v => [String(v), `<b>${v}</b>`]), look: hint => `<div class="eq">${pic('home.log')}<b>${n}</b><em>=</em>${pic('home.bundle')}<b>?</b></div>${hint ? `<div class="logs tied">${Array.from({ length: b }, () => `<div class="ten">${many('home.log', 10)}</div>`).join('')}</div>` : ''}` }; },
  // Rows of holes in a garden bed.
  plant({ crop, r, c }) { const n = r * c; return { right: String(n), say: T.ask.plant(r, c), n, options: near(n, 4, 2).map(v => [String(v), `<b>${v}</b>`]), look: hint => `<div class="bed">${Array.from({ length: r }, (_, i) => `<div>${Array.from({ length: c }, () => `<i>${hint ? pic(crop === 'carrot' ? 'home.carrot' : 'gourd') : ''}</i>`).join('')}${hint ? `<u>${(i + 1) * c}</u>` : ''}</div>`).join('')}</div>` }; },
  // The neighbour asked for n and has g of them.
  order({ kind, n, g }) { const id = GOODS[kind]; return { right: String(n - g), say: T.ask.order(n, g), n: n - g, options: near(n - g, 4).map(v => [String(v), `<b>${v}</b>`]), look: hint => `<div class="slots${n > 10 ? ' much' : ''}">${Array.from({ length: n }, (_, i) => `<i class="${i < g ? 'on' : ''}">${i < g ? pic(id) : hint ? `<u>${i - g + 1}</u>` : ''}</i>`).join('')}</div>` }; }
};
const GOODS = { carrot: 'home.carrot', gourd: 'gourd', log: 'home.log' };
function ask(kind, data, done, head = '') {
  const t = TASK[kind](data), draw = () => sheet(`${head}<div class="task k-${kind}" role="group" aria-label="${esc(t.say)}"><div class="look">${t.look(job.hint)}</div><p class="say">${esc(t.say)}</p><div class="opts n${t.options.length}">${t.options.map(([v, html]) => `<button data-act="pick" data-v="${v}"${job.tried.includes(v) ? ' disabled' : ''}>${html}</button>`).join('')}</div></div>`, 'job');
  job = { kind, right: t.right, tried: [], hint: false, done, draw }; const own = job; draw(); job = own;
}
function pick(v, button) {
  const j = job; if (!j) return;
  if (v === j.right) { SOUND.play('right'); S.solved++; close(); j.done(); return; }
  SOUND.play('wrong', { gain: .7 }); j.tried.push(v); j.hint = true; j.draw(); job = j; const e = $('sheet').querySelector('.look'); e.classList.add('shake');
}
