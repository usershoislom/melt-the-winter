// Sounds from open collections (see SOUNDS.md). Every moment has a few to choose from; grown-ups listen and choose in their area.
const SOUND = (() => {
  let ac, out, on = true, chosen = {}; const ready = {}, loops = {};
  const load = (k, i) => ready[k + i] ||= (async () => { const t = atob(SOUND_DATA[k][i]), b = new Uint8Array(t.length); for (let n = 0; n < t.length; n++) b[n] = t.charCodeAt(n); return new Promise((ok, no) => ac.decodeAudioData(b.buffer, ok, no)); })().catch(() => null);
  const which = k => Math.min(chosen[k] || 0, SOUND_DATA[k].length - 1);
  function start(buffer, { loop, gain = 1, rate = 1 } = {}) { const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = buffer; s.loop = !!loop; s.playbackRate.value = rate; g.gain.value = gain; s.connect(g).connect(out); s.start(); return { s, g }; }
  return {
    moments: Object.keys(SOUND_DATA), count: k => SOUND_DATA[k].length, which,
    // Phones allow sound only after a touch.
    wake() { if (ac) { if (ac.state === 'suspended' && !document.hidden) ac.resume().catch(() => {}); return; } try { ac = new (window.AudioContext || window.webkitAudioContext)(); out = ac.createGain(); out.gain.value = on ? 1 : 0; out.connect(ac.destination); ['button', 'coin', 'right', 'wrong', 'melt', 'step'].forEach(k => load(k, which(k))); } catch { ac = null; } },
    set(v, list) { on = v; chosen = list || chosen; if (out) out.gain.setTargetAtTime(on ? 1 : 0, ac.currentTime, .03); for (const k in loops) if (loops[k].i !== which(k)) this.drop(k); },
    async play(k, o = {}) { if (!ac || !on && !o.test) return; const b = await load(k, o.i ?? which(k)); if (!b) return; if (o.test) out.gain.value = 1; const p = start(b, o); if (o.test) p.s.onended = () => { out.gain.value = on ? 1 : 0; }; return p; },
    // A sound that goes on: called every frame with how loud it should be.
    hold(k, gain) {
      if (!ac) return; let l = loops[k];
      if (!l) { if (gain < .01 || !on) return; l = loops[k] = { i: which(k), g: null }; load(k, l.i).then(b => { if (b && loops[k] === l) Object.assign(l, start(b, { loop: true, gain: 0 })); }); return; }
      l.g?.gain.setTargetAtTime(on ? gain : 0, ac.currentTime, .1);
    },
    drop(k) { const l = loops[k]; delete loops[k]; try { l?.s?.stop(); } catch { /* it had not started */ } }
  };
})();
