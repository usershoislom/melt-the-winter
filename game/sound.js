// Sounds from open collections (see SOUNDS.md). Every moment has a few to choose from; grown-ups listen and choose in their area.
const SOUND = (() => {
  let ac, out, on = true, chosen = {}, vol = 2; const ready = {};
  // Volume steps for grown-ups: 1 very quiet to 4 loud. The game starts at 2.
  const LEVEL = [0, .22, .45, .72, 1], sets = {}, setOf = id => id.startsWith('voice ') ? 'voices' : id.includes('~') ? 'takes' : !id.endsWith('0') ? 'more' : typeof SOUND_HOME !== 'undefined' && SOUND_HOME.includes(id.slice(0, -1)) ? 'home' : 'first';
  // Sounds come in packs (sounds/*.bin): the ones the game starts with, voices, and the others to choose from only when somebody wants them.
  const fetched = set => sets[set] ||= NET.get(`sounds/${set}.bin`).then(b => { const n = new DataView(b).getUint32(0, true); return { b, at: 4 + n, list: JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))) }; });
  const load = id => ready[id] ||= fetched(setOf(id)).then(({ b, at, list: { [id]: [from, long] } }) => new Promise((ok, no) => { ac.decodeAudioData(b.slice(at + from, at + from + long), ok, no); })).catch(() => null);
  const which = k => Math.min(chosen[k] ?? 0, SOUND_LIST[k] - 1);   // -1 is silence
  // The same sound never comes twice in a row unchanged: moments that come often take turns between their takes (takes.js), and every time
  // the pitch goes 5 to 10 % up or down, always away from the last one, and the loudness changes a little.
  const last = {}, takes = k => which(k) === 0 && typeof SOUND_TAKES !== 'undefined' ? SOUND_TAKES[k] || 0 : 0;
  const turn = (k, n) => { const l = last[k] ||= { n: Math.floor(Math.random() * n), rate: 1 }; let d = (Math.random() < .5 ? -1 : 1) * (.05 + Math.random() * .05); if (Math.abs(1 + d - l.rate) < .05) d = -d; l.n = (l.n + 1) % n; l.rate = 1 + d; return { n: l.n, rate: l.rate, gain: .84 + Math.random() * .2 }; };
  const varied = (o, t) => ({ ...o, gain: (o.gain ?? 1) * t.gain, rate: (o.rate ?? 1) * t.rate });
  function start(buffer, { gain = 1, rate = 1 } = {}) { const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = buffer; s.playbackRate.value = rate; g.gain.value = gain; s.connect(g).connect(out); s.start(); return s; }
  async function ring(id, o) { if (!ac || !on && !o.test) return; const at = performance.now(), b = await load(id); if (!b || performance.now() - at > 800 && !o.test) return; if (o.test && !on) out.gain.value = LEVEL[2]; const s = start(b, o); if (o.test && !on) s.onended = () => { out.gain.value = on ? LEVEL[vol] : 0; }; }
  return {
    moments: Object.keys(SOUND_LIST), voices: SOUND_VOICES, count: k => SOUND_LIST[k], which, most: LEVEL.length - 1,
    // Phones allow sound only after a touch.
    wake() { if (ac) { if (ac.state === 'suspended' && !document.hidden) ac.resume().catch(() => {}); return; } try { ac = new (window.AudioContext || window.webkitAudioContext)(); out = ac.createGain(); out.gain.value = on ? LEVEL[vol] : 0; out.connect(ac.destination); ['button', 'coin', 'right', 'wrong', 'melt'].forEach(k => which(k) >= 0 && load(k + which(k))); for (const k of ['step', 'crunch', 'coin', 'button', 'melt']) for (let n = +!(k in { step: 1, crunch: 1 }); n <= takes(k); n++) load(`${k}~${n}`); } catch { ac = null; } },
    // What the game will want soon.
    packs: () => [...new Set(['first', 'takes', ...(typeof SOUND_HOME !== 'undefined' ? ['home'] : []), 'voices', ...(Object.values(chosen).some(i => i > 0) ? ['more'] : [])])].map(s => `sounds/${s}.bin`),
    set(v, list, level) { on = v; chosen = list || chosen; vol = level ?? vol; if (out) out.gain.setTargetAtTime(on ? LEVEL[vol] : 0, ac.currentTime, .03); },
    play(k, o = {}) { const i = o.i ?? which(k); if (i < 0) return; if (o.test) { ring(k === 'step' ? 'step~0' : k + i, o); return; } const n = i ? 0 : takes(k), t = turn(k, n + 1); ring(t.n && n ? `${k}~${t.n}` : k + i, varied(o, t)); },
    // A step on soft ground or on snow. One choice for both: grown-ups can switch steps off.
    step(kind, gain) { if (which('step') < 0) return; const t = turn(kind, 4); ring(`${kind}~${t.n}`, varied({ gain }, t)); },
    voice(k, gain = .9, o = {}) { if (SOUND_VOICES.includes(k)) ring('voice ' + k, o.test ? { gain, ...o } : varied({ gain, ...o }, turn('voice ' + k, 1))); }
  };
})();
