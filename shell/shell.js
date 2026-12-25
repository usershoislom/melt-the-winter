// Glue between the game and the place it runs in: a browser, the Android app or the iPhone and iPad app.
// It loads before the game and only fills in what the place lacks, so the game itself is never edited.
(() => {
  'use strict';
  const android = window.MeltNative, ios = window.webkit?.messageHandlers?.melt;
  const tell = (what, data) => { try { ios?.postMessage({ what, ...data }); } catch { /* not in the app */ } };
  const shell = window.MeltShell = { place: android ? 'android' : ios ? 'ios' : 'web' };

  // Progress. Browsers write localStorage to disk a little late, and an app can be closed before that.
  // The apps keep a second copy in their own storage, and the newer copy wins at the start.
  const AT = 'shell-saved-at', mine = k => k.startsWith('melt-');
  if (android || ios) try {
    const copy = JSON.parse((android ? android.load() : window.__meltSave) || 'null');
    if (copy && copy.at > (+localStorage.getItem(AT) || 0)) {
      for (const k in copy.keys) if (mine(k)) localStorage.setItem(k, copy.keys[k]);
      localStorage.setItem(AT, copy.at);
    }
    const set = Storage.prototype.setItem;
    Storage.prototype.setItem = function (k, v) {
      let full; try { set.call(this, k, v); } catch (e) { full = e; }
      if (this === localStorage && mine(String(k))) {
        const at = Date.now(), keys = {};
        for (let i = 0; i < localStorage.length; i++) { const n = localStorage.key(i); if (mine(n)) keys[n] = localStorage.getItem(n); }
        keys[k] = String(v);
        try { set.call(this, AT, at); } catch { /* the copy below still has it */ }
        const s = JSON.stringify({ at, keys });
        if (android) android.save(s); else tell('save', { text: s });
      }
      if (full) throw full;
    };
  } catch (e) { console.error('shell: progress copy', e); }

  // Sound. Phones pause it for calls, for other apps and in the background, and do not always start it again.
  const Real = window.AudioContext || window.webkitAudioContext, contexts = [];
  if (Real) {
    window.AudioContext = window.webkitAudioContext = class extends Real { constructor(...a) { super(...a); contexts.push(this); } };
    const wake = () => { if (!document.hidden) contexts.forEach(c => { if (c.state !== 'running' && c.state !== 'closed') c.resume().catch(() => {}); }); };
    document.addEventListener('visibilitychange', () => { if (document.hidden) contexts.forEach(c => { if (c.state === 'running') c.suspend().catch(() => {}); }); else wake(); });
    for (const e of ['pointerdown', 'pointerup', 'touchend', 'keydown']) addEventListener(e, wake, { capture: true, passive: true });
    shell.sound = () => contexts.map(c => c.state);
  }

  // Reading a task aloud: the web page inside an Android app has no voice of its own.
  if (android && !window.speechSynthesis) {
    window.SpeechSynthesisUtterance = class { constructor(text) { this.text = text; this.lang = 'en-US'; this.rate = 1; } };
    Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: { speak: u => android.speak(String(u.text), u.lang, +u.rate || 1), cancel: () => android.hush(), getVoices: () => [] } });
  }

  // iPhone and iPad: a light tap instead of vibration, copying, and no zoom by pinching.
  if (ios) {
    if (!navigator.vibrate) navigator.vibrate = ms => { tell('tap', { ms: Array.isArray(ms) ? ms[0] : +ms || 0 }); return true; };
    if (!navigator.clipboard) Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async text => tell('copy', { text: String(text) }) } });
  }
  for (const e of ['gesturestart', 'gesturechange']) document.addEventListener(e, x => x.preventDefault(), { passive: false });

  // Android: camera cut-outs, measured by the app because older versions of the web view do not report them.
  if (android) {
    const css = document.createElement('style'), side = (v, n) => `${v}:max(env(safe-area-inset-${n},0px),var(--shell-${n},0px))!important;`;
    css.textContent = `#app{${side('--t', 'top')}${side('--r', 'right')}${side('--b', 'bottom')}${side('--l', 'left')}}`;
    document.head.append(css);
    shell.insets = (...px) => ['top', 'right', 'bottom', 'left'].forEach((n, i) => document.documentElement.style.setProperty(`--shell-${n}`, `${px[i]}px`));
    shell.insets(...android.insets().split(','));
  }
  // The Back button closes an open window first. Returns false when there is nothing to close.
  shell.back = () => { const veil = document.getElementById('veil'), x = veil && !veil.hidden && veil.querySelector('.x'); if (!x) return false; x.click(); return true; };

  // Browser: works without the internet after the first visit, and asks not to have progress cleaned up.
  if (shell.place === 'web' && /^https?:$/.test(location.protocol)) {
    if ('serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(e => console.warn('shell: offline', e)));
    addEventListener('pointerup', () => navigator.storage?.persist?.().catch(() => {}), { once: true });
  }
})();
