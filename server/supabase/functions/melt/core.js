// The support server. handle(request) answers the game and the admin page; it knows nothing about where it runs:
// index.ts starts it on Supabase, local.mjs on a computer. sql is the "postgres" package, env the settings (see README.md).
import { b64, checkPass, familyCode, hashPass, newKey, newOtp, otpStep, random, sha, sixDigits } from './tools.js';
import { changes, cleanHome, cleanState, dropped, further, inspect, mendHere, okFix, OPS, wonIsles } from './saves.js';
import { LANGS, mail } from './mail.js';
import { pretend, unpretend } from './pretend.js';
import { shop } from './shop.js';

const ROLE = { viewer: 1, support: 2, owner: 3 }, DAY = 864e5, EVERY = 300;
// How long things are kept, in days. The same numbers stand in the notice for parents.
export const KEEP = { asked: 7, quiet: 365, gone: 30, crash: 90, event: 365, snaps: 30, audit: 730 };
class Stop extends Error { constructor(status, code) { super(code); this.status = status; } }
const stop = (status, code) => { throw new Stop(status, code); };
const text = (v, top, need) => { v = typeof v === 'string' ? v.replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, '').trim().slice(0, top) : ''; if (need && !v) stop(400, 'empty'); return v; };
const oneOf = (v, list, other) => list.includes(v) ? v : other;
const whole = v => Number.isSafeInteger(v) ? v : stop(400, 'number');
const isMail = v => typeof v === 'string' && v.length < 200 && /^[^\s@<>"',;]+@[^\s@<>"',;]+\.[^\s@<>"',;]{2,}$/.test(v);

