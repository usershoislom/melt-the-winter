// Sounds from open collections (see SOUNDS.md). Every moment has a few to choose from; grown-ups listen and choose in their area.
const SOUND = (() => {
  let ac, out, on = true, chosen = {}, vol = 2; const ready = {};
  // Volume steps for grown-ups: 1 very quiet to 4 loud. The game starts at 2.
  const LEVEL = [0, .22, .45, .72, 1], bytes = text => { const t = atob(text), b = new Uint8Array(t.length); for (let n = 0; n < t.length; n++) b[n] = t.charCodeAt(n); return b.buffer; };
  const load = (id, text) => ready[id] ||= new Promise((ok, no) => ac.decodeAudioData(bytes(text), ok, no)).catch(() => null);
  const which = k => Math.min(chosen[k] ?? 0, SOUND_DATA[k].length - 1);   // -1 is silence
  function start(buffer, { gain = 1, rate = 1 } = {}) { const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = buffer; s.playbackRate.value = rate; g.gain.value = gain; s.connect(g).connect(out); s.start(); return s; }
  async function ring(id, text, o) { if (!ac || !on && !o.test) return; const b = await load(id, text); if (!b) return; if (o.test && !on) out.gain.value = LEVEL[2]; const s = start(b, o); if (o.test && !on) s.onended = () => { out.gain.value = on ? LEVEL[vol] : 0; }; }
  return {
    moments: Object.keys(SOUND_DATA), voices: Object.keys(VOICE_DATA), count: k => SOUND_DATA[k].length, which, most: LEVEL.length - 1,
    // Phones allow sound only after a touch.
    wake() { if (ac) { if (ac.state === 'suspended' && !document.hidden) ac.resume().catch(() => {}); return; } try { ac = new (window.AudioContext || window.webkitAudioContext)(); out = ac.createGain(); out.gain.value = on ? LEVEL[vol] : 0; out.connect(ac.destination); ['button', 'coin', 'right', 'wrong', 'melt'].forEach(k => which(k) >= 0 && load(k + which(k), SOUND_DATA[k][which(k)])); } catch { ac = null; } },
    set(v, list, level) { on = v; chosen = list || chosen; vol = level ?? vol; if (out) out.gain.setTargetAtTime(on ? LEVEL[vol] : 0, ac.currentTime, .03); },
    play(k, o = {}) { const i = o.i ?? which(k); if (i >= 0) ring(k + i, SOUND_DATA[k][i], o); },
    voice(k, gain = .9, o = {}) { if (VOICE_DATA[k]) ring('voice ' + k, VOICE_DATA[k], { gain, ...o }); }
  };
})();
