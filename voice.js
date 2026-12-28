// The ear of the game. A grown-up turns it on in their area. The sound of the microphone goes to voice/worker.js on this same device,
// which knows only the words of voice-words.js; no sound is kept or sent anywhere. The microphone is open only while a voice task is on the screen.
const VOICE = (() => {
  const inApp = () => window.MeltShell && MeltShell.place !== 'web', LANG = () => SAY[F?.lang] ? F.lang : 'en';
  let worker = null, ready = '', loading = null, tell = null, mic = null, ac = null, tap = null, now = null, turn = 0, sleep = 0, step = null;
  const can = () => !!(window.Worker && window.WebAssembly && navigator.mediaDevices?.getUserMedia && window.isSecureContext);
  function wake() {
    if (worker) return worker;
    worker = new Worker('voice/worker.js');
    worker.onerror = e => { e.preventDefault?.(); drop(Error('worker')); };
    worker.onmessage = ({ data: m }) => {
      if (m.is === 'step') step?.(m.part, m.web); else if (m.is === 'ready') tell?.[0](); else if (m.is === 'error') { if (tell) tell[1](Error(m.text)); else finish('error'); }
      else if (m.is === 'heard' && now && m.id === now.id) heard(m);
    };
    return worker;
  }
  function drop(error) { worker?.terminate(); worker = null; ready = ''; const t = tell; tell = loading = null; if (error) { t?.[1](error); finish('error'); } }
  // Loads the words of the chosen language. It takes a few seconds, so tasks ask for it a little earlier.
  function load(onStep) {
    const lang = LANG(); if (onStep) step = onStep; clearTimeout(sleep); if (ready === lang) return Promise.resolve(); if (loading?.lang === lang) return loading;
    const url = n => new URL('voice/' + n, location.href).href; ready = '';
    loading = new Promise((ok, no) => { tell = [ok, no]; wake().postMessage({ do: 'load', url: url(lang + '.bin'), wasm: url('vosk.wasm'), keep: !inApp() }); }).then(() => { ready = lang; loading = tell = step = null; rest(); }, e => { drop(); step = null; throw e; });
    loading.lang = lang; return loading;
  }
  // Nobody has spoken for a while: give the memory back.
  function rest() { clearTimeout(sleep); sleep = setTimeout(() => { if (!now) drop(); }, 240000); }
  async function open() {
    if (mic?.active) return;
    mic = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
    ac ||= new (window.AudioContext || window.webkitAudioContext)(); if (ac.state !== 'running') await ac.resume().catch(() => {});
    const from = ac.createMediaStreamSource(mic), want = Math.round(ac.sampleRate / 8), take = data => { if (!now || !now.open) return; let e = 0; for (let i = 0; i < data.length; i += 4) e += data[i] * data[i]; now.level?.(Math.min(1, Math.sqrt(e / data.length * 4) * 7)); for (let i = 0; i < data.length; i++) data[i] *= 32768; worker?.postMessage({ do: 'sound', data }, [data.buffer]); };
    if (ac.audioWorklet) {
      const code = `registerProcessor('ear',class extends AudioWorkletProcessor{constructor(){super();this.b=new Float32Array(${want});this.n=0}process([i]){const x=i[0];if(x)for(let k=0;k<x.length;k++){this.b[this.n++]=x[k];if(this.n===this.b.length){this.port.postMessage(this.b,[this.b.buffer]);this.b=new Float32Array(${want});this.n=0}}return true}})`, at = URL.createObjectURL(new Blob([code], { type: 'text/javascript' }));
      if (!ac.earReady) { await ac.audioWorklet.addModule(at); ac.earReady = true; } URL.revokeObjectURL(at);
      tap = new AudioWorkletNode(ac, 'ear', { numberOfOutputs: 1 }); tap.port.onmessage = e => take(e.data);
    } else { tap = ac.createScriptProcessor(4096, 1, 1); tap.onaudioprocess = e => take(e.inputBuffer.getChannelData(0).slice()); }
    from.connect(tap); const quiet = ac.createGain(); quiet.gain.value = 0; tap.connect(quiet).connect(ac.destination);
  }
  function close() { finish('closed'); tap?.disconnect(); tap = null; mic?.getTracks().forEach(t => t.stop()); mic = null; }
  function finish(why) { if (!now) return; const n = now; now = null; clearTimeout(n.timer); worker?.postMessage({ do: 'stop' }); rest(); n.done?.(why); }
  function heard(m) { const text = m.text.replace(/\[unk\]/g, ' ').replace(/\s+/g, ' ').trim(), n = now; if (text) { clearTimeout(n.timer); n.timer = setTimeout(() => finish('quiet'), n.wait); } n.words(text, m.end); }
  // Listens for the given phrases. words(text, end) gets what is heard so far; done(why) comes once: 'quiet', 'error', 'denied', 'closed' or 'ok'.
  async function listen({ phrases, words, level, done, opened, wait = 5000 }) {
    finish('closed'); const id = ++turn, n = now = { id, words, level, done, wait };
    try { await Promise.all([open(), load()]); } catch (e) { if (now === n) finish(/NotAllowed|Security|NotFound|Permission/.test(e?.name + e?.message) ? 'denied' : 'error'); return; }
    if (now !== n) { if (!now) close(); return; }
    worker.postMessage({ do: 'listen', id, words: phrases, rate: ac.sampleRate }); n.open = true; n.timer = setTimeout(() => finish('quiet'), wait + 1500); opened?.();
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) close(); });
  return {
    can, listen, load, close, stop: () => finish('ok'), busy: () => !!now, lang: LANG, inApp,
    on: () => !!(F?.voice?.on && (inApp() || F.voice.got?.[LANG()]) && can()),
    mb: () => ({ en: 26, es: 28, fr: 28, pt: 24, ru: 28 }[LANG()]),   // the words and the program that listens
    warm() { if (this.on() && !ready && !loading) load().catch(() => {}); },
    // Asks for the microphone, so that the question comes while a grown-up holds the phone.
    async ask() { await open(); close(); },
    async forget() { drop(); await caches.delete('melt-voice-1').catch(() => {}); }
  };
})();
