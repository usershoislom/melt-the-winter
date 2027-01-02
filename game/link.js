// The thread between the game and support. It runs before everything else, so that it also sees a game that does not start.
// While SERVER is empty nothing of this exists: nothing is asked, shown or sent. With an address, nothing is sent either until a parent
// has said yes in the game and once more by e-mail. The address is the parent's account: the same children on every device that is signed in. Names, photos, codes, the PIN and the parents' own words never leave the device: see strip().
const LINK = (() => {
  const SERVER = '', TERMS = '2027-01', BOX = 'melt-link', FAM = 'melt-family', VER = window.MELT?.ver || 'dev';
  // ---- a copy of a game for support to look at: it runs in a frame of its own and keeps nothing ----
  const copy = window !== window.parent && window.name.startsWith('melt-copy:');
  if (copy) {
    const m = new Map(), box = { getItem: k => m.has(String(k)) ? m.get(String(k)) : null, setItem: (k, v) => { m.set(String(k), String(v)); }, removeItem: k => { m.delete(String(k)); }, key: i => [...m.keys()][i] ?? null, clear: () => m.clear(), get length() { return m.size; } };
    for (const k of ['localStorage', 'sessionStorage']) Object.defineProperty(window, k, { configurable: true, value: k === 'localStorage' ? box : { ...box, getItem: () => null, setItem() {}, removeItem() {} } });
    try { const c = JSON.parse(window.name.slice(10)); for (const k in c) if (k.startsWith('melt-')) box.setItem(k, JSON.stringify(c[k])); } catch { /* an empty game */ }
  }
  const get = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set = (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };
  const on = !!SERVER && !copy, home = !!(window.MELT?.home || window.MELT_HOME), place = window.MeltShell?.place || 'web', now = () => Date.now();
  let L = get(BOX) || {}; const keep = () => set(BOX, L), agreed = () => on && L.consent === 'yes' && !!L.key, family = () => get(FAM);

  // ---- what may leave the device ----
  const PRIVATE = ['reward', 'own', 'owed', 'lang'], strip = s => { if (!s) return null; const o = { ...s }; for (const k of PRIVATE) delete o[k]; return o; };
  const hush = t => { let s = String(t); const F = family(); for (const k of F?.kids || []) for (const w of [k.name, get(k.key)?.reward]) if (w && w.length > 1) s = s.split(w).join('•'); return s; };

  // ---- errors: kept in memory, and on the device only when the parent wants help ----
  let errs = L.errs || []; const trail = [], mark = (w, more = '') => { trail.push(`${Math.round(performance.now() / 1000)}s ${w}${more ? ' ' + more : ''}`.slice(0, 80)); if (trail.length > 25) trail.shift(); };
  function caught(message, stack) {
    message = hush(message).slice(0, 300); const e = errs.find(e => e.message === message); if (e) { e.n++; e.at = now(); } else { errs.push({ message, stack: hush(stack || '').slice(0, 3000), at: now(), ver: VER, n: 1, trail: trail.map(hush) }); if (errs.length > 15) errs.shift(); }
    if (L.key) { L.errs = errs; keep(); } if (!started) bad = true; soon(8);
  }
  let started = false, bad = false, timer = 0;
  addEventListener('error', e => { if (e.message) caught(e.message, e.error?.stack || `at page (${e.filename}:${e.lineno}:${e.colno})`); });
  addEventListener('unhandledrejection', e => caught(e.reason?.message || e.reason || 'rejected', e.reason?.stack));
  addEventListener('webglcontextlost', () => caught('The picture was lost (webglcontextlost)', 'at picture (graphics)'), true);
  addEventListener('click', e => { const b = e.target.closest?.('button,[data-act]'); if (b) mark('tap', b.dataset?.act || b.id || ''); }, true);

  // ---- a game that does not start, or that disappears ----
  // run: the page is open and seen. If it is still there at the next start, the game was torn away: a crash, or the phone ran out of memory.
  const RUN = 'melt-run', GOOD = 'melt-good', run = get(RUN) || {}, fell = !copy && !!run.at && now() - run.at < 3 * 864e5, fails = run.fails || 0;
  const kidKey = F => (F?.kids?.find(k => k.id === F.cur) || F?.kids?.[0])?.key;
  // Twice in a row an error before the first picture: the last save that did start is put back, and the other one is kept beside it. If that does not help either, back again.
  function heal() {
    const k = kidKey(family()), good = get(GOOD); if (!k || !good || good.k !== k) return;
    if (fails === 2) { const was = get(k); if (JSON.stringify(was) === JSON.stringify(good.s)) return; set('melt-bad', { k, s: was }); set(k, good.s); mark('healed'); caught('A save did not open, the one before was put back', 'at heal (link)'); bad = false; }
    else if (fails === 4) { const was = get('melt-bad'); if (was?.k === k) { set(k, was.s); set('melt-bad', null); } }
  }
  const alive = () => { if (!copy) set(RUN, { at: now(), fails: started ? 0 : fails }); }, asleep = () => { if (!copy) set(RUN, { at: 0, fails: started ? 0 : bad ? fails + 1 : fails }); };
  if (!copy && !home) { heal(); alive(); addEventListener('pagehide', asleep); document.addEventListener('visibilitychange', () => document.hidden ? asleep() : alive()); }
  function running() { if (started) return; started = true; mark('started'); if (copy) return; alive(); const k = kidKey(family()), s = k && get(k); if (s) set(GOOD, { k, s }); soon(4); }

  // ---- the post ----
  const device = () => { const u = navigator.userAgent, os = u.match(/Android [\d.]+|(?:iPhone|CPU) OS [\d_]+|Windows NT [\d.]+|Mac OS X [\d_.]+|CrOS|Linux/)?.[0] || '', v = get('melt-view'); return { os: os.replace(/_/g, '.'), browser: u.match(/(?:Edg|SamsungBrowser|Firefox|OPR|Chrome|Version)\/\d+/)?.[0] || '', w: innerWidth, h: innerHeight, dpr: devicePixelRatio, mem: navigator.deviceMemory, cores: navigator.hardwareConcurrency, ...(v ? { sharp: v.at } : {}) }; };
  // No own headers, so that the request needs no question beforehand and also gets through while the page is closing.
  async function ask(path, body, last) {
    const text = JSON.stringify(body), r = await fetch(`${SERVER}/${path}`, { method: 'POST', body: text, credentials: 'omit', referrerPolicy: 'no-referrer', ...(last && text.length < 60000 ? { keepalive: true } : {}), ...(window.AbortSignal?.timeout && !last ? { signal: AbortSignal.timeout(15000) } : {}) });
    const o = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(Error(o.error || 'server'), { status: r.status }); return o;
  }
  const sum = s => { let h = 5381; for (let i = 0; i < s.length; i++) h = h * 33 ^ s.charCodeAt(i); return (h >>> 0) + '.' + s.length; };
  // early: the game has not read its saves yet, so they can be changed freely. Afterwards live() gives the family the game holds in its hands.
  let first = !home, busy = null, next = null, todo = [], told = () => {}, early = !home, hold = false, live = null, news = false, come = null, choosing = false;
  const keyOf = id => id > 1 ? `melt-1-${id}` : 'melt-1', shape = k => sum(JSON.stringify([strip(get(k.key)), get(k.key + '-home'), k.age])), played = k => { const s = get(k.key); return !!(s?.jobs || s?.open || s?.won || s?.coins > 20); };
  // A number for one more child. With an account it is drawn by chance, because another device may be adding a child at the same moment.
  const number = used => { if (L.consent !== 'yes') return Math.max(0, ...used) + 1; let n; do n = 10 + Math.floor(Math.random() * 990); while (used.includes(n)); return n; };
  // Puts a save from the account on this device. What the parent typed here stays, because it was never sent.
  function lay(k, x) { const was = get(k.key) || {}, mine = {}; for (const p of PRIVATE) if (was[p] !== undefined) mine[p] = was[p]; k.age = x.age; set(k.key, { ...x.state, ...mine }); if (x.home) set(k.key + '-home', x.home); (L.rev ||= {})[x.id] = x.rev; (L.sent ||= {})[x.id] = shape(k); }
  function take(kids, gone) {
    if (hold) news = false; const now_ = !early && !hold && live?.(), F = now_ ? now_.F : early || hold ? family() : null; if (!F?.kids) return; const busyWith = now_ ? now_.id : 0; let did = false;
    for (const x of kids) { if (!x.state?.v) continue; if (x.id === busyWith) { news = true; continue; } let k = F.kids.find(k => k.id === x.id); if (!k) F.kids.push(k = { id: x.id, name: '', photo: '', age: x.age, key: keyOf(x.id) }); lay(k, x); did = true; }
    for (const id of gone) { const k = F.kids.find(k => k.id === id); if (id === busyWith) { news = F.kids.length > 1; continue; } if (k && F.kids.length < 2) continue; if (k) { F.kids.splice(F.kids.indexOf(k), 1); set(k.key, null); set(k.key + '-home', null); if (F.cur === id) F.cur = F.kids[0].id; } delete L.rev[id]; delete L.sent[id]; did = true; }
    if (did) { set(FAM, F); keep(); mark('from another device'); }
  }
  function soon(secs = 300) { if (!on || !L.key) return; clearTimeout(timer); timer = setTimeout(() => { if (!document.hidden) sync(); }, secs * 1000); }
  function sync(last) { if (!on || !L.key || L.consent === 'no' || choosing || come) return Promise.resolve(); return busy ? next ||= busy.then(() => { next = null; return sync(last); }) : busy = carry(last).finally(() => { busy = null; }); }
  async function carry(last) {
    const F = family(), b = { key: L.key, ver: VER, place }, sent = {}; let sentErrs = 0, done = [], gone = [];
    if (agreed() && F?.kids) {
      L.sent ||= {}; L.rev ||= {}; gone = (L.gone || []).slice(); b.gone = gone; b.revs = L.rev; b.lang = F.lang; b.cur = F.cur; b.owned = F.owned; b.device = device(); b.kids = []; if (first) { b.start = 1; if (fell) b.fell = 1; }
      for (const k of F.kids) { const s = strip(get(k.key)), h = get(k.key + '-home'), m = s && sum(JSON.stringify([s, h, k.age])); if (s?.v && L.sent[k.id] !== m) { sent[k.id] = m; b.kids.push({ id: k.id, age: k.age, state: s, home: h }); } }
      b.errors = errs.slice(); sentErrs = errs.length; done = (L.done || []).slice(); b.done = done;
    }
    try {
      const r = await ask('sync', b, last); if (r.consent === 'yes' && L.consent !== 'yes') { if (choosing) return; const e = await ask('enter', { key: L.key }); if (choosing || L.consent !== 'asked') return; if (e.kids.some(k => k.state?.v)) come = e; else yes(e); told(); return; }
      if (agreed() && b.revs) { first = false; if (r.many) L.many = r.many; Object.assign(L.sent, sent); Object.assign(L.rev, r.revs); L.gone = (L.gone || []).filter(id => !gone.includes(id)); take(r.kids || [], r.gone || []); errs = errs.slice(sentErrs); L.errs = errs; L.done = (L.done || []).slice(done.length); L.letters = r.letters; L.notice = r.notice; const did = new Set(L.did); for (const x of r.fixes || []) if (did.has(x.id)) { if (!(L.done || []).some(d => d.id === x.id)) (L.done ||= []).push({ id: x.id, ok: 1 }); } else if (!todo.some(t => t.id === x.id)) todo.push(x); }
      keep(); told(); soon(r.next || 300);
    } catch (e) { if (e.status === 401) { L = { consent: 'gone' }; errs = []; keep(); told(); } else soon(e.status === 429 ? 900 : 120); }
  }
  // The account is open on this device.
  function yes(r) { L = { key: L.key, code: r.code, consent: 'yes', rev: {}, sent: {}, errs }; keep(); soon(1); }
  // Children of the account come to this device. add: children who played here stay and join the account under new numbers; otherwise only those of the account remain.
  function gather(r, add) {
    const F = family(), theirs = r.kids.filter(k => k.state?.v), mine = (add ? F.kids.filter(played) : []).map(k => ({ k, s: get(k.key), h: get(k.key + '-home') })); for (const k of F.kids) { set(k.key, null); set(k.key + '-home', null); }
    yes(r); clearTimeout(timer); const used = theirs.map(k => k.id); F.kids = theirs.map(x => { const k = { id: x.id, name: '', photo: '', age: x.age, key: keyOf(x.id) }; lay(k, x); return k; });
    for (const { k, s, h } of mine) { k.id = number(used); used.push(k.id); k.key = keyOf(k.id); set(k.key, s); if (h) set(k.key + '-home', h); F.kids.push(k); }
    F.cur = F.kids[0].id; F.owned = [...new Set([...(F.owned || []), ...r.owned])].sort((p, q) => p - q); F.hi = F.set = F.offered = F.spoke = F.meet = 1; L.many = 2; set(FAM, F); keep(); come = null; choosing = false;
  }
  if (on) { document.addEventListener('visibilitychange', () => { if (agreed()) document.hidden ? setTimeout(() => sync(true), 0) : soon(3); }); addEventListener('online', () => soon(3)); if (home) soon(6); }

  // ---- repairs, done on what is kept on the device ----
  const ISLE = ['fill', 'by', 'house', 'mill', 'light', 'found', 'got', 'coin', 'decor', 'heat', 'time', 'work', 'won', 'half', 'snow', 'x', 'z', 'clean', 'redo', 'last'];
  const today = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const SMALL = ['coins', 'minutes', 'care', 'ownTasks', 'open', 'isles'];
  // s is the save of the child the repair is for, F the family.
  const DO = {
    coins: (s, F, a) => { s.coins = Math.max(0, Math.round((+s.coins || 0) + a.n)); },
    minutes: (s, F, a) => { if (s.day?.d !== today()) s.day = { d: today(), s: 0, extra: 0, jobs: 0, coins: 0 }; s.day.extra = (s.day.extra || 0) + a.n + Math.max(0, Math.ceil(s.day.s / 60 - (s.limit || 0) - (s.day.extra || 0))); },
    care: (s, F, a) => { s[a.k] = a.n; }, ownTasks: s => { s.focus = []; s.plan = []; },
    open: (s, F, a) => { s.open = Math.max(s.open || 0, a.i); s.boat = Math.max(s.boat || 0, a.i); DO.isles(s, F, { list: Array.from({ length: a.i + 1 }, (_, i) => i) }); },
    gear: (s, F, a) => { s[a.k] = a.lv; }, again: s => { for (const k of ISLE) delete s[k]; },
    // Chosen islands start anew. What was bought, learned and earned stays, and so does the way to them.
    wipe: (s, F, a) => { s.saves = [...(s.saves || [])]; for (const i of a.list) if (i === (s.isle || 0)) DO.again(s); else if (s.saves[i]) s.saves[i] = null; },
    // Chosen islands as they were in an earlier save (x.state); all the rest stays as it is. The first island had another size before lay 4: upgrade() sees to it when the game opens again.
    bring: (s, F, a, x) => {
      const old = x.state; if (!old?.v) throw Error('no save'); for (const i of a.list) {
        const from = i === (old.isle || 0) ? old : old.saves?.[i]; if (!from) continue; DO.wipe(s, F, { list: [i] }); const o = {}; for (const k of ISLE) if (from[k] !== undefined) o[k] = from[k];
        if (i === (s.isle || 0)) Object.assign(s, o); else { while (s.saves.length < i) s.saves.push(null); s.saves[i] = { ...o, pc: o.won ? 100 : Math.min(99, from.pc ?? Math.round((o.clean || []).length / ISLES[i].spots.length * 100)) }; }
        if ((old.open || 0) >= i) { s.open = Math.max(s.open || 0, i); s.boat = Math.max(s.boat || 0, i); } if (!i && old.lay < s.lay) s.lay = old.lay;
      }
    },
    restore: (s, F, a, x) => { const mine = {}; for (const k of [...PRIVATE, 'limit', 'goal', 'day']) if (s[k] !== undefined) mine[k] = s[k]; for (const k in s) delete s[k]; Object.assign(s, x.state, mine); },
    isles: (s, F, a) => { F.owned = [...new Set([...(F.owned || []), ...a.list])].sort((p, q) => p - q); },
    codes: (s, F) => { for (const k of F.kids) { k.code = ''; k.miss = k.till = 0; } F.pin = ''; F.miss = F.till = 0; F.sum = {}; },
    picture: (s, F) => { set('melt-view', null); F.sounds = {}; F.vol = 2; F.sound = true; },
    refresh: () => { window.caches?.keys().then(l => l.forEach(k => caches.delete(k))).catch(() => {}); }
  };
  // live: the save and the family the game holds in its hands right now; without them the repair goes to the device only.
  function mend(x, live) {
    const F = live?.F || family(); let why = '', before = null, h = null;
    try {
      if (!Object.hasOwn(DO, x.op) || !F?.kids) throw Error('unknown'); let k = x.child ? F.kids.find(k => k.id === x.child) : null; if (x.child && !k) { if (x.op !== 'restore' || F.kids.length > 5) throw Error('no child'); k = { id: x.child, name: '', photo: '', age: x.age || 7, key: x.child > 1 ? `melt-1-${x.child}` : 'melt-1' }; F.kids.push(k); }
      const s = k ? live?.S && live.id === k.id ? live.S : get(k.key) || { v: 2, lay: 4 } : null; before = s && strip(JSON.parse(JSON.stringify(s))); h = k && get(k.key + '-home'); DO[x.op](s, F, x.args || {}, x); if (x.op === 'restore' && x.home) set(k.key + '-home', x.home);
      if (k && !set(k.key, s) || !set(FAM, F)) throw Error('no room');
    } catch (e) { why = e.message; }
    todo = todo.filter(t => t !== x); L.did = [...(L.did || []), x.id].slice(-60); (L.done ||= []).push({ id: x.id, ok: why ? 0 : 1, why, ...(before?.v && !why ? { before, home: h } : {}) }); keep(); mark('repair', x.op); soon(2); return !why;
  }
  // After a bad start the game waits a moment for a repair, before it opens the save again.
  // With several devices it first looks whether another one has played.
  const odd = fails || fell, ready = (on && agreed() && !home && (odd || L.many > 1) ? Promise.race([sync().then(() => { if (odd) for (const x of todo.slice()) mend(x); }), new Promise(r => setTimeout(r, odd ? 4000 : 2500))]) : Promise.resolve()).then(() => { early = false; });

  return {
    on, copy, ver: VER, ready, running, mark, sync, soon, mend, number, get hold() { return hold; }, set hold(v) { hold = v; }, set live(f) { live = f; }, get news() { return news; }, get come() { return come; }, set choosing(v) { choosing = v; }, gather, small: x => SMALL.includes(x.op), get todo() { return todo; }, get state() { return L; }, set told(f) { told = f; },
    async join(email, lang) { const r = await ask('join', { email, lang, place, ver: VER, terms: TERMS }); L = { key: r.key, consent: 'asked' }; come = null; choosing = false; keep(); soon(20); },
    // The digits from the letter. Gives back the children of the account when there are any; what happens to them is then asked or done by gather().
    async enter(digits) { choosing = true; try { const r = await ask('enter', { key: L.key, digits }); if (r.kids.some(k => k.state?.v)) return r; choosing = false; yes(r); return null; } catch (e) { choosing = false; throw e; } },
    played: () => family().kids.filter(played), dropped(id) { if (L.consent !== 'yes') return; (L.gone ||= []).push(id); delete L.rev?.[id]; delete L.sent?.[id]; keep(); soon(3); },
    async leave(device) { const r = await ask('leave', { key: L.key, device }); if (r.gone) this.no(); return r; },
    again: email => ask('again', { key: L.key, ...(email ? { email } : {}) }), no() { L = { consent: 'no' }; errs = []; keep(); }, talk: () => ask('talk', { key: L.key }), write: (about, text, ticket) => ask('write', { key: L.key, about, text, ticket }), rate: (ticket, n) => ask('rate', { key: L.key, ticket, n }), mine: () => ask('mine', { key: L.key }),
    async forget() { try { await ask('forget', { key: L.key }); } catch (e) { if (e.status !== 401) throw e; } this.no(); }, read() { L.letters = 0; keep(); }
  };
})();
