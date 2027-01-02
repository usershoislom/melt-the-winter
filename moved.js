// The old address of the game. A window over the game tells that it has moved and takes the progress along: the saves belong to an address,
// so the new one cannot read them. They go from window to window inside the browser, never over the internet and never into a link.
// The game underneath stays as it was, so nobody is left without it if something does not work. build.py --moved=<new address> lays this file.
(() => {
  const TO = 'https://playmeltit.com/', WENT = 'melt-moved', SKIP = /^melt-(moved|run|good|bad)$/, get = k => { try { return localStorage.getItem(k); } catch { return null; } };
  if (!navigator.onLine || window !== window.parent || sessionStorage.getItem(WENT)) return;
  const W = {
    en: ['The game has a new home', 'A grown-up, please: one tap opens the new address and brings the progress, names and settings along. Nothing is lost here.', 'Move the game', 'Not now', 'The new window did not open. Please allow it in the browser and try again.', 'The game now lives at the new address. Please save that one.', 'Open the game'],
    es: ['El juego tiene una nueva casa', 'Para un adulto: un toque abre la nueva dirección y lleva el progreso, los nombres y los ajustes. Aquí no se pierde nada.', 'Mudar el juego', 'Ahora no', 'La ventana nueva no se abrió. Permítala en el navegador e inténtelo otra vez.', 'El juego vive ahora en la nueva dirección. Guárdela.', 'Abrir el juego'],
    fr: ['Le jeu a une nouvelle maison', 'Pour un adulte : un geste ouvre la nouvelle adresse et y apporte la progression, les noms et les réglages. Rien n’est perdu ici.', 'Déménager le jeu', 'Pas maintenant', 'La nouvelle fenêtre ne s’est pas ouverte. Autorisez-la dans le navigateur et réessayez.', 'Le jeu se trouve maintenant à la nouvelle adresse. Gardez-la.', 'Ouvrir le jeu'],
    pt: ['O jogo tem uma casa nova', 'Para um adulto: um toque abre o novo endereço e leva o progresso, os nomes e os ajustes. Nada se perde aqui.', 'Mudar o jogo', 'Agora não', 'A nova janela não abriu. Permita no navegador e tente de novo.', 'O jogo agora fica no novo endereço. Guarde-o.', 'Abrir o jogo'],
    ru: ['Игра переехала', 'Для взрослого: одно нажатие откроет новый адрес и перенесёт прогресс, имена и настройки. Здесь ничего не пропадёт.', 'Перенести игру', 'Не сейчас', 'Новое окно не открылось. Разрешите его в браузере и попробуйте ещё раз.', 'Игра теперь живёт по новому адресу. Сохраните его.', 'Открыть игру']
  };
  let lang = ''; try { lang = JSON.parse(get('melt-family'))?.lang; } catch { /* the first time */ } const T = W[lang] || W[navigator.language.slice(0, 2)] || W.en, went = get(WENT);
  // Somebody who has not played here has nothing to take along.
  if (!get('melt-family')) { location.replace(TO); return; }
  const el = (tag, text, css, on) => { const e = document.createElement(tag); e.textContent = text; e.style.cssText = css; if (on) e.addEventListener('click', on); return e; }, B = 'display:block;width:100%;min-height:56px;border:0;border-radius:18px;font-family:inherit;font-weight:700;font-size:20px;line-height:1.2;cursor:pointer;margin-top:12px;';
  const box = el('div', '', 'position:fixed;inset:0;z-index:99999;display:grid;place-items:center;padding:20px;background:#14324acc;font-family:Lexend,system-ui,sans-serif;color:#14324a'), card = el('div', '', 'box-sizing:border-box;width:min(420px,100%);background:#fffaf0;border-radius:26px;padding:24px;font-size:17px;line-height:1.45'), note = el('p', '', 'margin:12px 0 0;font-weight:700;color:#9b1c0c'); note.setAttribute('role', 'alert'); box.id = 'moved'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', T[0]);
  let win = null, timer = 0;
  const move = () => { note.textContent = ''; win = window.open(TO + 'move.html'); clearTimeout(timer); timer = setTimeout(() => { note.textContent = T[4]; }, win ? 15000 : 0); };
  addEventListener('message', e => {
    if (!win || e.source !== win || e.origin !== new URL(TO).origin) return;
    if (e.data === 'melt-ready') { clearTimeout(timer); const saves = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith('melt-') && !SKIP.test(k)) saves[k] = localStorage.getItem(k); } win.postMessage({ melt: 1, saves }, e.origin); }
    // The saves stay here as a spare copy. Only the key of the parent's account goes: it belongs to one device.
    if (e.data === 'melt-done') { localStorage.setItem(WENT, '1'); localStorage.removeItem('melt-link'); win.postMessage('melt-bye', e.origin); show(true); }
  });
  const show = done => card.replaceChildren(el('h1', T[0], 'margin:0 0 8px;font-size:26px;line-height:1.15'), el('p', done ? T[5] : T[1], 'margin:0'), done ? el('p', TO.replace(/^https:\/\/|\/$/g, ''), 'margin:8px 0 0;font-weight:700;overflow-wrap:anywhere') : '', note, el('button', done ? T[6] : T[2], B + 'background:#f4503f;color:#fff', done ? () => location.assign(TO) : move), done ? '' : el('button', T[3], B + 'background:#ffdf9a;color:#14324a', () => { sessionStorage.setItem(WENT, '1'); box.remove(); }));
  show(!!went); box.append(card); document.documentElement.append(box);
  // A tap here must not reach the game underneath.
  for (const t of ['pointerdown', 'touchstart', 'keydown', 'click']) box.addEventListener(t, e => e.stopPropagation());
})();
