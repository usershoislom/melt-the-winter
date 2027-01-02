// What the server knows about a save of the game (game/world.js, game/game.js): which parts it keeps, what changed, what looks wrong.

// Everything a save may hold here. Not in the list on purpose: reward, own, owed (the words of the parents), and whatever a later version adds
// without somebody thinking about it.
const KEYS = new Set(['v', 'lay', 'fold', 'isle', 'open', 'boat', 'saves', 'sets', 'tool', 'pack', 'mates', 'coins', 'met', 'finds', 'closet', 'wear', 'hero', 'boots', 'magnet', 'jobs', 'puzzles', 'caught', 'tut', 'zoom', 'plan', 'focus', 'goal', 'limit', 'day', 'days', 'n', 'miss', 'log', 'sk',
  'fill', 'by', 'house', 'mill', 'light', 'found', 'got', 'coin', 'decor', 'heat', 'time', 'work', 'won', 'half', 'snow', 'x', 'z', 'clean', 'redo', 'last']);
const HOMEKEYS = new Set(['v', 'skew', 'logs', 'carrot', 'gourd', 'cut', 'tied', 'house', 'build', 'bow', 'things', 'dust', 'swept', 'rounds', 'beds', 'planted', 'orders', 'served', 'solved', 'found', 'x', 'z']);
function tidy(v, deep = 0, key = '') {
  if (v === null || typeof v === 'boolean') return v;
  if (typeof v === 'number') return Number.isFinite(v) ? v : null;
  if (typeof v === 'string') return /^(snow|map)$/.test(key) ? (/^[\w+/=]{0,40000}$/.test(v) ? v : '') : v.replace(/[<>&"'`\\]/g, '').slice(0, 80);
  if (deep > 7 || typeof v !== 'object') return null;
  if (Array.isArray(v)) return v.slice(0, 1200).map(x => tidy(x, deep + 1, key));
  const out = {}; let n = 0; for (const k in v) if (/^[\w-]{1,24}$/.test(k) && !/^(__proto__|constructor|prototype|reward|own|owed|name|photo|code|pin)$/.test(k) && n++ < 400) out[k] = tidy(v[k], deep + 1, k); return out;
}
const only = (o, keys) => { if (!o || typeof o !== 'object' || Array.isArray(o)) return null; const out = {}; for (const k of keys) if (o[k] !== undefined) out[k] = tidy(o[k], 1, k); return out; };
export const cleanState = s => only(s, KEYS), cleanHome = s => only(s, HOMEKEYS);

export const ISLES = 12, TOP = { tool: 4, pack: 4, boots: 3, magnet: 3 };
export const wonIsles = s => { const out = (s.saves || []).map((o, i) => o?.won ? i : -1).filter(i => i >= 0); if (s.won && !out.includes(s.isle)) out.push(s.isle || 0); return out.sort((a, b) => a - b); };
const learned = s => Object.keys(s.sk || {}).filter(k => s.sk[k]?.done);

// What happened between two saves.
export function changes(a, b) {
  const list = []; if (!b) return list; a ||= {};
  const was = wonIsles(a); for (const i of wonIsles(b)) if (!was.includes(i)) list.push(['island', { i, s: Math.round((i === b.isle ? b.time : b.saves?.[i]?.time) || 0) }]);
  const knew = learned(a); for (const k of learned(b)) if (!knew.includes(k)) list.push(['learned', { k }]);
  if ((b.open || 0) > (a.open || 0)) list.push(['sailed', { to: b.open }]);
  for (const k in TOP) if ((b[k] || 0) > (a[k] || 0) && a.v) list.push(['bought', { k, lv: b[k] }]);
  return list;
}
// Progress went backwards without the child having done it: worth keeping the earlier save.
export const dropped = (a, b) => !!a?.v && (wonIsles(b).length < wonIsles(a).length || (b.open || 0) < (a.open || 0) || (b.jobs || 0) < (a.jobs || 0));

// Two devices played without knowing of each other: the save that got further goes on, the other one is put aside. More solved tasks, then more islands, then more time.
export const further = (a, b) => { const v = s => [s?.jobs || 0, wonIsles(s || {}).length, s?.open || 0, s?.day?.d || '', s?.day?.s || 0, s?.coins || 0], x = v(a), y = v(b); for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) return x[i] > y[i]; return false; };

const HEROES = ['fox', 'bunny', 'cat', 'bear', 'panda', 'dino'];   // as in game/art.js
// What looks wrong in a save. The names are explained in the admin page.
export function inspect(s) {
  const out = []; if (!s?.v) return out; const int = (v, top) => Number.isInteger(v ?? 0) && (v ?? 0) >= 0 && (v ?? 0) <= top;
  if (!Number.isFinite(s.coins) || s.coins < 0) out.push('coins'); else if (s.coins > 20000) out.push('rich');
  if (!int(s.isle, ISLES - 1) || !int(s.open, ISLES - 1) || (s.isle || 0) > (s.open || 0) || Object.keys(TOP).some(k => !int(s[k], TOP[k])) || !HEROES.includes(s.hero || 'fox')) out.push('broken');
  if (!s.won && (s.time || 0) > 5400) out.push('stuck');
  if (Object.values(s.sk || {}).some(k => k && !k.done && k.solved >= 10 && k.first / k.solved < .4)) out.push('hard');
  return out;
}

// The repairs. Each says who is meant (one child or the whole family) and which arguments are allowed; the game carries them out (game/link.js).
const num = (a, b) => v => Number.isInteger(v) && v >= a && v <= b;
const list = v => Array.isArray(v) && v.length > 0 && v.length <= ISLES && v.every(num(0, ISLES - 1));
export const OPS = {
  coins: { who: 'child', args: { n: v => v && num(-20000, 20000)(v) } },
  open: { who: 'child', args: { i: num(0, ISLES - 1) } },
  gear: { who: 'child', args: { k: v => v in TOP, lv: num(0, 4) }, more: a => a.lv <= TOP[a.k] },
  again: { who: 'child', args: {} },
  minutes: { who: 'child', args: { n: num(1, 240) } },
  care: { who: 'child', args: { k: v => ['limit', 'goal'].includes(v), n: num(0, 300) } },
  ownTasks: { who: 'child', args: {} },
  restore: { who: 'child', args: { snap: num(1, 2 ** 53) }, snap: true },   // snap: an earlier save goes along
  wipe: { who: 'child', args: { list } },
  bring: { who: 'child', args: { snap: num(1, 2 ** 53), list }, snap: true },
  isles: { who: 'family', args: { list } },
  codes: { who: 'family', args: {}, here: true },   // here: what it changes is kept on each device by itself
  picture: { who: 'family', args: {}, here: true },
  refresh: { who: 'family', args: {}, here: true }
};
export function okFix(op, args = {}) { const o = Object.hasOwn(OPS, op) && OPS[op]; if (!o || typeof args !== 'object' || !args) return false; const k = Object.keys(o.args); return Object.keys(args).length === k.length && k.every(n => n in args && o.args[n](args[n])) && (!o.more || o.more(args)); }

// A made-up family has no game that would carry a repair out, so the server does it, to see the result in the admin page at once.
// The same steps as DO in game/link.js. Answers with nothing for the repairs that need a real device.
const ISLE = ['fill', 'by', 'house', 'mill', 'light', 'found', 'got', 'coin', 'decor', 'heat', 'time', 'work', 'won', 'half', 'snow', 'x', 'z', 'clean', 'redo', 'last'];
const HERE = {
  coins: (s, a) => { s.coins = Math.max(0, Math.round((+s.coins || 0) + a.n)); }, care: (s, a) => { s[a.k] = a.n; }, ownTasks: s => { s.focus = []; s.plan = []; }, gear: (s, a) => { s[a.k] = a.lv; },
  again: s => HERE.wipe(s, { list: [s.isle || 0] }),
  wipe: (s, a) => { s.saves = [...(s.saves || [])]; for (const i of a.list) if (i === (s.isle || 0)) for (const k of ISLE) delete s[k]; else if (s.saves[i]) s.saves[i] = null; },
  bring: (s, a, old) => { for (const i of a.list) { const from = i === (old.isle || 0) ? old : old.saves?.[i]; if (!from) continue; HERE.wipe(s, { list: [i] }); const o = Object.fromEntries(ISLE.filter(k => from[k] !== undefined).map(k => [k, from[k]])); if (i === (s.isle || 0)) Object.assign(s, o); else { while (s.saves.length < i) s.saves.push(null); s.saves[i] = { ...o, pc: o.won ? 100 : from.pc || 0 }; } if ((old.open || 0) >= i) { s.open = Math.max(s.open || 0, i); s.boat = Math.max(s.boat || 0, i); } } },
  restore: (s, a, old) => { const mine = Object.fromEntries(['limit', 'goal', 'day'].filter(k => s[k] !== undefined).map(k => [k, s[k]])); for (const k in s) delete s[k]; Object.assign(s, structuredClone(old), mine); }
};
export function mendHere(op, state, args, old) { if (!Object.hasOwn(HERE, op)) return null; const s = structuredClone(state); HERE[op](s, args, old); return s; }
