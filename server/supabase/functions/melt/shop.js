// The shop of islands: what is free, what is sold together and for how much, gifts, and the balance of the game.
// The game asks for it without saying who it is (`shop`), and a grown-up can type a gift code (`gift`). Nothing about a person is kept here.
import { LANGS } from './mail.js';
import { ISLES, isSku, play, sku } from './play.js';
import { random, sha } from './tools.js';

// The same as in game/shop.js, which the game uses until it has heard from the server.
const WRONG = 300;   // so many wrong gift codes in an hour are worth a message
export const FIRST = {
  free: [0], home: true, modes: { android: 'sell', web: 'test' },
  lots: [{ isles: [1, 2], usd: 399 }, { isles: [3, 4, 5], usd: 599 }, { isles: [6, 7, 8], usd: 599 }, { isles: [9, 10, 11], usd: 599 }, { isles: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], usd: 1699 }, { isles: [1], usd: 100, check: true }],
  gift: null, news: null, need: '', tune: { coins: 100, cost: 100, parts: 100, speed: 100, prize: 20 }
};
// sell: for money through Google Play; free: everything is open; test: opens with one tap, nothing is paid; app: only in the app; soon: closed for now.
export const MODES = { android: ['sell', 'free', 'soon'], web: ['test', 'free', 'app', 'soon'] };
// The steps in the window of purchases that are counted: opened, price tapped, and how it ended. none: Google Play gave no prices. Only sums of a day, nothing about who it was.
export const STEPS = ['open', 'tap', 'paid', 'cancel', 'wait', 'have', 'fail', 'none'];
const TUNE = { coins: [50, 300], cost: [50, 200], parts: [50, 200], speed: [70, 150], prize: [5, 100] }, DAY = 864e5;

