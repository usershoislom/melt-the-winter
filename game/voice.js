// The ear of the game. A grown-up turns it on in their area. The sound of the microphone goes to voice/worker.js on this same device,
// which knows only the words of voice-words.js; no sound is kept or sent anywhere. The microphone is open only while a voice task is on the screen.
const VOICE = (() => {
  const inApp = () => window.MeltShell && MeltShell.place !== 'web', LANG = () => SAY[F?.lang] ? F.lang : 'en';
  let worker = null, ready = '', loading = null, tell = null, ac = null, now = null, turn = 0, sleep = 0, step = null;
  const can = () => !!(window.Worker && window.WebAssembly && (window.MeltNative?.mic || navigator.mediaDevices?.getUserMedia && window.isSecureContext));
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
  // ---- the microphone ----
  // Phones differ, and some give the page a silent microphone. So there are up to three ways to listen: the app's own recorder, the plain
  // microphone of the browser and the one with noise removed. The way that gives sound is remembered for the next time.
  const WAYS = [
    { name: 'app', can: () => !!window.MeltNative?.mic, async open() {
      await new Promise((ok, no) => {
        const slow = setTimeout(() => no(Error('slow')), 30000);
        window.MeltEar = { state: x => { clearTimeout(slow); x === 'on' ? ok() : no(Object.assign(Error(x), { name: x === 'denied' ? 'NotAllowedError' : 'Error' })); }, sound: text => { const raw = atob(text), n = raw.length >> 1, d = new Float32Array(n); for (let i = 0; i < n; i++) { const v = raw.charCodeAt(2 * i) | raw.charCodeAt(2 * i + 1) << 8; d[i] = (v > 32767 ? v - 65536 : v) / 32768; } take(d); } };
        MeltNative.mic(true);
      });
      return { rate: 16000, close() { window.MeltEar = null; MeltNative.mic(false); } };
    } },
    { name: 'plain', can: web, open: () => webMic(false) },
    { name: 'clean', can: web, open: () => webMic(true) }
  ];
  function web() { return !!navigator.mediaDevices?.getUserMedia; }
  async function webMic(clean) {
    const mic = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: clean, noiseSuppression: clean, autoGainControl: true } }), Ear = window.AudioContext || window.webkitAudioContext;
    // The ear needs 16000 samples a second. Where the browser can bring them itself, there is three times less to work through.
    let from; try { if (ac && ac.state === 'closed') ac = null; ac ||= new Ear({ sampleRate: 16000 }); from = ac.createMediaStreamSource(mic); } catch { ac = new Ear(); from = ac.createMediaStreamSource(mic); }
    if (ac.state !== 'running') await Promise.race([ac.resume().catch(() => {}), new Promise(r => setTimeout(r, 1500))]);
    const want = Math.round(ac.sampleRate / 8); let tap;
    if (ac.audioWorklet) {
      const code = `registerProcessor('ear',class extends AudioWorkletProcessor{constructor(){super();this.b=new Float32Array(${want});this.n=0}process([i]){const x=i[0];if(x)for(let k=0;k<x.length;k++){this.b[this.n++]=x[k];if(this.n===this.b.length){this.port.postMessage(this.b,[this.b.buffer]);this.b=new Float32Array(${want});this.n=0}}return true}})`, at = URL.createObjectURL(new Blob([code], { type: 'text/javascript' }));
      if (!ac.earReady) { await ac.audioWorklet.addModule(at); ac.earReady = true; } URL.revokeObjectURL(at);
      tap = new AudioWorkletNode(ac, 'ear', { numberOfOutputs: 1 }); tap.port.onmessage = e => take(e.data);
    } else { tap = ac.createScriptProcessor(2048, 1, 1); tap.onaudioprocess = e => take(e.inputBuffer.getChannelData(0).slice()); }
    from.connect(tap); const quiet = ac.createGain(); quiet.gain.value = 0; tap.connect(quiet).connect(ac.destination);
    return { rate: ac.sampleRate, close() { from.disconnect(); tap.disconnect(); quiet.disconnect(); mic.getTracks().forEach(t => t.stop()); } };
  }
  const ways = () => WAYS.filter(w => w.can()), KEY = 'melt-ear'; let line = null, opening = null, way = null;
  // Opens the way that worked before, or the first that opens at all.
  function open(not = []) {
    if (line) return Promise.resolve(); if (opening) return opening;
    let first = ''; try { first = localStorage.getItem(KEY) || ''; } catch { /* the usual order */ }
    const list = ways().filter(w => !not.includes(w.name)).sort((a, b) => (b.name === first) - (a.name === first));
    return opening = (async () => { let trouble = Error('NotFound'); for (const w of list) try { line = await w.open(); way = w.name; gain = 1; return; } catch (e) { trouble = e; if (/NotAllowed/.test(e.name)) break; } throw trouble; })().finally(() => { opening = null; });
  }
  function shut() { line?.close(); line = null; }
  function close() { finish('closed'); shut(); }

  // A piece of sound, an eighth of a second. It goes to the worker; here only its loudness is looked at.
  let gain = 1;
  function take(data) {
    const n = now; if (!n?.open || !line) return; let e = 0, top = 0; for (let i = 0; i < data.length; i++) { const v = Math.abs(data[i]); e += v * v; if (v > top) top = v; }
    const loud = Math.sqrt(e / data.length), long = data.length / line.rate; n.sent++; n.came += long; n.top = Math.max(n.top, top); n.last = performance.now();
    n.floor = n.floor === null ? loud : Math.min(loud, n.floor * 1.03 + 1e-5); const talk = loud > Math.max(.006, n.floor * 3);
    if (talk) { n.talk += long; n.still = 0; if (n.talk > .2) n.spoke = true; } else n.still += long;
    gain += (Math.min(8, Math.max(1, top > .004 ? .3 / top : gain)) - gain) * (top * gain > .9 ? 1 : .15);   // a quiet voice is made louder, slowly
    n.level?.(Math.min(1, loud * 7)); for (let i = 0; i < data.length; i++) data[i] = Math.max(-1, Math.min(1, data[i] * gain)) * 32767;
    worker?.postMessage({ do: 'sound', data }, [data.buffer]);
    if (n.talk > .2 && n.still > .8) { n.talk = 0; worker?.postMessage({ do: 'end' }); }   // the word is over: say what it was, also in a noisy room
    if (n.came > 1.6 && n.top < 1e-4) other(n);
  }
  // This way gives no sound at all: try another one.
  async function other(n) {
    if (n.moving) return; n.moving = true; n.open = false; n.tried.push(way); shut();
    if (!ways().some(w => !n.tried.includes(w.name))) return finish('silent');
    try { await open(n.tried); } catch { return now === n && finish('silent'); }
    if (now !== n) { if (!now) shut(); return; } begin(n);
  }
  function begin(n) { Object.assign(n, { sent: 0, back: 0, came: 0, done8: 0, top: 0, floor: null, talk: 0, still: 0, moving: false, last: performance.now(), rate: line.rate }); worker.postMessage({ do: 'listen', id: n.id, words: n.phrases, rate: line.rate }); n.open = true; }
  function finish(why) {
    if (!now) return; const n = now; now = null; clearInterval(n.timer); worker?.postMessage({ do: 'stop' }); rest(); if (n.top > .01) try { localStorage.setItem(KEY, way); } catch { /* it is found again next time */ }
    n.done?.(why, { way, rate: n.rate, top: n.top, speed: n.back ? n.took / n.back : 0, text: n.raw });
  }
  function heard(m) {
    const n = now; if (m.took !== undefined) { n.back++; n.took += m.took; n.done8 += m.long; }
    if (!n.spoke) m.text = '';   // the rustle of a room can look like a short word; without a voice there are no words
    const text = m.text.replace(/\[unk\]/g, ' ').replace(/\s+/g, ' ').trim(); if (m.text) n.raw = m.text;
    if (text && text !== n.text) n.at = n.done8; n.text = m.end ? '' : text; if (m.end && !text && /unk/.test(m.text)) { n.odd = true; n.unclear?.(); if (now !== n) return; }
    n.words(text, m.end); if (now === n && n.done8 - n.at > n.wait + (n.at ? 0 : 1.5)) finish(n.odd ? 'unclear' : 'quiet');
  }
  // Listens for the given phrases. words(text, end) gets what is heard so far; unclear() says that something else was said; done(why) comes
  // once: 'quiet' nobody spoke, 'unclear' other words, 'silent' the microphone gives nothing, 'error', 'denied', 'closed' or 'ok'.
  async function listen({ phrases, words, level, done, opened, unclear, wait = 5000 }) {
    finish('closed'); const id = ++turn, n = now = { id, phrases, words, level, done, unclear, wait: wait / 1000, tried: [], took: 0, at: 0, text: '', raw: '', top: 0, back: 0 };
    try { await Promise.all([open(), load()]); } catch (e) { if (now === n) finish(/NotAllowed|Security|NotFound|Permission/.test(e?.name + e?.message) ? 'denied' : 'error'); return; }
    if (now !== n) { if (!now) shut(); return; }
    begin(n); opened?.();
    // Time is counted by the sound that was worked through, so that a slow phone gets its time. This only looks after sound that stops coming.
    n.timer = setInterval(() => { if (now !== n) return clearInterval(n.timer); const idle = performance.now() - n.last; if (n.open && idle > 2000) other(n); else if (n.sent - n.back > 60) finish('error'); }, 500);
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) close(); });
  return {
    only(name) { shut(); for (const w of WAYS) if (w.name !== name) w.can = () => false; },   // for measuring on a phone
    can, listen, load, close, stop: (why = 'ok') => finish(why), busy: () => !!now, lang: LANG, inApp,
    on: () => !!(F?.voice?.on && (inApp() || F.voice.got?.[LANG()]) && can()),
    mb: () => ({ en: 26, es: 28, fr: 28, pt: 24, ru: 28 }[LANG()]),   // the words and the program that listens
    warm() { if (this.on() && !ready && !loading) load().catch(() => {}); },
    // Asks for the microphone, so that the question comes while a grown-up holds the phone.
    async ask() { await open(); shut(); },
    async forget() { drop(); await caches.delete('melt-voice-1').catch(() => {}); }
  };
})();