export function server({ sql, env, now = () => Date.now() }) {
  const site = (env.SITE || '').replace(/\/$/, ''), origins = (env.ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean);
  const say = (body, way = 'telegram', more = {}) => sql`insert into melt.outbox ${sql({ way, body, ...more })}`;
  const log = (by, act, family = '', data = {}) => sql`insert into melt.audit (by, act, family, data) values (${by}, ${act}, ${family}, ${sql.json(data)})`;
  const event = (family, child, kind, data = {}) => sql`insert into melt.event (family, child, kind, data) values (${family}, ${child}, ${kind}, ${sql.json(data)})`;

  // At most `top` tries in `secs` seconds. Counted in the database, because every request may be served by another copy.
  async function brake(k, top, secs) {
    const [r] = await sql`insert into melt.brake as b (k, n, till) values (${k}, 1, now() + ${secs} * interval '1 second')
      on conflict (k) do update set n = case when b.till < now() then 1 else b.n + 1 end, till = case when b.till < now() then excluded.till else b.till end returning n`;
    if (r.n > top) stop(429, 'slow');
  }
  // The address of a visitor is never kept: only a mark that changes every day.
  const who = async q => (await sha((q.headers.get('x-forwarded-for') || '').split(',')[0].trim() + new Date(now()).toISOString().slice(0, 10) + (env.SALT || ''))).slice(0, 16);

  const store = shop({ sql, env, now, stop, text, log, say });

  async function config() { const c = { collect: true, every: EVERY, notice: null }; for (const r of await sql`select k, v from melt.config`) c[r.k] = r.v; return c; }

  // ---------- the game ----------
  // The family of the device that asks; f.dev is the device itself.
  async function device(b) {
    const key = text(b.key, 100, true), [f] = await sql`select f.*, d.id dev from melt.device d join melt.family f on f.id = d.family where d.secret = ${await sha(key)}`; if (!f) stop(401, 'unknown');
    return f;
  }
  const PLACES = ['web', 'android', 'ios'], DEVICES = 10;
  // Six digits for the device that asked; they belong to this one device, so nobody else can use up its tries.
  async function digits(f) { const d = sixDigits(); await sql`delete from melt.token where family = ${f.id} and kind = 'enter'`; await sql`insert into melt.token (hash, family, kind, till) values (${await sha(`${f.id}:${d}`)}, ${f.id}, 'enter', now() + interval '30 minutes')`; return d; }
  // The letter to a parent who wants to come in. Somebody new gets the question, a known parent only the digits. The game is not told which, or it would say who plays.
  async function invite(f) {
    await sql`delete from melt.token where family = ${f.id} and kind = 'agree'`; const d = await digits(f), [known] = await sql`select * from melt.family where email = ${f.email} and consent = 'yes' and not made_up`;
    if (known) await post({ ...f, lang: known.lang }, 'enter', { digits: d }); else await post(f, 'agree', { digits: d, link: `${site}/help.html#yes=${await token(f.id, 'agree', KEEP.asked)}`, code: f.code });
  }
  // The parent has answered the letter. With an account already there, the new device joins it; otherwise this is the account from now on.
  async function settle(f) {
    if (f.consent === 'yes') return f;
    const done = await sql.begin(async tx => {
      await tx`select pg_advisory_xact_lock(hashtext(${f.email}))`; const [now_] = await tx`select * from melt.family where id = ${f.id}`; if (!now_ || now_.consent === 'yes') return now_;
      const [old] = await tx`select * from melt.family where email = ${f.email} and consent = 'yes' and not made_up`;
      if (!old) return (await tx`update melt.family set consent = 'yes', agreed_at = now() where id = ${f.id} returning *`)[0];
      await tx`update melt.device set family = ${old.id}, seen_at = now() where family = ${f.id}`; await tx`delete from melt.family where id = ${f.id}`;
      await tx`delete from melt.device where family = ${old.id} and id not in (select id from melt.device where family = ${old.id} order by seen_at desc, id desc limit ${DEVICES})`; return { ...old, joined: true };
    });
    if (!done) stop(404, 'link'); if (done.joined) await event(done.id, null, 'entered');
    else if (done.id === f.id) { await event(f.id, null, 'agreed'); await post(done, 'agreed', { link: `${site}/help.html#my=${await token(f.id, 'care', 400)}`, code: f.code }, env.LOCAL ? 0 : 600); }
    return done;
  }
  async function token(family, kind, days) { const t = newKey(); await sql`insert into melt.token (hash, family, kind, till) values (${await sha(t)}, ${family}, ${kind}, now() + ${days} * interval '1 day')`; return t; }
  async function byToken(t, kinds) { const [r] = await sql`select t.hash, t.kind, f.* from melt.token t join melt.family f on f.id = t.family where t.hash = ${await sha(text(t, 100, true))} and t.till > now()`; if (!r || !kinds.includes(r.kind)) stop(404, 'link'); return r; }
  const post = (f, what, data, later = 0) => { if (f.made_up) return; const m = mail(what, f.lang, { policy: `${site}/help.html#${f.lang}`, ...data }); return say(m.body, 'mail', { to_: f.email, title: m.title, family: f.id, due: new Date(now() + later * 1000) }); };

  const game = {
    // A parent types an address, on the first device or on another one. Nothing of the child is taken until the letter is answered.
    async join(b, q) {
      await brake('join ' + await who(q), 6, 3600); const email = text(b.email, 200).toLowerCase(); if (!isMail(email)) stop(400, 'email'); await brake('mail ' + await sha(email), 5, 86400);
      if (!(await config()).collect) stop(503, 'closed');
      const key = newKey(), place = oneOf(b.place, PLACES, 'web'), ver = text(b.ver, 20); let f; for (let i = 0; i < 5 && !f; i++) [f] = await sql`insert into melt.family ${sql({ code: familyCode(), email, lang: oneOf(b.lang, LANGS, 'en'), place, ver, terms: text(b.terms, 20) })} on conflict (code) do nothing returning *`;
      await sql`insert into melt.device ${sql({ family: f.id, secret: await sha(key), place, ver })}`; await invite(f); return { key, consent: 'asked' };
    },
    // Asks for the letter again, perhaps to another address.
    async again(b) {
      const f = await device(b); if (f.consent === 'yes') return { consent: 'yes' }; await brake('again ' + f.id, 4, 3600); const email = b.email ? text(b.email, 200).toLowerCase() : f.email; if (!isMail(email)) stop(400, 'email'); await brake('mail ' + await sha(email), 5, 86400);
      await sql`update melt.family set email = ${email} where id = ${f.id}`; await invite({ ...f, email }); return { consent: 'asked' };
    },
    // The digits from the letter, typed on the device that asked. Back come the children of the account, if there are any.
    async enter(b) {
      const f = await device(b); await brake('enter ' + f.dev, 6, 1800);
      if (f.consent !== 'yes') { const [t] = await sql`delete from melt.token where hash = ${await sha(`${f.id}:${text(b.digits, 12, true).replace(/\D/g, '')}`)} and family = ${f.id} and kind = 'enter' and till > now() returning family`; if (!t) stop(404, 'digits'); }
      const g = await settle(f); return { consent: 'yes', code: g.code, owned: g.owned, kids: await children(g.id) };
    },
    // This device, or another one of the account, is signed out. What is kept stays, and so does the progress on the device.
    async leave(b) { const f = await device(b), id = b.device ? whole(b.device) : f.dev, r = await sql`delete from melt.device where id = ${id} and family = ${f.id} returning id`; if (r.length) await event(f.id, null, 'left'); return Number(id) === Number(f.dev) ? { gone: true } : talk(f); },
    async sync(b) {
      const f = await device(b), c = await config(); if (f.consent !== 'yes') return { consent: 'asked', next: 60 };
      await brake('sync ' + f.id, 120, 3600);
      const ver = text(b.ver, 20), place = oneOf(b.place, PLACES, f.place), dev = {}, flags = new Set(), revs = b.revs && typeof b.revs === 'object' ? b.revs : {}, taken = {};
      for (const k of ['w', 'h', 'dpr', 'mem', 'cores', 'sharp', 'lite', 'fps']) if (Number.isFinite(b.device?.[k])) dev[k] = +(+b.device[k]).toFixed(2); for (const k of ['os', 'gl', 'browser']) if (b.device?.[k]) dev[k] = text(b.device[k], 80);
      if (c.collect) await sql.begin(async tx => {
        const keep = Array.isArray(b.kids) ? b.kids.slice(0, 12) : [];
        for (const k of keep) { const rev = await takeChild(tx, f, k, revs[k?.id]); if (rev) taken[k.id] = rev; }
        // Only what a parent deleted goes, never what one device merely does not know.
        const gone = Array.isArray(b.gone) ? b.gone.filter(Number.isSafeInteger).slice(0, 20) : []; if (gone.length) await tx`update melt.child set gone_at = now() where family = ${f.id} and gone_at is null and id = any(${gone})`;
        for (const a of Array.isArray(b.done) ? b.done.slice(0, 50) : []) await fixDone(tx, f, a);
      });
      if (c.collect) for (const e of Array.isArray(b.errors) ? b.errors.slice(0, 20) : []) await takeError(f, e, ver, place, dev);
      if (b.start) await event(f.id, Number.isSafeInteger(b.cur) ? b.cur : null, 'start', { ver, place, ...(b.fell ? { fell: 1 } : {}) });
      for (const r of await sql`select state from melt.child where family = ${f.id} and gone_at is null`) inspect(r.state).forEach(x => flags.add(x));
      const [{ n }] = await sql`select coalesce(sum(n), 0)::int n from melt.crash where family = ${f.id} and at > now() - interval '7 days'`; if (n >= 3) flags.add('errors'); if (b.fell) flags.add('fell');
      const owned = [...new Set([...f.owned, ...(Array.isArray(b.owned) ? b.owned.filter(i => Number.isInteger(i) && i >= 0 && i < 12) : [])])].sort((x, y) => x - y), info = Object.keys(dev).length ? dev : f.device;
      await sql`update melt.family set ${sql({ seen_at: new Date(now()), ver: ver || f.ver, place, device: sql.json(info), flags: [...flags], owned, lang: oneOf(b.lang, LANGS, f.lang) })} where id = ${f.id}`;
      await sql`update melt.device set ${sql({ seen_at: new Date(now()), place, ...(ver ? { ver } : {}), ...(Object.keys(dev).length ? { info: sql.json(dev) } : {}) })} where id = ${f.dev}`;
      // What another device has changed since this one looked: newer saves, and profiles that were deleted there.
      const all = b.revs ? await children(f.id, true) : []; for (const k of all) if (!k.gone && k.dev === Number(f.dev)) taken[k.id] = k.rev;   // its own, even when the answer to it got lost
      const [{ many }] = await sql`select count(*)::int many from melt.device where family = ${f.id}`;
      return { consent: 'yes', code: f.code, owned, many, revs: taken, kids: all.filter(k => !k.gone && k.rev > (taken[k.id] || +revs[k.id] || 0)), gone: all.filter(k => k.gone && revs[k.id]).map(k => k.id), ...await waiting(f, c) };
    },
    async write(b) {
      const f = await device(b); if (f.consent !== 'yes') stop(403, 'consent'); await brake('write ' + f.id, 10, 3600); const t = text(b.text, 2000, true);
      let [open] = b.ticket ? await sql`select * from melt.ticket where id = ${whole(b.ticket)} and family = ${f.id}` : [], fresh = !open;
      if (!open) [open] = await sql`insert into melt.ticket (family, about) values (${f.id}, ${oneOf(b.about, ['lost', 'broken', 'slow', 'tasks', 'pay', 'idea', 'other'], 'other')}) returning *`;
      await sql`insert into melt.letter (ticket, from_us, text) values (${open.id}, false, ${t})`; await sql`update melt.ticket set status = 'open', last_at = now() where id = ${open.id}`; await event(f.id, null, 'letter', { ticket: open.id });
      await say(`✉️ ${fresh ? 'Новое обращение' : 'Ответ в обращении'} №${open.id}, семья ${f.code}. ${adminLink(`ticket=${open.id}`)}`); return talk(f);
    },
    async talk(b) { const f = await device(b); await sql`update melt.letter l set read_at = now() from melt.ticket t where t.id = l.ticket and t.family = ${f.id} and l.from_us and l.read_at is null`; return talk(f); },
    async rate(b) { const f = await device(b), n = whole(b.n); if (n < 1 || n > 3) stop(400, 'number'); await sql`update melt.ticket set rated = ${n} where id = ${whole(b.ticket)} and family = ${f.id}`; return talk(f); },
    async mine(b) { return everything(await device(b)); },
    async forget(b) { const f = await device(b); await erase(f, 'parent'); return { gone: true }; },
    // The page the links in the e-mails lead to.
    async look(b) { const f = await byToken(b.token, ['agree', 'care']); return { kind: f.kind, code: f.code, consent: f.consent, lang: f.lang, asked: f.asked_at, agreed: f.agreed_at }; },
    async agree(b) {
      const f = await byToken(b.token, ['agree']); await sql`delete from melt.token where hash = ${f.hash}`; return { consent: 'yes', code: (await settle(f)).code };
    },
    async careMine(b) { return everything(await byToken(b.token, ['care'])); },
    async careForget(b) { await erase(await byToken(b.token, ['care', 'agree']), 'parent'); return { gone: true }; }
  };
  const children = async (family, all) => (await sql`select id, age, rev, dev::int, state, home, gone_at from melt.child where family = ${family} ${all ? sql`` : sql`and gone_at is null`} order by id`).map(({ gone_at, ...k }) => gone_at ? { id: k.id, gone: true } : k);
  const adminLink = at => env.ADMIN ? `${env.ADMIN}#${at}` : '';

  const event_ = (tx, family, child, kind, data) => tx`insert into melt.event (family, child, kind, data) values (${family}, ${child}, ${kind}, ${tx.json(data)})`;
  // base: the number of the save this one grew from. Answers with the new number, or with nothing when the save of another device goes on.
  async function takeChild(tx, f, k, base) {
    if (!Number.isSafeInteger(k?.id) || k.id < 1 || k.id > 999) return; const state = cleanState(k.state), home = cleanHome(k.home), age = Math.min(12, Math.max(3, Math.round(+k.age) || 7)); if (!state?.v) return;
    const [old] = await tx`select * from melt.child where family = ${f.id} and id = ${k.id} for update`;
    let rev = 1; if (!old) await tx`insert into melt.child (family, id, age, state, home, dev) values (${f.id}, ${k.id}, ${age}, ${tx.json(state)}, ${home && tx.json(home)}, ${f.dev})`;
    else {
      // A profile that was deleted on another device stays deleted.
      if (old.gone_at) return; rev = old.rev + 1;
      if (Number(old.dev) !== Number(f.dev) && !(base >= old.rev)) { const mine = further(state, old.state); await snap(tx, f.id, mine ? old : { id: k.id, state, home }, 'other'); await event_(tx, f.id, k.id, 'both', { kept: mine ? 'new' : 'old' }); if (!mine) return; }
      // An earlier save is put aside once in six hours of play, at every cleared island, and always when progress goes backwards.
      const [last] = await tx`select at from melt.snap where family = ${f.id} and child = ${k.id} order by at desc limit 1`, fell = dropped(old.state, state), won = wonIsles(state).length > wonIsles(old.state).length;
      if (fell || won || !last || now() - last.at > DAY / 4) await snap(tx, f.id, old, fell ? 'drop' : won ? 'island' : 'time');
      await tx`update melt.child set age = ${age}, state = ${tx.json(state)}, home = ${home ? tx.json(home) : old.home && tx.json(old.home)}, at = now(), rev = ${rev}, dev = ${f.dev} where family = ${f.id} and id = ${k.id}`;
      for (const [kind, data] of changes(old.state, state)) await tx`insert into melt.event (family, child, kind, data) values (${f.id}, ${k.id}, ${kind}, ${tx.json(data)})`;
    }
    const d = state.day; if (/^\d{4}-\d{1,2}-\d{1,2}$/.test(d?.d || '')) await tx`insert into melt.day (family, child, d, secs, jobs) values (${f.id}, ${k.id}, ${d.d}, ${Math.min(86400, Math.max(0, Math.round(d.s || 0)))}, ${Math.min(9999, Math.max(0, d.jobs | 0))}) on conflict (family, child, d) do update set secs = greatest(melt.day.secs, excluded.secs), jobs = greatest(melt.day.jobs, excluded.jobs)`;
    const sum = {}; for (const l of Array.isArray(state.log) ? state.log : []) if (/^\d{4}-\d{1,2}-\d{1,2}$/.test(l?.d || '') && /^\w{1,20}$/.test(l.k || '')) { const s = sum[l.d + ' ' + l.k] ||= { family: f.id, child: k.id, d: l.d, k: l.k, n: 0, ok: 0, secs: 0 }; s.n++; s.ok += l.ok ? 1 : 0; s.secs += Math.min(300, l.s | 0); }
    // The list of the game holds the last 400 tasks, so an older day may be cut short there: what is known already stays.
    const rows = Object.values(sum).filter(r => now() - new Date(r.d) < 4 * DAY); if (rows.length) await tx`insert into melt.task ${tx(rows)} on conflict (family, child, d, k) do update set n = excluded.n, ok = excluded.ok, secs = excluded.secs where excluded.n >= melt.task.n`;
    return rev;
  }
  async function snap(tx, family, c, why) {
    const [s] = await tx`insert into melt.snap (family, child, why, state, home) values (${family}, ${c.id}, ${why}, ${tx.json(c.state)}, ${c.home && tx.json(c.home)}) returning id`;
    await tx`delete from melt.snap where family = ${family} and child = ${c.id} and id not in (select id from melt.snap where family = ${family} and child = ${c.id} order by at desc, id desc limit ${KEEP.snaps})`; return s.id;
  }
  async function fixDone(tx, f, a) {
    if (!Number.isSafeInteger(a?.id)) return; const [x] = await tx`select * from melt.fix where id = ${a.id} and family = ${f.id} and state = 'wait' for update`; if (!x) return; let before = null;
    // The save as it was the moment before the repair comes along, so that the repair can be taken back exactly.
    const was = cleanState(a.before), [c] = was?.v && x.child ? await tx`select id from melt.child where family = ${f.id} and id = ${x.child}` : []; if (c) before = await snap(tx, f.id, { id: x.child, state: was, home: cleanHome(a.home) }, 'before');
    await tx`update melt.fix set state = ${a.ok ? 'done' : 'failed'}, why = ${text(a.why, 200)}, done_at = now(), snap = ${before} where id = ${x.id}`;
    await tx`insert into melt.event (family, child, kind, data) values (${f.id}, ${x.child}, 'fixed', ${tx.json({ op: x.op, ok: !!a.ok, fix: Number(x.id) })})`;
  }
  // Errors that look the same are one issue: numbers and addresses differ, the words and the names of the first functions do not.
  async function takeError(f, e, ver, place, dev) {
    const message = text(e?.message, 300) || 'unknown', stack = text(e?.stack, 3000), names = [...stack.matchAll(/(?:^|\n)\s*(?:at\s+)?([\w$.<>]+)\s*[(@]/g)].map(m => m[1]).slice(0, 3).join('<');
    const mark = (await sha(message.replace(/https?:\S+/g, 'URL').replace(/\d+/g, '#') + '|' + names)).slice(0, 24), n = Math.min(1000, Math.max(1, e?.n | 0)), at = new Date(Math.min(now(), Math.max(now() - 30 * DAY, +e?.at || now())));
    const [i] = await sql`insert into melt.issue as i (mark, message, place, n, first_at, last_at) values (${mark}, ${message}, ${names}, ${n}, ${at}, ${at}) on conflict (mark) do update set n = i.n + excluded.n, last_at = greatest(i.last_at, excluded.last_at) returning *, (xmax = 0) fresh`;
    await sql`insert into melt.crash (issue, family, at, ver, place, stack, trail, device, n) values (${i.id}, ${f.id}, ${at}, ${text(e?.ver, 20) || ver}, ${place}, ${stack}, ${sql.json((Array.isArray(e?.trail) ? e.trail : []).slice(-25).map(x => text(x, 80)))}, ${sql.json(dev)}, ${n})`;
    const again = i.status === 'fixed' && newer(text(e?.ver, 20) || ver, i.fixed_in); if (again) await sql`update melt.issue set status = 'new' where id = ${i.id}`;
    if (i.fresh || again) await say(`${again ? '🔁 Ошибка вернулась' : '⚠️ Новая ошибка'} №${i.id}, версия ${ver}. ${adminLink(`issue=${i.id}`)}`);
  }
  async function waiting(f, c) {
    const fixes = await sql`select id, child, op, args from melt.fix where family = ${f.id} and state = 'wait' and (device is null or device = ${f.dev}) order by id limit 20`, out = [];
    for (const x of fixes) { const o = { id: Number(x.id), child: x.child, op: x.op, args: x.args }; if (OPS[x.op]?.snap) { const [s] = await sql`select s.state, s.home, c.age from melt.snap s join melt.child c on c.family = s.family and c.id = s.child where s.id = ${x.args.snap} and s.family = ${f.id} and s.child = ${x.child}`; if (!s) { await sql`update melt.fix set state = 'failed', why = 'no snap', done_at = now() where id = ${x.id}`; continue; } Object.assign(o, s); } out.push(o); }
    const [{ n }] = await sql`select count(*)::int n from melt.letter l join melt.ticket t on t.id = l.ticket where t.family = ${f.id} and l.from_us and l.read_at is null`, [{ open }] = await sql`select count(*)::int as open from melt.ticket where family = ${f.id} and status = 'open'`;
    return { fixes: out, letters: n, notice: c.notice?.[f.lang] || c.notice?.en || '', next: open ? Math.min(60, c.every) : c.every };
  }
  async function talk(f) {
    const list = await sql`select id, about, status, made_at, rated from melt.ticket where family = ${f.id} order by last_at desc limit 20`, letters = list.length ? await sql`select ticket, from_us, text, at from melt.letter where ticket = any(${list.map(t => t.id)}) order by id` : [];
    const fixes = await sql`select op, args, child, done_at from melt.fix where family = ${f.id} and state = 'done' order by id desc limit 10`;
    const devices = await sql`select id::int, place, info, seen_at from melt.device where family = ${f.id} order by seen_at desc, id desc`;
    return { code: f.code, email: f.email, devices: devices.map(d => ({ id: d.id, place: d.place, os: d.info.os || '', browser: d.info.browser || '', at: d.seen_at, me: d.id === Number(f.dev) })), tickets: list.map(t => ({ ...t, id: Number(t.id), letters: letters.filter(l => l.ticket === t.id).map(l => ({ us: l.from_us, text: l.text, at: l.at })) })), fixes };
  }
  // All that is kept about a family, for the parent who asks.
  async function everything(f) {
    const id = f.id, [fam] = await sql`select code, email, consent, asked_at, agreed_at, terms, lang, place, ver, device, owned, flags, seen_at from melt.family where id = ${id}`;
    return { made: new Date(now()), family: fam, devices: await sql`select place, ver, info, made_at, seen_at from melt.device where family = ${id} order by id`, children: await sql`select id, age, state, home, since, at, gone_at from melt.child where family = ${id}`, earlier: await sql`select child, at, why, state, home from melt.snap where family = ${id} order by at`, days: await sql`select child, d, secs, jobs from melt.day where family = ${id} order by d`, tasks: await sql`select child, d, k, n, ok, secs from melt.task where family = ${id} order by d`,
      events: await sql`select child, kind, data, at from melt.event where family = ${id} order by at`, errors: await sql`select i.message, c.at, c.ver, c.stack, c.trail, c.device from melt.crash c join melt.issue i on i.id = c.issue where c.family = ${id} order by c.at`, repairs: await sql`select child, op, args, reason, state, made_at, done_at from melt.fix where family = ${id} order by id`, letters: await sql`select t.about, l.from_us, l.text, l.at from melt.letter l join melt.ticket t on t.id = l.ticket where t.family = ${id} order by l.id`, notes: await sql`select text, at from melt.note where family = ${id} order by id` };
  }
  async function erase(f, by) { await sql`delete from melt.family where id = ${f.id}`; await log(by, 'erase', f.code); }

  // ---------- the admin page ----------
  async function staff(q) {
    const t = (q.headers.get('authorization') || '').replace(/^Bearer /, ''); if (!t) stop(401, 'login');
    const [s] = await sql`update melt.session x set used_at = now() from melt.staff s where x.hash = ${await sha(t)} and s.id = x.staff and not s.off and x.made_at > now() - interval '12 hours' and x.used_at > now() - interval '2 hours' returning s.*, x.hash`; if (!s) stop(401, 'login'); return s;
  }
  const family = async code => { const [f] = await sql`select * from melt.family where code = ${text(code, 20, true).toUpperCase()}`; return f || stop(404, 'family'); };
  const passOk = p => typeof p === 'string' && p.length >= 12 && p.length <= 200 ? p : stop(400, 'password');
  const loginOk = l => /^[a-z0-9._-]{3,30}$/.test(l = text(l, 30).toLowerCase()) ? l : stop(400, 'loginname');
  async function command(tx, me, f, child, op, args, reason, batch = '', dev = null) {
    const [x] = await tx`insert into melt.fix (family, child, op, args, reason, by, batch, device) values (${f.id}, ${child}, ${op}, ${tx.json(args)}, ${reason}, ${me.login}, ${batch}, ${dev}) returning id`; return Number(x.id);
  }
  // Who a mass repair or a letter is for.
  function chosen(s = {}) {
    const day = v => Number.isInteger(v) && v > 0 && v < 1000;
    return sql`from melt.family f where f.consent = 'yes' and f.made_up = ${!!s.pretend}
      ${s.place ? sql`and f.place = ${text(s.place, 10)}` : sql``} ${s.ver ? sql`and f.ver = ${text(s.ver, 20)}` : sql``} ${s.lang ? sql`and f.lang = ${text(s.lang, 5)}` : sql``}
      ${s.flag ? sql`and ${text(s.flag, 20)} = any(f.flags)` : sql``} ${s.tag ? sql`and ${text(s.tag, 30)} = any(f.tags)` : sql``} ${s.issue ? sql`and exists (select 1 from melt.crash c where c.family = f.id and c.issue = ${whole(s.issue)})` : sql``}
      ${day(s.seen) ? sql`and f.seen_at > now() - ${s.seen} * interval '1 day'` : sql``} ${day(s.quiet) ? sql`and f.seen_at < now() - ${s.quiet} * interval '1 day'` : sql``}`;
  }
  const BULK = ['coins', 'isles', 'picture', 'refresh'];

  const admin = {
    // name: [who may, what it does]. me: the one who asks, b: the request.
    me: [1, async me => ({ login: me.login, role: me.role, local: !!env.LOCAL, ways: { telegram: !!env.TELEGRAM_TOKEN, mail: !!env.RESEND_KEY } })],
    logout: [1, async me => { await sql`delete from melt.session where hash = ${me.hash}`; return {}; }],
    password: [1, async (me, b) => { if (!await checkPass(text(b.old, 200), me.pass)) stop(403, 'wrong'); await sql`update melt.staff set pass = ${await hashPass(passOk(b.pass))} where id = ${me.id}`; await sql`delete from melt.session where staff = ${me.id} and hash <> ${me.hash}`; await log(me.login, 'password'); return {}; }],

    summary: [1, async (me, b) => {
      // The figures are of the real families, or, when asked, of the made-up ones.
      const real = sql`f.consent = 'yes' and f.made_up = ${!!b.pretend}`, T = sql`(now() at time zone 'utc')::date`;
      const [n] = await sql`select count(*) filter (where ${real})::int families, count(*) filter (where f.consent = 'asked' and f.made_up = ${!!b.pretend})::int asked, count(*) filter (where ${real} and agreed_at > now() - interval '7 days')::int new7, count(*) filter (where f.made_up)::int made_up, count(*) filter (where ${real} and flags <> '{}')::int look from melt.family f`;
      const days = await sql`select to_char(g, 'YYYY-MM-DD') d, count(distinct (x.family, x.child))::int kids, count(distinct x.family)::int families, coalesce(sum(x.secs), 0)::int secs, coalesce(sum(x.jobs), 0)::int jobs from generate_series(${T} - 29, ${T}, interval '1 day') g left join (melt.day x join melt.family f on f.id = x.family and ${real}) on x.d = g::date group by g order by g`;
      const [u] = await sql`select count(distinct (x.family, x.child)) filter (where x.d = ${T})::int dau, count(distinct (x.family, x.child)) filter (where x.d > ${T} - 7)::int wau, count(distinct (x.family, x.child)) filter (where x.d > ${T} - 30)::int mau from melt.day x join melt.family f on f.id = x.family and ${real}`;
      // Came back: of the children whose first day was long enough ago, how many played again on that day after it.
      const back = await sql`with first as (select x.family, x.child, min(x.d) d from melt.day x join melt.family f on f.id = x.family and ${real} group by 1, 2) select n, count(*)::int base, count(*) filter (where exists (select 1 from melt.day y where y.family = first.family and y.child = first.child and y.d = first.d + n))::int came from first cross join (values (1), (7), (30)) v(n) where first.d + n < ${T} group by n order by n`;
      const isles = await sql`with c as (select c.state from melt.child c join melt.family f on f.id = c.family and ${real} where c.gone_at is null) select g i, count(*) filter (where coalesce((state->>'open')::int, 0) >= g)::int reached, count(*) filter (where case when coalesce((state->>'isle')::int, 0) = g then coalesce((state->>'won')::int, 0) = 1 else coalesce((state->'saves'->g->>'won')::int, 0) = 1 end)::int won from c cross join generate_series(0, 11) g group by g order by g`;
      const times = await sql`select (data->>'i')::int i, percentile_cont(.5) within group (order by (data->>'s')::int)::int mid, count(*)::int n from melt.event e join melt.family f on f.id = e.family and ${real} where kind = 'island' and (data->>'s')::int > 0 group by 1 order by 1`;
      const tasks = await sql`select k, sum(x.n)::int n, sum(ok)::int ok, sum(secs)::int secs from melt.task x join melt.family f on f.id = x.family and ${real} where x.d > ${T} - 30 group by k order by sum(ok)::float / sum(x.n)`;
      const [st] = await sql`select count(*)::int starts, count(*) filter (where data ? 'fell')::int fell from melt.event e join melt.family f on f.id = e.family and ${real} where kind = 'start' and at > now() - interval '7 days'`, [cr] = await sql`select count(distinct c.family)::int hit, (select count(*)::int from melt.family f where ${real} and seen_at > now() - interval '7 days') active from melt.crash c join melt.family f on f.id = c.family and ${real} where c.at > now() - interval '7 days'`;
      const [tk] = await sql`select count(*) filter (where status = 'open')::int as open, percentile_cont(.5) within group (order by extract(epoch from answered_at - made_at)) filter (where answered_at > now() - interval '30 days')::int first, avg(rated)::float rated from melt.ticket t join melt.family f on f.id = t.family and ${real}`, [is] = await sql`select count(*) filter (where status = 'new')::int fresh from melt.issue where (mark like 'made-up %') = ${!!b.pretend}`;
      const vers = await sql`select place, ver, count(*)::int n from melt.family f where ${real} and seen_at > now() - interval '30 days' group by 1, 2 order by 3 desc limit 12`, [out] = await sql`select count(*) filter (where sent_at is null)::int wait, count(*) filter (where sent_at is null and tries > 2)::int bad from melt.outbox`;
      return { n, u, days, back, isles, times, tasks, starts: st, crash: cr, tickets: tk, issues: is, vers, outbox: out };
    }],

    families: [1, async (me, b) => {
      const q = text(b.q, 200), mailed = isMail(q.toLowerCase()), page = Math.max(0, b.page | 0), sort = { seen: sql`f.seen_at desc`, new: sql`f.asked_at desc`, jobs: sql`jobs desc`, errors: sql`errors desc, f.seen_at desc` }[b.sort] || sql`f.seen_at desc`;
      const list = await sql`select f.code, f.consent, f.place, f.ver, f.lang, f.flags, f.tags, f.seen_at, f.asked_at, f.made_up, (select count(*)::int from melt.child c where c.family = f.id and gone_at is null) kids, (select coalesce(array_agg(c.age order by c.id), '{}') from melt.child c where c.family = f.id and gone_at is null) ages, (select coalesce(sum(coalesce((c.state->>'jobs')::int, 0)), 0)::int from melt.child c where c.family = f.id) jobs, (select coalesce(sum(n), 0)::int from melt.crash c where c.family = f.id and c.at > now() - interval '7 days') errors, (select count(*)::int from melt.ticket t where t.family = f.id and status = 'open') letters
        from melt.family f where f.made_up = ${!!b.pretend} ${q ? mailed ? sql`and f.email = ${q.toLowerCase()}` : sql`and (f.code ilike ${'%' + q.replace(/[%_\\]/g, '') + '%'} or ${q} = any(f.tags))` : sql``} ${b.flag ? b.flag === 'any' ? sql`and f.flags <> '{}'` : sql`and ${text(b.flag, 20)} = any(f.flags)` : sql``} ${b.place ? sql`and f.place = ${text(b.place, 10)}` : sql``} ${b.issue ? sql`and exists (select 1 from melt.crash c where c.family = f.id and c.issue = ${whole(b.issue)})` : sql``} order by ${sort} limit 51 offset ${page * 50}`;
      return { list: list.slice(0, 50), more: list.length > 50 };
    }],
    family: [1, async (me, b) => {
      const f = await family(b.code), id = f.id; const [local, host] = f.email.split('@');
      const { id: _, email: __, ...open } = f;
      return { family: { ...open, email: `${local.slice(0, 1)}•••@${host}` }, devices: await sql`select id::int, place, ver, info, made_at, seen_at from melt.device where family = ${id} order by seen_at desc`, children: await sql`select id, age, state, home, since, at, gone_at from melt.child where family = ${id} order by id`, snaps: await sql`select id::int, child, at, why, (state->>'coins')::float coins, (state->>'isle')::int isle, (state->>'open')::int as open, (state->>'jobs')::int jobs from melt.snap where family = ${id} order by at desc limit 120`,
        days: await sql`select child, to_char(d, 'YYYY-MM-DD') d, secs, jobs from melt.day where family = ${id} and d > now() - interval '60 days' order by d`, tasks: await sql`select child, k, sum(n)::int n, sum(ok)::int ok, sum(secs)::int secs from melt.task where family = ${id} group by 1, 2 order by 1, 2`, events: await sql`select child, kind, data, at from melt.event where family = ${id} order by at desc limit 150`,
        crashes: await sql`select c.id::int, c.issue::int, i.message, i.status, c.at, c.ver, c.stack, c.trail, c.device, c.n from melt.crash c join melt.issue i on i.id = c.issue where c.family = ${id} order by c.at desc limit 40`, fixes: await sql`select id::int, child, op, args, reason, state, why, by, made_at, done_at, snap::int from melt.fix where family = ${id} order by id desc limit 60`,
        tickets: await sql`select id::int, about, status, made_at, last_at from melt.ticket where family = ${id} order by last_at desc`, notes: await sql`select id::int, by, text, at from melt.note where family = ${id} order by id desc` };
    }],
    save: [1, async (me, b) => { const f = await family(b.code), [s] = await sql`select child, at, why, state, home from melt.snap where id = ${whole(b.snap)} and family = ${f.id}`; return s || stop(404, 'snap'); }],
    email: [2, async (me, b) => { const f = await family(b.code); await log(me.login, 'email', f.code); return { email: f.email }; }],
    note: [2, async (me, b) => { const f = await family(b.code); await sql`insert into melt.note (family, by, text) values (${f.id}, ${me.login}, ${text(b.text, 2000, true)})`; return {}; }],
    tags: [2, async (me, b) => { const f = await family(b.code), tags = [...new Set((Array.isArray(b.tags) ? b.tags : []).map(t => text(t, 30)).filter(Boolean))].slice(0, 10); await sql`update melt.family set tags = ${tags} where id = ${f.id}`; return {}; }],
    fix: [2, async (me, b) => {
      const f = await family(b.code), o = OPS[b.op], reason = text(b.reason, 300, true); if (f.consent !== 'yes') stop(400, 'consent'); if (!okFix(b.op, b.args)) stop(400, 'fix'); if (b.op === 'coins' && me.role !== 'owner' && Math.abs(b.args.n) > 500) stop(403, 'role');
      let child = null; if (o.who === 'child') { child = whole(b.child); const [c] = await sql`select id from melt.child where family = ${f.id} and id = ${child}`; if (!c) stop(404, 'child'); } let old = null; if (o.snap) { const [s] = await sql`select state from melt.snap where id = ${b.args.snap} and family = ${f.id} and child = ${child}`; if (!s) stop(404, 'snap'); old = s.state; } if (b.op === 'restore') { await sql`update melt.child set gone_at = null, rev = rev + 1, dev = null where family = ${f.id} and id = ${child} and gone_at is not null`; }
      let dev = null; if (o.here && b.device) { dev = whole(b.device); const [x] = await sql`select id from melt.device where id = ${dev} and family = ${f.id}`; if (!x) stop(404, 'device'); }
      const id = await command(sql, me, f, child, b.op, b.args, reason, '', dev); await log(me.login, 'fix', f.code, { op: b.op, args: b.args, child, reason, fix: id });
      if (f.made_up && child) await sql.begin(async tx => { const [c] = await tx`select * from melt.child where family = ${f.id} and id = ${child} for update`, s = mendHere(b.op, c.state, b.args, old); if (!s) return; await fixDone(tx, f, { id, ok: 1, before: c.state, home: c.home }); await tx`update melt.child set state = ${tx.json(s)}, rev = rev + 1, at = now() where family = ${f.id} and id = ${child}`; });
      return { id, done: (await sql`select state from melt.fix where id = ${id}`)[0].state === 'done' };
    }],
    unfix: [2, async (me, b) => { const [x] = await sql`update melt.fix x set state = 'off', done_at = now() from melt.family f where x.id = ${whole(b.id)} and x.state = 'wait' and f.id = x.family returning f.code, x.op`; if (!x) stop(409, 'late'); await log(me.login, 'unfix', x.code, { fix: b.id, op: x.op }); return {}; }],
    erase: [3, async (me, b) => { const f = await family(b.code); if (text(b.sure, 20).toUpperCase() !== f.code) stop(400, 'sure'); await erase(f, me.login); return {}; }],
    export: [3, async (me, b) => { const f = await family(b.code); await log(me.login, 'export', f.code); return everything(f); }],

    issues: [1, async (me, b) => ({ list: await sql`select i.id::int, i.message, i.place, i.status, i.fixed_in, i.n, i.first_at, i.last_at, count(distinct c.family)::int families, coalesce(array_agg(distinct c.ver) filter (where c.ver <> ''), '{}') vers, coalesce(array_agg(distinct c.place), '{}') places from melt.issue i left join melt.crash c on c.issue = i.id where (i.mark like 'made-up %') = ${!!b.pretend} and ${b.status === 'all' ? sql`true` : b.status === 'closed' ? sql`i.status in ('fixed', 'ignore')` : sql`i.status in ('new', 'work')`} group by i.id order by families desc, i.last_at desc limit 100` })],
    issue: [1, async (me, b) => { const id = whole(b.id), [i] = await sql`select *, id::int from melt.issue where id = ${id}`; if (!i) stop(404, 'issue'); return { issue: i, crashes: await sql`select f.code, c.at, c.ver, c.place, c.stack, c.trail, c.device, c.n from melt.crash c join melt.family f on f.id = c.family where c.issue = ${id} order by c.at desc limit 30`, days: await sql`select to_char(at, 'YYYY-MM-DD') d, sum(n)::int n from melt.crash where issue = ${id} and at > now() - interval '30 days' group by 1 order by 1`, families: (await sql`select count(distinct family)::int n from melt.crash where issue = ${id}`)[0].n }; }],
    issueSet: [2, async (me, b) => { const status = oneOf(b.status, ['new', 'work', 'fixed', 'ignore']) || stop(400, 'status'); await sql`update melt.issue set status = ${status}, fixed_in = ${status === 'fixed' ? text(b.fixed_in, 20, true) : ''}, note = ${text(b.note, 1000)} where id = ${whole(b.id)}`; await log(me.login, 'issue', '', { id: b.id, status }); return {}; }],

    tickets: [1, async (me, b) => ({ list: await sql`select t.id::int, t.about, t.status, t.made_at, t.last_at, t.rated, f.code, f.lang, f.flags, f.ver, f.place, (select left(text, 160) from melt.letter l where l.ticket = t.id order by l.id desc limit 1) last from melt.ticket t join melt.family f on f.id = t.family and f.made_up = ${!!b.pretend} where ${b.status === 'all' ? sql`true` : sql`t.status = ${oneOf(b.status, ['open', 'answered', 'closed'], 'open')}`} order by ${b.status && b.status !== 'open' ? sql`t.last_at desc` : sql`t.last_at`} limit 100` })],
    ticket: [1, async (me, b) => { const [t] = await sql`select t.*, t.id::int, f.code, f.lang from melt.ticket t join melt.family f on f.id = t.family where t.id = ${whole(b.id)}`; if (!t) stop(404, 'ticket'); return { ticket: { ...t, family: undefined }, letters: await sql`select from_us, by, text, at, read_at from melt.letter where ticket = ${t.id} order by id` }; }],
    answer: [2, async (me, b) => {
      const [t] = await sql`select t.*, f.id fid, f.code, f.lang, f.email, f.made_up from melt.ticket t join melt.family f on f.id = t.family where t.id = ${whole(b.id)}`; if (!t) stop(404, 'ticket');
      await sql`insert into melt.letter (ticket, from_us, by, text) values (${t.id}, true, ${me.login}, ${text(b.text, 4000, true)})`; await sql`update melt.ticket set status = ${b.close ? 'closed' : 'answered'}, last_at = now(), answered_at = coalesce(answered_at, now()) where id = ${t.id}`; await post({ id: t.fid, lang: t.lang, email: t.email, made_up: t.made_up }, 'answer', { code: t.code, text: text(b.text, 4000) }); await log(me.login, 'answer', t.code, { ticket: Number(t.id) }); return {};
    }],
    ticketSet: [2, async (me, b) => { await sql`update melt.ticket set status = ${oneOf(b.status, ['open', 'answered', 'closed']) || stop(400, 'status')} where id = ${whole(b.id)}`; return {}; }],
    letter: [2, async (me, b) => { const f = await family(b.code); if (f.consent !== 'yes') stop(400, 'consent'); const t = text(b.text, 4000, true), id = await ours(sql, me, f, t); await log(me.login, 'letter', f.code, { ticket: id }); return { id }; }],

    many: [3, async (me, b) => {
      const s = b.to || {}, [{ n }] = await sql`select count(*)::int n ${chosen(s)}`, some = await sql`select f.code, f.ver, f.place, f.seen_at ${chosen(s)} order by f.seen_at desc limit 10`; if (!b.go) return { n, some };
      if (b.n !== n) stop(409, 'changed'); const reason = text(b.reason, 300, true), isLetter = b.op === 'letter'; if (!isLetter && (!BULK.includes(b.op) || !okFix(b.op, b.args))) stop(400, 'fix'); const batch = b64(random(6)), words = {}; if (isLetter) { for (const l of LANGS) if (b.text?.[l]) words[l] = text(b.text[l], 4000); if (!words.en) stop(400, 'english'); }
      await sql.begin(async tx => { for (const f of await tx`select f.* ${chosen(s)}`) if (isLetter) await ours(tx, me, f, words[f.lang] || words.en, false); else if (OPS[b.op].here) for (const x of await tx`select id from melt.device where family = ${f.id}`) await command(tx, me, f, null, b.op, b.args, reason, batch, x.id); else if (OPS[b.op].who === 'family') await command(tx, me, f, null, b.op, b.args, reason, batch); else for (const c of await tx`select id from melt.child where family = ${f.id} and gone_at is null`) await command(tx, me, f, c.id, b.op, b.args, reason, batch); });
      await log(me.login, 'many', '', { op: b.op, args: b.args, to: s, n, reason, batch }); return { n, done: true };
    }],
    pretend: [3, async (me, b) => { const had = await unpretend(sql), n = b.on ? await pretend(sql, now()) : 0; await log(me.login, 'pretend', '', { on: !!b.on }); return { had, n }; }],
    config: [1, async () => config()],
    configSet: [3, async (me, b) => {
      const v = b.v; if (b.k === 'collect' ? typeof v !== 'boolean' : b.k === 'every' ? !(Number.isInteger(v) && v >= 60 && v <= 3600) : b.k !== 'notice' || v !== null && (typeof v !== 'object' || !text(v.en, 500))) stop(400, 'value');
      const clean = b.k === 'notice' && v ? Object.fromEntries(LANGS.filter(l => text(v[l], 500)).map(l => [l, text(v[l], 500)])) : v; await sql`insert into melt.config (k, v) values (${b.k}, ${sql.json(clean)}) on conflict (k) do update set v = excluded.v`; await log(me.login, 'config', '', { k: b.k, v: clean }); return config();
    }],
    audit: [3, async (me, b) => ({ list: await sql`select id::int, at, by, act, family, data from melt.audit where true ${b.family ? sql`and family = ${text(b.family, 20)}` : sql``} ${b.before ? sql`and id < ${whole(b.before)}` : sql``} order by id desc limit 100` })],
    staff: [3, async () => ({ list: await sql`select id::int, login, role, off, made_at, last_at from melt.staff order by id` })],
    staffAdd: [3, async (me, b) => { const login = loginOk(b.login), role = oneOf(b.role, ['owner', 'support', 'viewer']) || stop(400, 'role'), pass = newKey().slice(0, 20), otp = newOtp(), [r] = await sql`insert into melt.staff (login, pass, otp, role) values (${login}, ${await hashPass(pass)}, ${otp}, ${role}) on conflict (login) do nothing returning id`; if (!r) stop(409, 'taken'); await log(me.login, 'staffAdd', '', { login, role }); return { login, pass, otp }; }],
    staffSet: [3, async (me, b) => { const id = whole(b.id); if (id === Number(me.id)) stop(400, 'self'); const [s] = await sql`update melt.staff set off = ${!!b.off}, role = ${oneOf(b.role, ['owner', 'support', 'viewer']) || stop(400, 'role')} where id = ${id} returning login`; if (b.off) await sql`delete from melt.session where staff = ${id}`; await log(me.login, 'staffSet', '', { login: s?.login, role: b.role, off: !!b.off }); return {}; }]
  };
  Object.assign(game, store.game); Object.assign(admin, store.admin);
  async function ours(tx, me, f, t, mailed = true) { const [k] = await tx`insert into melt.ticket (family, about, status, answered_at) values (${f.id}, 'other', 'answered', now()) returning id`; await tx`insert into melt.letter (ticket, from_us, by, text) values (${k.id}, true, ${me.login}, ${t})`; if (mailed) await post(f, 'answer', { code: f.code, text: t }); return Number(k.id); }

  const door = {
    // The first owner, once, with the key from the settings of the server.
    async setup(b, q) {
      await brake('setup ' + await who(q), 5, 3600); if (!env.SETUP_KEY || env.SETUP_KEY.length < 16 || await sha(text(b.setup, 200)) !== await sha(env.SETUP_KEY)) stop(403, 'wrong'); const login = loginOk(b.login), pass = await hashPass(passOk(b.pass)), otp = newOtp();
      const r = await sql`insert into melt.staff (login, pass, otp, role) select ${login}, ${pass}, ${otp}, 'owner' where not exists (select 1 from melt.staff) returning id`; if (!r.length) stop(409, 'taken'); await log(login, 'setup'); return { login, otp };
    },
    async login(b, q) {
      await brake('login ' + await who(q), 15, 900); const login = text(b.login, 30).toLowerCase(); await brake('login ' + login, 10, 900); const [s] = await sql`select * from melt.staff where login = ${login} and not off`;
      // The same work is done for a name that does not exist, so that the time tells nothing.
      const ok = await checkPass(text(b.pass, 200), s?.pass || `600000.${b64(new Uint8Array(16))}.x`), step = s ? await otpStep(s.otp, text(b.otp, 6), Number(s.otp_step), now()) : 0; if (!ok || !step) { if (s) await log(login, 'loginFailed'); stop(403, 'wrong'); }
      const [fresh] = await sql`update melt.staff set otp_step = ${step}, last_at = now() where id = ${s.id} and otp_step < ${step} returning id`; if (!fresh) stop(403, 'wrong'); const t = newKey(); await sql`insert into melt.session (hash, staff) values (${await sha(t)}, ${s.id})`; await sql`delete from melt.session where made_at < now() - interval '12 hours'`; await log(login, 'login'); return { token: t, login, role: s.role };
    }
  };

  // ---------- letters and signals, and what is thrown away ----------
  async function send(m) {
    if (m.way === 'telegram') { if (!env.TELEGRAM_TOKEN || !env.TELEGRAM_CHAT) return false; const r = await fetch(`https://api.telegram.org/bot${env.TELEGRAM_TOKEN}/sendMessage`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ chat_id: env.TELEGRAM_CHAT, text: m.body, disable_web_page_preview: true }) }); if (!r.ok) throw Error('telegram ' + r.status); return true; }
    if (!env.RESEND_KEY || !env.MAIL_FROM) return false; const r = await fetch('https://api.resend.com/emails', { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${env.RESEND_KEY}` }, body: JSON.stringify({ from: env.MAIL_FROM, to: [m.to_], subject: m.title, text: m.body }) }); if (!r.ok) throw Error('mail ' + r.status); return true;
  }
  async function chores() {
    const list = await sql`update melt.outbox set tries = tries + 1, due = now() + (tries + 1) * (tries + 1) * interval '1 minute' where id in (select id from melt.outbox where sent_at is null and due <= now() and tries < 8 order by due limit 10 for update skip locked) returning *`;
    for (const m of list) try { if (await send(m)) await sql`update melt.outbox set sent_at = now(), body = '', to_ = '' where id = ${m.id}`; else await sql`update melt.outbox set tries = tries - 1, error = 'not connected' where id = ${m.id}`; } catch (e) { await sql`update melt.outbox set error = ${String(e.message).slice(0, 200)} where id = ${m.id}`; }
    await store.tick().catch(e => console.error('shop', e.message));
    // Once a day: what has been kept long enough goes.
    const [mine] = await sql`insert into melt.brake as b (k, n, till) values ('daily', 1, now() + interval '1 day') on conflict (k) do update set till = excluded.till where b.till < now() returning k`; if (mine) await sweep();
  }
  async function sweep() {
    const d = n => sql`now() - ${n} * interval '1 day'`;
    await sql`delete from melt.family where consent = 'asked' and asked_at < ${d(KEEP.asked)}`; await sql`delete from melt.family where seen_at < ${d(KEEP.quiet)}`; await sql`delete from melt.child where gone_at < ${d(KEEP.gone)}`; await sql`delete from melt.crash where at < ${d(KEEP.crash)}`; await sql`delete from melt.event where at < ${d(KEEP.event)}`; await sql`delete from melt.day where d < ${d(KEEP.event)}`; await sql`delete from melt.task where d < ${d(KEEP.event)}`;
    await sql`delete from melt.ticket where status = 'closed' and last_at < ${d(KEEP.event)}`; await sql`delete from melt.audit where at < ${d(KEEP.audit)}`; await sql`delete from melt.token where till < now()`; await sql`delete from melt.brake where till < now() and k <> 'daily'`; await sql`delete from melt.outbox where coalesce(sent_at, due) < ${d(7)}`; await sql`delete from melt.fix where state = 'wait' and made_at < ${d(90)}`; await store.sweep();
  }

  // What waits goes out after every answer, on Supabase without holding the answer up. The health address does it too, for a clock that calls it.
  const tidy = async () => { await sql`select 1`; const done = chores().catch(e => console.error('chores', e.message)); if (env.later) env.later(done); else await done; };
  async function handle(q) {
    const url = new URL(q.url), path = url.pathname.replace(/^(\/functions\/v1)?\/melt(?=\/|$)/, '').replace(/^\/|\/$/g, ''), origin = q.headers.get('origin') || '', head = { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', vary: 'origin' };
    if (origins.includes(origin)) Object.assign(head, { 'access-control-allow-origin': origin, 'access-control-allow-headers': 'authorization, content-type', 'access-control-allow-methods': 'POST', 'access-control-max-age': '86400' });
    const reply = (status, o) => new Response(status === 204 ? null : JSON.stringify(o), { status, headers: head });
    try {
      if (q.method === 'OPTIONS') return reply(204); if (path === 'health') { await tidy(); return reply(200, { ok: true }); } if (q.method !== 'POST') stop(405, 'method'); if (origin && !origins.includes(origin)) stop(403, 'origin');
      if (+q.headers.get('content-length') > 15e5) stop(413, 'big'); const raw = await q.text(); if (raw.length > 15e5) stop(413, 'big'); let b; try { b = JSON.parse(raw || '{}'); } catch { stop(400, 'json'); } if (!b || typeof b !== 'object' || Array.isArray(b)) stop(400, 'json');
      let out; const [part, name] = path.split('/');
      if (part === 'admin' && Object.hasOwn(door, name || '')) out = await door[name](b, q);
      else if (part === 'admin' && Object.hasOwn(admin, name || '')) { const me = await staff(q), [need, f] = admin[name]; if (ROLE[me.role] < need) stop(403, 'role'); out = await f(me, b); }
      else if (!name && Object.hasOwn(game, part)) out = await game[part](b, q); else stop(404, 'nothing');
      await tidy(); return reply(200, out);
    } catch (e) { if (e instanceof Stop) return reply(e.status, { error: e.message }); console.error(path, e.message); return reply(500, { error: 'server' }); }
  }
  return { handle, chores, sweep };
}

// 2.10 is newer than 2.9.
export function newer(a, b) { const x = String(a).split('.').map(Number), y = String(b).split('.').map(Number); for (let i = 0; i < 4; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); return false; }