export function shop({ sql, env, now, stop, text, log, say }) {
  const google = play(env), bad = what => stop(400, what), list = v => Array.isArray(v) && v.length && v.every((x, n) => Number.isInteger(x) && x >= 0 && x < ISLES && (!n || x === v[n - 1] + 1)), cents = v => Number.isInteger(v) && v >= 50 && v <= 20000;
  const date = v => { const t = typeof v === 'string' ? Date.parse(v) : NaN; if (!Number.isFinite(t)) bad('date'); return new Date(t).toISOString(); };
  // What a code does: opens the next closed islands, these islands or everything, or shows the sets that are only for checking the payment.
  const gives = w => { if (w?.check) return { check: true }; if (w && Number.isInteger(w.next) && w.next > 0 && w.next < ISLES) return { next: w.next }; if (w?.all) return { all: true }; const isles = [...new Set(Array.isArray(w?.isles) ? w.isles : [])].sort((a, b) => a - b); if (!isles.length || !isles.every(i => Number.isInteger(i) && i > 0 && i < ISLES)) bad('gift'); return { isles }; };

  // Only what is known goes through, and only in its limits: a slip in the admin page must not reach the players.
  function clean(v) {
    if (!v || typeof v !== 'object') bad('value'); if (!list(v.free) || v.free[0] !== 0) bad('free');
    const lots = (Array.isArray(v.lots) ? v.lots : bad('lots')).slice(0, 40).map(l => {
      if (!list(l?.isles) || l.isles[0] === 0) bad('lots'); if (!cents(l.usd)) bad('price'); const o = { isles: l.isles, usd: l.usd }; if (l.off) o.off = true; if (l.check) o.check = true;
      if (l.sale) { const s = { usd: l.sale.usd, from: date(l.sale.from), till: date(l.sale.till) }; if (!cents(s.usd) || s.usd >= l.usd) bad('sale'); if (s.from >= s.till) bad('date'); o.sale = s; } return o;
    });
    if (new Set(lots.map(l => sku(l.isles))).size < lots.length) bad('twice'); const modes = {}; for (const p in MODES) modes[p] = MODES[p].includes(v.modes?.[p]) ? v.modes[p] : bad('mode');
    const gift = v.gift ? v.gift.check ? bad('gift') : { id: typeof v.gift.id === 'string' && /^[a-z0-9]{6,20}$/.test(v.gift.id) ? v.gift.id : [...random(8)].map(x => (x % 36).toString(36)).join(''), ...gives(v.gift), from: date(v.gift.from), till: date(v.gift.till) } : null; if (gift && gift.from >= gift.till) bad('date');
    const words = Object.fromEntries(LANGS.map(l => [l, text(v.news?.[l], 500)]).filter(x => x[1])); if (Object.keys(words).length && !words.en) bad('english'); const need = text(v.need, 12); if (need && !/^\d+(\.\d+){1,2}$/.test(need)) bad('version');
    const tune = {}; for (const k in TUNE) { const x = v.tune?.[k]; if (!Number.isInteger(x) || x < TUNE[k][0] || x > TUNE[k][1]) bad('tune'); tune[k] = x; }
    return { free: v.free, home: !!v.home, modes, lots, gift, news: Object.keys(words).length ? words : null, need, tune };
  }
  async function current() { const [r] = await sql`select id::int, at, by, note, v from melt.shop order by id desc limit 1`; return r || { id: 0, at: null, by: '', note: '', v: FIRST }; }
  const within = (x, at) => x && Date.parse(x.from) <= at && at < Date.parse(x.till);
  // What the game gets: only what counts now, without plans for later.
  const view = (r, at = now()) => ({ id: r.id, free: r.v.free, home: r.v.home, modes: r.v.modes, tune: r.v.tune, need: r.v.need, news: r.v.news, lots: r.v.lots.filter(l => !l.off).map(l => ({ isles: l.isles, ...within(l.sale, at) ? { usd: l.sale.usd, was: l.usd, till: l.sale.till } : { usd: l.usd }, ...l.check && { check: true } })), gift: within(r.v.gift, at) ? (({ from, till, ...g }) => g)(r.v.gift) : null });
  const islesOf = id => id.split('_').slice(1).map(n => n - 1);

  // ---------- Google Play ----------
  // melt.play says for every product what should stand there (want) and what does (done). Every difference is a job.
  let looked = 0;
  async function tick(soon) {
    if (!soon && now() - looked < 60e3) return; looked = now(); const shown = view(await current()), want = Object.fromEntries(shown.lots.map(l => [sku(l.isles), { usd: l.usd, on: true }]));
    for (const r of await sql`select sku, want from melt.play`) if (!want[r.sku]) want[r.sku] = { usd: r.want.usd, on: false };
    for (const k in want) await sql`insert into melt.play as p (sku, want) values (${k}, ${sql.json(want[k])}) on conflict (sku) do update set want = excluded.want, tries = 0, due = now(), error = '' where p.want <> excluded.want`;
    await sql`update melt.play set done = want where done is null and not (want->>'on')::boolean`;   // never was there, and need not be
    if (!google.on) return;
    const jobs = await sql`update melt.play set tries = tries + 1, due = now() + least(power(2, tries + 1), 360) * interval '1 minute' where sku in (select sku from melt.play where done is distinct from want and due <= now() order by due limit 4 for update skip locked) returning *`;
    for (const j of jobs) try {
      if (j.want.on) await google.put(islesOf(j.sku), j.want.usd); else await google.off(islesOf(j.sku));
      await sql`update melt.play set done = ${sql.json(j.want)}, at = now(), by = 'server', error = '', tries = 0 where sku = ${j.sku}`;
    } catch (e) { await sql`update melt.play set error = ${String(e.message).slice(0, 300)} where sku = ${j.sku}`; if (j.tries === 3) await say(`Магазин: не получается передать цену в Google Play (${j.sku}). Подробности в админке, страница «Магазин».`); }
  }

  const code = () => { const L = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', s = [...random(8)].map(v => L[v % 32]).join(''); return `${s.slice(0, 4)}-${s.slice(4)}`; }, plain = s => text(s, 40).toUpperCase().replace(/[^A-Z0-9]/g, '');
  // How often something has happened since the first time in this stretch of seconds.
  const tally = async (k, secs) => (await sql`insert into melt.brake as b (k, n, till) values (${k}, 1, now() + ${secs} * interval '1 second') on conflict (k) do update set n = case when b.till < now() then 1 else b.n + 1 end, till = case when b.till < now() then excluded.till else b.till end returning n`)[0].n;
  const game = {
    // What happened in the window of purchases, without any word about who it was: a day, a step, a set, the number of the error, the version of the app. Everything else that is sent is thrown away.
    async step(b) {
      const list = Array.isArray(b.list) ? b.list.slice(0, 40) : [], ver = typeof b.ver === 'string' && /^\d{1,2}(\.\d{1,2}){1,2}$/.test(b.ver) ? b.ver : '?', known = new Set((await current()).v.lots.map(l => sku(l.isles))); if (await tally('steps', 3600) > 3000) stop(429, 'slow');
      for (const x of list) {
        if (!STEPS.includes(x?.s)) continue; const k = known.has(x.k) ? x.k : '', c = Number.isInteger(x.c) && Math.abs(x.c) < 30 ? x.c : 0;
        await sql`insert into melt.step as t (d, s, k, c, ver, n) values ((now() at time zone 'utc')::date, ${x.s}, ${k}, ${c}, ${ver}, 1) on conflict (d, s, k, c, ver) do update set n = t.n + 1, last = now()`;
        if (x.s === 'fail') { const n = await tally('failed payments', 86400); if ([1, 5, 25, 100].includes(n)) await say(`Магазин: оплата не прошла, ошибка Google Play ${c}${k ? `, набор ${k}` : ''}, версия ${ver}. ${n > 1 ? `Это уже ${n}-й раз за сутки.` : 'Первый раз за сутки.'} Подробности в админке, страница «Магазин».`); }
      }
      return {};
    },
    async shop() { return view(await current()); },
    // mark: a random word the game makes for this one code. If the answer gets lost on the way, the same word gets it again and does not use the code up twice.
    // Nothing about the visitor is kept, not even a mark of the address: 32^8 codes are too many to try. Many wrong ones in an hour are only told to us.
    async gift(b) {
      const c = plain(b.code), mark = text(b.mark, 60); if (c.length !== 8 || mark.length < 16) stop(404, 'code'); const m = await sha(mark);
      const r = await sql.begin(async tx => {
        const [g] = await tx`select *, id::int from melt.gift where code = ${c} for update`; if (!g) return null; const [again] = await tx`select 1 from melt.gift_use where gift = ${g.id} and mark = ${m}`;
        if (!again) { if (g.off || g.till && Date.parse(g.till) < now()) stop(410, 'over'); const [{ n }] = await tx`select count(*)::int n from melt.gift_use where gift = ${g.id}`; if (n >= g.uses) stop(410, 'used'); await tx`insert into melt.gift_use (gift, mark) values (${g.id}, ${m})`; }
        return { id: 'c' + g.id, ...g.what };
      });
      if (r) return r;
      if (await tally('wrong gifts', 3600) === WRONG) await say(`Подарочные коды: ${WRONG} неверных за час. Похоже, кто-то подбирает коды. Подобрать их почти невозможно, делать ничего не нужно.`); stop(404, 'code');
    }
  };

  const admin = {
    shop: [1, async () => {
      await tick(true); const r = await current();
      return { ...r, now: view(r), modes: MODES, limits: TUNE, google: google.on, products: await sql`select sku, want, done, at, by, error from melt.play order by length(sku), sku`, past: await sql`select id::int, at, by, note, v from melt.shop order by id desc limit 30`,
        steps: await sql`select s, k, c, ver, sum(n)::int n, max(last) last from melt.step where d > (now() at time zone 'utc')::date - 30 group by s, k, c, ver order by max(last) desc limit 500`,
        gifts: await sql`select g.id::int, g.code, g.what, g.uses, g.till, g.note, g.by, g.at, g.off, count(u.mark)::int used, max(u.at) last from melt.gift g left join melt.gift_use u on u.gift = g.id group by g.id order by g.id desc limit 200` };
    }],
    // base: the version the page was opened with, so that two people do not write over each other.
    shopSave: [3, async (me, b) => {
      const v = clean(b.v), note = text(b.note, 200); await sql.begin(async tx => { await tx`lock table melt.shop in exclusive mode`; const [{ id }] = await tx`select coalesce(max(id), 0)::int id from melt.shop`; if (id !== b.base) stop(409, 'changed'); await tx`insert into melt.shop (by, note, v) values (${me.login}, ${note}, ${tx.json(v)})`; });
      await log(me.login, 'shop', '', { note }); await tick(true); return { id: (await current()).id };
    }],
    // By hand: a person has put the price into the Play Console.
    shopDone: [3, async (me, b) => { if (!isSku(b.sku)) bad('value'); const [r] = await sql`update melt.play set done = want, at = now(), by = ${me.login}, error = '', tries = 0 where sku = ${b.sku} and want = ${sql.json({ usd: b.usd, on: !!b.on })} returning sku`; if (!r) stop(409, 'changed'); await log(me.login, 'shopDone', '', { sku: b.sku, usd: b.usd, on: !!b.on }); return {}; }],
    shopAgain: [3, async () => { await sql`update melt.play set due = now(), tries = 0 where done is distinct from want`; await tick(true); return {}; }],
    shopTest: [3, async () => { if (!google.on) return { ok: false, error: 'no key' }; try { return { ok: true, n: (await google.list()).length }; } catch (e) { return { ok: false, error: String(e.message).slice(0, 300) }; } }],
    giftAdd: [2, async (me, b) => {
      const what = gives(b.what), uses = Number.isInteger(b.uses) && b.uses > 0 && b.uses <= 10000 ? b.uses : bad('uses'), n = Number.isInteger(b.n) && b.n > 0 && b.n <= 100 ? b.n : 1, till = b.till ? date(b.till) : null; if (me.role !== 'owner' && uses * n > 5) stop(403, 'role'); const made = [];
      while (made.length < n) { const c = code(), [r] = await sql`insert into melt.gift (code, what, uses, till, note, by) values (${plain(c)}, ${sql.json(what)}, ${uses}, ${till}, ${text(b.note, 200)}, ${me.login}) on conflict (code) do nothing returning id`; if (r) made.push(c); }
      await log(me.login, 'gift', '', { what, uses, n }); return { codes: made };
    }],
    giftOff: [2, async (me, b) => { if (!Number.isSafeInteger(b.id)) bad('number'); await sql`update melt.gift set off = ${!!b.off} where id = ${b.id}`; await log(me.login, 'giftOff', '', { id: b.id, off: !!b.off }); return {}; }]
  };
  // Codes that nobody can use any more go after a year.
  const sweep = async () => { await sql`delete from melt.step where d < now() - interval '400 days'`; await sql`delete from melt.gift where (off or till < now()) and at < now() - ${365 * DAY / 1000} * interval '1 second'`; };
  return { game, admin, tick, sweep };
}
