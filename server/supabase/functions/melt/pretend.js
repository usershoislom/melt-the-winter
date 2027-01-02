// Made-up families, to look at the admin page before there are real ones. They never mix with the figures of real families.
import { familyCode, newKey, sha } from './tools.js';
import { inspect } from './saves.js';
const DAY = 864e5, TASKS = { 5: ['add10', 'compare', 'shadow', 'odd'], 6: ['add10', 'pairs', 'compare', 'letter'], 7: ['add20', 'sub20', 'row', 'clock'], 8: ['add100', 'sub20', 'groups', 'clock'], 9: ['times', 'sub100', 'chain', 'scales'] };
const HARD = { add10: .9, compare: .88, shadow: .93, odd: .9, pairs: .95, letter: .8, add20: .78, sub20: .68, row: .74, clock: .52, add100: .66, groups: .7, times: .58, sub100: .55, chain: .6, scales: .64 };
export async function pretend(sql, now = Date.now(), many = 48) {
  // The same families every time: a small generator of numbers instead of chance.
  let z = 7; const r = () => (z = z * 16807 % 2147483647) / 2147483647, pick = a => a[Math.floor(r() * a.length)], int = (a, b) => a + Math.floor(r() * (b - a + 1)), iso = t => new Date(t).toISOString().slice(0, 10), at = t => new Date(Math.min(now, t));
  const put = async (table, rows, back) => { const out = []; for (let i = 0; i < rows.length; i += 400) out.push(...await (back ? sql`insert into ${sql('melt.' + table)} ${sql(rows.slice(i, i + 400))} returning *` : sql`insert into ${sql('melt.' + table)} ${sql(rows.slice(i, i + 400))}`)); return out; };
  const DEV = [{ os: 'Android 14', browser: 'Chrome/143', w: 393, h: 851, dpr: 2.75, mem: 8, cores: 8 }, { os: 'Android 11', browser: 'Chrome/120', w: 360, h: 640, dpr: 2, mem: 3, cores: 8, sharp: 0 }, { os: 'iPhone OS 18.1', browser: 'Version/18', w: 390, h: 664, dpr: 3, cores: 6 }, { os: 'Windows NT 10.0', browser: 'Edg/143', w: 1366, h: 768, dpr: 1, mem: 8, cores: 4 }, { os: 'Android 9', browser: 'SamsungBrowser/21', w: 360, h: 740, dpr: 3, mem: 2, cores: 8, sharp: 1 }];
  const fams = [], plan = [];
  for (let i = 0; i < many; i++) {
    const since = now - int(1, 45) * DAY - int(0, 80000) * 1000, dev = pick(DEV), place = /^Android/.test(dev.os) && r() < .5 ? 'android' : 'web', loyal = r() ** 1.4, asked = i > many - 4;
    fams.push({ code: familyCode(), email: `family${i + 1}@example.com`, consent: asked ? 'asked' : 'yes', asked_at: at(asked ? now - int(1, 5) * DAY : since), agreed_at: asked ? null : at(since + 3e5), terms: '2027-01', lang: pick(['en', 'en', 'en', 'es', 'ru', 'pt', 'fr']), place, ver: pick(['2.2', '2.2', '2.2', '2.1']), device: sql.json(asked ? {} : dev), made_up: true });
    plan.push({ since, loyal, asked });
  }
  const made = (await put('family', fams, true)).sort((a, b) => Number(a.id) - Number(b.id)), devs = [], kids = [], days = [], tasks = [], events = [], snaps = [], upd = [];
  for (const [i, f] of made.entries()) {
    const p = plan[i]; if (p.asked) continue; let seen = p.since, flags = new Set(), top = 0;
    for (let id = 1; id <= (r() < .35 ? 2 : 1); id++) {
      const age = int(5, 9), log = [], sk = {}; let jobs = 0, secs = 0, d0 = 0, last = p.since, used = [];
      for (let t = p.since, n = 0; t <= now; t += DAY, n++) if (!n || r() < .15 + p.loyal * .75 * (n < 10 ? 1 : .8)) {
        const s = int(240, 2400), j = Math.max(1, Math.round(s / int(70, 130))), d = iso(t); used.push(d); days.push({ family: f.id, child: id, d, secs: s, jobs: j }); secs += s; jobs += j; last = t; d0++; events.push({ family: f.id, child: id, kind: 'start', data: sql.json({ ver: f.ver, place: f.place, ...(r() < .02 ? { fell: 1 } : {}) }), at: at(t) });
        const per = {}; for (let q = 0; q < j; q++) { const k = pick(TASKS[age]), ok = r() < HARD[k] + (age - 7) * .02 ? 1 : 0, sec = int(4, 30), e = per[k] ||= { family: f.id, child: id, d, k, n: 0, ok: 0, secs: 0 }; e.n++; e.ok += ok; e.secs += sec; log.push({ d, k, q: '', ok, s: sec }); const w = sk[k] ||= { lv: 1, up: 0, down: 0, last: [], planks: 0, done: 0, solved: 0, first: 0 }; w.solved++; w.first += ok; if (ok && w.planks < 8 && r() < .25 && ++w.planks === 8) { w.done = 1; events.push({ family: f.id, child: id, kind: 'learned', data: sql.json({ k }), at: at(t + s * 500) }); } }
        tasks.push(...Object.values(per));
      }
      const won = Math.min(11, Math.floor(secs / 3600 * .8)), isle = won, saves = []; for (let q = 0; q < won; q++) { const s = int(900, 2400); saves[q] = { won: 1, time: s, work: int(10, 19), pc: 100, clean: [], got: [], found: [], coin: [], by: {}, decor: {} }; events.push({ family: f.id, child: id, kind: 'island', data: sql.json({ i: q, s }), at: at(p.since + (last - p.since) * (q + 1) / (won + .5)) }); }
      const state = { v: 2, lay: 3, isle, open: isle, boat: isle, saves, coins: int(0, 400), tool: int(0, 3), pack: int(0, 3), boots: int(0, 2), magnet: int(0, 2), hero: pick(['fox', 'bear', 'bunny']), jobs, tut: 9, limit: pick([30, 45, 60]), goal: 10, sk, log: log.slice(-60), day: { d: iso(last), s: 0, extra: 0, jobs: 0, coins: 0 }, time: int(60, 1500), won: 0 };
      if (i === 3) Object.assign(state, { coins: -40, time: 7200 }); if (i === 8) Object.assign(state, { coins: 54000 }); if (i === 12) state.time = 9000;
      inspect(state).forEach(x => flags.add(x)); kids.push({ family: f.id, id, age, state: sql.json(state), since: at(p.since), at: at(last + 2e6) }); seen = Math.max(seen, last + 2e6); top = Math.max(top, isle);
      for (const q of used.slice(-4)) snaps.push({ family: f.id, child: id, at: at(new Date(q).getTime() + 6e7), why: 'time', state: sql.json({ ...state, coins: Math.max(0, state.coins - int(0, 60)), jobs: Math.max(0, jobs - int(1, 30)) }) });
    }
    upd.push({ id: f.id, seen: at(seen), owned: Array.from({ length: top + 1 }, (_, q) => q), flags });
  }
  for (const [i, f] of made.entries()) { const n = plan[i].asked ? 1 : i % 4 === 1 ? 2 : 1; for (let q = 0; q < n; q++) { const d = q ? DEV[(i + 2) % DEV.length] : f.device; devs.push({ family: f.id, secret: await sha(newKey()), place: q ? 'web' : f.place, ver: f.ver, info: sql.json(d), made_at: at(plan[i].since + q * DAY), seen_at: at(plan[i].since + (1 + q) * DAY) }); } }
  await put('device', devs); await put('child', kids); await put('day', days); await put('task', tasks); await put('event', events); await put('snap', snaps);
  const ok = made.filter((f, i) => !plan[i].asked), ERR = [['Cannot read properties of undefined (reading \'by\')', 'openJob', 7], ['The picture was lost (webglcontextlost)', 'picture', 4], ['QuotaExceededError: the storage is full', 'set', 2], ['Failed to fetch', 'load', 3]];
  for (const [message, place, n] of ERR) {
    const mark = 'made-up ' + place, [i] = await sql`insert into melt.issue ${sql({ mark, message, place, n: 0, first_at: at(now - 9 * DAY), last_at: at(now - 36e5) })} on conflict (mark) do update set n = 0 returning id`, rows = [];
    for (let q = 0; q < n; q++) { const f = ok[(q * 5 + n) % ok.length], t = now - r() * 6 * DAY; rows.push({ issue: i.id, family: f.id, at: at(t), ver: f.ver, place: f.place, stack: `Error: ${message}\n    at ${place} (game.js:${int(100, 900)}:12)\n    at step (game.js:412:5)`, trail: sql.json(['0s started', '41s tap shop', '55s tap close', '63s tap job']), device: sql.json({ os: 'Android 11', mem: 3 }), n: int(1, 4) }); upd.find(u => u.id === f.id)?.flags.add('errors'); }
    await put('crash', rows); await sql`update melt.issue set n = (select sum(n) from melt.crash where issue = ${i.id}) where id = ${i.id}`;
  }
  const TALK = [['lost', 'es', 'Mi hija cambió de tableta y las monedas desaparecieron.', 5], ['broken', 'en', 'The boat does not move after the third island, we restarted twice.', 26], ['tasks', 'ru', 'Часы слишком трудные для семи лет, можно попроще?', 50], ['idea', 'en', 'Could there be a panda?', 90, 'Thank you! We have written the panda down.', 3]];
  for (const [about, lang, text, hours, answer, rated] of TALK) {
    const f = ok.find(f => f.lang === lang && !f.used) || ok[0]; f.used = 1; const t = now - hours * 36e5, [k] = await sql`insert into melt.ticket ${sql({ family: f.id, about, status: answer ? 'answered' : 'open', made_at: at(t), last_at: at(t), answered_at: answer ? at(t + 2 * 36e5) : null, rated: rated || null })} returning id`;
    await put('letter', [{ ticket: k.id, from_us: false, by: '', text, at: at(t) }, ...(answer ? [{ ticket: k.id, from_us: true, by: 'support', text: answer, at: at(t + 2 * 36e5) }] : [])]);
  }
  for (const u of upd) await sql`update melt.family set seen_at = ${u.seen}, owned = ${u.owned}, flags = ${[...u.flags]} where id = ${u.id}`;
  return made.length;
}
export async function unpretend(sql) { const r = await sql`delete from melt.family where made_up returning id`; await sql`delete from melt.issue i where mark like 'made-up %'`; return r.length; }
