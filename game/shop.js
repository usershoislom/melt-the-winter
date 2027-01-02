// The shop of islands: what is open, what can be bought, gifts, and the balance that is set on the admin page.
// The game asks the support server for it without saying who it is, at most once an hour. Without the internet the last answer counts, before the first one FIRST does.
// Real prices and payments belong to Google Play (android/…/Shop.java); only what was paid there or given by a gift opens an island.
const SHOPS = 'https://tlxootbyewbpyrwrjohd.supabase.co/functions/v1/melt';   // empty: the game never asks
const SHOP = (() => {
  // The same as FIRST in server/…/melt/shop.js.
  const FIRST = { id: 0, free: [0], home: true, modes: { android: 'sell', web: 'test' }, lots: [{ isles: [1], usd: 399 }, { isles: [2], usd: 399 }, { isles: [3, 4, 5], usd: 599 }, { isles: [6, 7, 8], usd: 599 }, { isles: [9, 10, 11], usd: 599 }], gift: null, news: null, need: '', tune: { coins: 100, cost: 100, parts: 100, speed: 100, prize: 20 } };
  const BOX = 'melt-shop', place = STORE ? 'android' : 'web', all = () => ISLES.map((_, i) => i), sku = isles => 'isles_' + isles.map(i => i + 1).join('_'), islesOf = id => /^isles(_\d+)+$/.test(id) ? id.split('_').slice(1).map(n => n - 1).filter(i => ISLES[i]) : [];
  let box = null, v = FIRST, play = null, asking = null;
  // Whatever comes from outside is looked through: only known things, only in their limits.
  const number = (x, a, b, or) => Number.isFinite(x) ? Math.min(b, Math.max(a, x)) : or, isles = l => Array.isArray(l) ? [...new Set(l)].filter(i => Number.isInteger(i) && ISLES[i]).sort((a, b) => a - b) : [], what = g => g?.all ? { all: true } : Number.isInteger(g?.next) ? { next: number(g.next, 1, 11, 1) } : { isles: isles(g?.isles) };
  function clean(r) {
    if (!r || typeof r !== 'object' || !isles(r.free).includes(0) || !Array.isArray(r.lots)) return null; const MODES = ['sell', 'free', 'test', 'app', 'soon'], t = r.tune || {}, words = r.news && typeof r.news === 'object' ? Object.fromEntries(Object.entries(r.news).filter(([, x]) => typeof x === 'string')) : null;
    return { id: number(r.id, 0, 1e9, 0), free: isles(r.free), home: r.home !== false, modes: Object.fromEntries(['android', 'web'].map(p => [p, MODES.includes(r.modes?.[p]) ? r.modes[p] : FIRST.modes[p]])), lots: r.lots.map(l => ({ isles: isles(l?.isles), usd: number(l?.usd, 50, 20000, 0), ...(Number.isFinite(l?.was) ? { was: l.was } : {}), ...(Number.isFinite(Date.parse(l?.till)) ? { till: l.till } : {}) })).filter(l => l.isles.length && l.usd),
      gift: r.gift && /^[a-z0-9]{1,20}$/.test(r.gift.id) ? { id: r.gift.id, ...what(r.gift) } : null, news: words, need: /^\d+(\.\d+){1,2}$/.test(r.need) ? r.need : '', tune: { coins: number(t.coins, 50, 300, 100), cost: number(t.cost, 50, 200, 100), parts: number(t.parts, 50, 200, 100), speed: number(t.speed, 70, 150, 100), prize: Math.round(number(t.prize, 5, 100, 20)) } };
  }
  const has = i => v.free.includes(i) || !!F?.owned?.includes(i) || !!F?.play?.includes(i), mode = () => v.modes[place];
  const give = w => { const shut = all().filter(i => !has(i)), list = w.all ? shut : w.next ? shut.slice(0, w.next) : shut.filter(i => w.isles.includes(i)); F.owned = [...new Set([...F.owned, ...list])].sort((a, b) => a - b); saveF(); return list; };
  const post = async (path, b) => { const stop = new AbortController(), t = setTimeout(() => stop.abort(), 9000); try { const r = await fetch(`${SHOPS}/${path}`, { method: 'POST', body: JSON.stringify(b), credentials: 'omit', signal: stop.signal }), o = await r.json().catch(() => ({})); if (!r.ok) throw Error(o.error || 'server'); return o; } catch (e) { throw /^(code|used|over|slow)$/.test(e.message) ? e : Error('net'); } finally { clearTimeout(t); } };
  const may = () => !!SHOPS && !LINK.hold && !LINK.copy && /^https?:$/.test(location.protocol);
  // A gift for everybody is taken once, and stays.
  function party() { const g = v.gift; if (!g || (F.gifts ||= []).includes(g.id)) return; F.gifts.push(g.id); const list = give(g); if (list.length) setTimeout(() => OFFERS.gifted(list), 1500); }
  // Google answers through the app. What was bought is kept for the days without the internet; a purchase that was given back closes its islands
  // only after it was missing on three days, because another account on the phone may look the same.
  const native = window.MeltNative, sells = () => place === 'android' && typeof native?.shop === 'function';
  function heard(o) {
    if (o.kind === 'shop') {
      play = { ok: !!o.ok, prices: o.prices || {}, waits: o.pending || [] }; if (!o.known) return OFFERS.heard();
      const now = [...new Set((o.owned || []).flatMap(islesOf))], lost = (F.play || []).filter(i => !now.includes(i)), day = dayKey(); if (!lost.length) F.miss = null; else if (F.miss?.d !== day) F.miss = { d: day, n: (F.miss?.n || 0) + 1 }; const fresh = now.filter(i => !has(i)); F.play = lost.length && F.miss.n >= 3 ? now : [...new Set([...(F.play || []), ...now])]; saveF(); OFFERS.heard(fresh);
    } else if (o.kind === 'buy') OFFERS.bought(o.state);
  }
  return {
    get v() { return v; }, get mode() { return mode(); }, get home() { return v.home; }, get play() { return play; }, get prize() { return v.tune.prize; }, sells, has,
    // At the start, when the family is known. Islands the children had already reached when selling began stay open.
    open() { box = store.get(BOX); v = clean(box?.v) || FIRST; if (!F.owned) F.owned = []; if (!F.shop) { F.shop = 1; const far = Math.max(0, ...F.kids.map(k => upgrade(store.get(k.key), k.age).open || 0)); F.owned = all().filter(i => i <= far || F.owned.includes(i)); } if (mode() !== 'test') F.tests = 0; if (window.MeltShell) window.MeltShell.heard = heard; },
    owned: i => mode() === 'free' || has(i),
    // While everything is free, an island that was reached stays with the family for later too.
    keep(i) { if (!has(i)) { F.owned = [...F.owned, i]; saveF(); } },
    ask(age = 36e5) { if (sells() && (age < 36e5 || !play?.ok)) native.shop(JSON.stringify(v.lots.map(l => sku(l.isles)))); if (!may() || asking || box && Date.now() - box.at < age && box.at <= Date.now()) return asking || Promise.resolve(); return asking = post('shop', {}).then(r => { const c = clean(r); if (!c) return; const old = JSON.stringify(v); box = { at: Date.now(), v: c }; v = c; store.set(BOX, box); if (old !== JSON.stringify(c)) { if (sells()) native.shop(JSON.stringify(v.lots.map(l => sku(l.isles)))); shown = {}; hud(); } party(); }).catch(() => {}).finally(() => { asking = null; }); },
    start() { party(); this.ask(); },
    // What can be bought when island i is the next closed one: never anything that leaves it out, and no set with an island the family has, if there is another way.
    lots(i) { const list = v.lots.filter(l => l.isles.includes(i)), pure = list.filter(l => !l.isles.some(has)); return (pure.length ? pure : list).filter(l => !sells() || play?.prices?.[sku(l.isles)]).sort((a, b) => a.isles.length - b.isles.length); },
    price: l => sells() ? play?.prices?.[sku(l.isles)] || '' : new Intl.NumberFormat({ pt: 'pt-BR' }[S.lang] || S.lang, { style: 'currency', currency: 'USD' }).format(l.usd / 100),
    waits: i => !!play?.waits.some(id => islesOf(id).includes(i)), buy: l => native.buy(sku(l.isles)), give,
    // A gift code. The word belongs to this code on this device: if the answer gets lost, the next try brings the same gift and not a second one.
    async code(text) {
      const c = text.toUpperCase().replace(/[^A-Z0-9]/g, ''); if (c.length !== 8) throw Error('code'); if (!may()) throw Error('net'); const marks = F.codes ||= {}; marks[c] ||= [...crypto.getRandomValues(new Uint8Array(18))].map(b => b.toString(36).padStart(2, '0')).join(''); saveF();
      const g = await post('gift', { code: c, mark: marks[c] }).catch(e => { if (e.message === 'code') { delete marks[c]; saveF(); } throw e; }); if ((F.gifts ||= []).includes(g.id)) throw Error('had'); F.gifts.push(g.id); return give(what(g));
    },
    old: () => { const a = (window.MELT?.ver || '').split('.').map(Number), b = v.need.split('.').map(Number); if (!v.need || !a[0]) return false; for (let i = 0; i < 3; i++) if ((a[i] || 0) !== (b[i] || 0)) return (a[i] || 0) < (b[i] || 0); return false; }
  };
})();
const owned = i => SHOP.owned(i);
// The next island, when this one is clear and the next still has to be bought; otherwise -1.
const nextShut = () => S.isle < last() && !owned(S.isle + 1) ? S.isle + 1 : -1;
// Prices in coins: the numbers of the game with the balance from the admin page. 100 leaves them as they are.
const scaled = (n, k) => n === undefined || k === 100 ? n : Math.max(1, Math.round(n * k / 500) * 5 || Math.round(n * k / 100)), deal = n => scaled(n, SHOP.v.tune.cost), partCost = i => scaled(PARTS[i]?.[1], SHOP.v.tune.parts);
