// The languages that are loaded only when chosen (game/lang/*.json) against the English words of the game.
//   node test/lang.mjs            checks every pack: what is missing, what changed in English since, places for numbers, letters of the alphabet task
//   node test/lang.mjs --list     prints the English lines with their keys, for a translator
//   node test/lang.mjs --fill     writes into every pack the lines of the home island and of the photo window that the game has too (that page does not load the words of the game)
//   node test/lang.mjs --snap     after translating: remembers the English lines the packs were made from (game/lang/en.json)
// A line that is missing in a pack is shown in English, so a new English text never breaks a language.
import fs from 'fs';
import vm from 'vm';
const game = new URL('../game/', import.meta.url), read = f => fs.readFileSync(new URL(f, game), 'utf8');
const page = [...read('index.html').matchAll(/<script src="(text[^"]*\.js)">/g)].map(m => m[1]);
const cut = (f, name) => { const s = read(f), i = s.indexOf(`const ${name} = {`); let d = 0, q = '', j = s.indexOf('{', i); for (; j < s.length; j++) { const c = s[j]; if (q) { if (c === '\\') j++; else if (c === q) q = ''; } else if (`'"\``.includes(c)) q = c; else if (c === '{') d++; else if (c === '}' && !--d) break; } return '(' + s.slice(s.indexOf('{', i), j + 1) + ')'; };
const box = vm.createContext({}); vm.runInContext(page.map(read).join('\n') + `;const HELLO = ${cut('welcome.js', 'HELLO')};for (const l in HELLO) Object.assign(FAMILY[l], HELLO[l]);` + read('lang.js') + read('math.js') + ';this.api = { TEXT, FAMILY, NAMES, PRIVACY, LANGS, SPEAK, LETTERS, KINDS, makeTask }', box);
const { TEXT, FAMILY, NAMES, PRIVACY, LANGS, SPEAK, LETTERS, KINDS, makeTask } = box.api, home = vm.createContext({}); vm.runInContext(read('home/text.js') + ';this.api = TEXT', home);
const roots = { T: TEXT.en, F: FAMILY.en, N: NAMES.en, P: PRIVACY.en, H: home.api.en, O: vm.runInContext(cut('offer.js', 'WORDS'), box).en, C: vm.runInContext(cut('photo.js', 'TEXTS'), box).en };
// Words nobody sees or hears any more; they stay in English.
const DEAD = /^T\.(on\.\d\.)?(zones|startKeys|barrel|why|almost|winText|away|story|stay|go2|gate|goals|oneGoal|learned|free|ok|star|look|names)\b|^F\.(planNote|ourChoice|advise|progress|today20|pinAgain|pinDiff|ages)\b|^N\.island\b|^P\.name$/;
const lines = {}; const walk = (o, p) => { for (const k in o) { const v = o[k], at = `${p}.${k}`; if (v && typeof v === 'object') walk(v, at); else if (v !== '' && !DEAD.test(at)) lines[at] = typeof v === 'function' ? String(v) : v; } }; for (const r in roots) walk(roots[r], r);
// The same English words need their own translation where they mean something else.
const OWN = /^F\.hReply$|^F\.hAbout\.tasks$/, once = {}, seen = new Set(); for (const [k, v] of Object.entries(lines)) if (OWN.test(k) || !seen.has(v)) { seen.add(v); once[k] = v; }
const firstOf = {}; for (const [k, v] of Object.entries(once)) firstOf[v] ??= k; const twins = Object.fromEntries(Object.entries(lines).filter(([k, v]) => /^[HC]\./.test(k) && !once[k]).map(([k, v]) => [k, firstOf[v]]));
const arg = process.argv[2], file = f => new URL('lang/' + f, game), json = f => JSON.parse(fs.readFileSync(file(f), 'utf8'));
if (arg === '--list') { Object.entries(once).forEach(([k, v], i) => console.log(`${i}\t${k}\t${v}`)); process.exit(); }
if (arg === '--fill') { for (const l of Object.keys(LANGS).filter(l => !TEXT[l])) { const w = json(l + '.json'); for (const [k, from] of Object.entries(twins)) if (w[from]) w[k] = w[from]; fs.writeFileSync(file(l + '.json'), JSON.stringify(w, null, 0).replace(/","/g, '",\n"') + '\n'); } process.exit(); }
if (arg === '--snap') { fs.writeFileSync(file('en.json'), JSON.stringify(once, null, 1) + '\n'); process.exit(); }
let bad = 0; for (const k in twins) once[k] = lines[k]; const old = json('en.json'), fail = (...m) => { bad++; console.log(...m); };
const changed = Object.keys(once).filter(k => !twins[k] && old[k] !== once[k]); if (changed.length) fail(`English changed since the packs were made: ${changed.join(' ')}`);
for (const l of Object.keys(LANGS).filter(l => !TEXT[l])) {
  let w; try { w = json(l + '.json'); } catch (e) { fail(l, 'no pack:', e.message); continue; }
  const gone = Object.keys(w).filter(k => !once[k] && !/^(letters|D\.)/.test(k)), miss = Object.keys(once).filter(k => !w[k]); if (gone.length) fail(l, 'not needed any more:', gone.join(' ')); if (miss.length) fail(l, `missing ${miss.length}:`, miss.slice(0, 12).join(' '), miss.length > 12 ? '…' : '');
  for (const k in once) if (w[k]) { const want = [...new Set([...once[k].matchAll(/=>/g)].length ? [...once[k].slice(once[k].indexOf('=>')).matchAll(/\$\{(\w+)\}/g)].map(m => m[1]) : [])].map(a => once[k].split('=>')[0].replace(/[()\s]/g, '').split(',').indexOf(a)).sort().join(), has = [...new Set([...w[k].matchAll(/\{(\d)[|}]/g)].map(m => m[1]))].sort().join(); if (want !== has) fail(l, k, `numbers: wanted ${want}, has ${has}:`, w[k]); if (/^- /.test(once[k]) !== /^- /.test(w[k])) fail(l, k, 'the list sign'); if (/[<>&]/.test(w[k]) && !/[<>&]/.test(once[k])) fail(l, k, 'signs of HTML'); }
  for (let i = 0; i < 7; i++) if (!w['D.' + i]) fail(l, 'no name for the day', i);
  SPEAK.put(l, w); if (!LETTERS[l]) { fail(l, 'no letters'); continue; }
  for (const a of KINDS.animals) { const n = TEXT[l].pets[a.slice(4)], c = SPEAK.letter(n, l, LETTERS[l]); if (!LETTERS[l].includes(c)) fail(l, `${n}: ${c} is not among the letters`); }
  for (let i = 0; i < 300; i++) { const t = makeTask('letter', i % 3 + 1, l, TEXT[l].pets); if (!t.opts.includes(t.ans) || new Set(t.opts).size !== t.opts.length || t.opts.some(o => !o)) { fail(l, 'letter task', JSON.stringify(t)); break; } }
}
console.log(bad ? `${bad} things to look at` : `All good: ${Object.keys(LANGS).length} languages, ${Object.keys(once).length} lines`); process.exit(bad ? 1 : 0);
