// Sounds from open collections (see SOUNDS.md). Every moment has a few to choose from; grown-ups listen and choose in their area.
const SOUND = (() => {
  let ac, out, on = true, chosen = {}, vol = 2; const ready = {};
  // Volume steps for grown-ups: 1 very quiet to 4 loud. The game starts at 2.
  const LEVEL = [0, .22, .45, .72, 1], sets = {}, setOf = id => id.startsWith('voice ') ? 'voices' : !id.endsWith('0') ? 'more' : typeof SOUND_HOME !== 'undefined' && SOUND_HOME.includes(id.slice(0, -1)) ? 'home' : 'first';
  // Sounds come in packs (sounds/*.bin): the ones the game starts with, voices, and the others to choose from only when somebody wants them.
  const fetched = set => sets[set] ||= NET.get(`sounds/${set}.bin`).then(b => { const n = new DataView(b).getUint32(0, true); return { b, at: 4 + n, list: JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))) }; });
  const load = id => ready[id] ||= fetched(setOf(id)).then(({ b, at, list: { [id]: [from, long] } }) => new Promise((ok, no) => { ac.decodeAudioData(b.slice(at + from, at + from + long), ok, no); })).catch(() => null);
  const which = k => Math.min(chosen[k] ?? 0, SOUND_LIST[k] - 1);   // -1 is silence
  function start(buffer, { gain = 1, rate = 1 } = {}) { const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = buffer; s.playbackRate.value = rate; g.gain.value = gain; s.connect(g).connect(out); s.start(); return s; }
  async function ring(id, o) { if (!ac || !on && !o.test) return; const at = performance.now(), b = await load(id); if (!b || performance.now() - at > 800 && !o.test) return; if (o.test && !on) out.gain.value = LEVEL[2]; const s = start(b, o); if (o.test && !on) s.onended = () => { out.gain.value = on ? LEVEL[vol] : 0; }; }
  return {
    moments: Object.keys(SOUND_LIST), voices: SOUND_VOICES, count: k => SOUND_LIST[k], which, most: LEVEL.length - 1,
    // Phones allow sound only after a touch.
    wake() { if (ac) { if (ac.state === 'suspended' && !document.hidden) ac.resume().catch(() => {}); return; } try { ac = new (window.AudioContext || window.webkitAudioContext)(); out = ac.createGain(); out.gain.value = on ? LEVEL[vol] : 0; out.connect(ac.destination); ['button', 'coin', 'right', 'wrong', 'melt'].forEach(k => which(k) >= 0 && load(k + which(k))); } catch { ac = null; } },
    // What the game will want soon.
    packs: () => [...new Set(['first', ...(typeof SOUND_HOME !== 'undefined' ? ['home'] : []), 'voices', ...(Object.values(chosen).some(i => i > 0) ? ['more'] : [])])].map(s => `sounds/${s}.bin`),
    set(v, list, level) { on = v; chosen = list || chosen; vol = level ?? vol; if (out) out.gain.setTargetAtTime(on ? LEVEL[vol] : 0, ac.currentTime, .03); },
    play(k, o = {}) { const i = o.i ?? which(k); if (i >= 0) ring(k + i, o); },
    voice(k, gain = .9, o = {}) { if (SOUND_VOICES.includes(k)) ring('voice ' + k, { gain, ...o }); }
  };
})();
