// The new address takes the saves from the old one (moved.js there). Only that one address is listened to.
(() => {
  const FROM = 'https://usershoislom.github.io', $ = id => document.getElementById(id), W = {
    en: ['Bringing the game…', 'There is already a game here', 'Which one should stay? The other one is replaced on this device.', 'The one from the old address', 'The one that is here', 'Open the old address of the game first and tap “Move the game” there.', 'There is no room on this device. Nothing was changed.'],
    es: ['Trayendo el juego…', 'Aquí ya hay un juego', '¿Cuál se queda? El otro se reemplaza en este dispositivo.', 'El de la dirección antigua', 'El que está aquí', 'Abra primero la dirección antigua del juego y toque «Mudar el juego».', 'No hay espacio en este dispositivo. No se cambió nada.'],
    fr: ['Le jeu arrive…', 'Il y a déjà un jeu ici', 'Lequel garder ? L’autre est remplacé sur cet appareil.', 'Celui de l’ancienne adresse', 'Celui d’ici', 'Ouvrez d’abord l’ancienne adresse du jeu et touchez « Déménager le jeu ».', 'Il n’y a pas de place sur cet appareil. Rien n’a changé.'],
    pt: ['Trazendo o jogo…', 'Já existe um jogo aqui', 'Qual deve ficar? O outro é substituído neste aparelho.', 'O do endereço antigo', 'O que está aqui', 'Abra primeiro o endereço antigo do jogo e toque em “Mudar o jogo”.', 'Não há espaço neste aparelho. Nada mudou.'],
    ru: ['Переносим игру…', 'Здесь уже есть игра', 'Какую оставить? Другая на этом устройстве заменится.', 'С прежнего адреса', 'Ту, что здесь', 'Сначала откройте прежний адрес игры и нажмите там «Перенести игру».', 'На этом устройстве нет места. Ничего не изменилось.']
  };
  let T = W[navigator.language.slice(0, 2)] || W.en; const say = t => { $('say').textContent = t; }, mine = () => Object.keys(localStorage).filter(k => k.startsWith('melt-')), played = () => { try { return JSON.parse(localStorage.getItem('melt-family')).kids.some(k => { const s = JSON.parse(localStorage.getItem(k.key)); return s && (s.jobs || s.open || s.won || s.coins > 20); }); } catch { return false; } };
  const fits = s => { try { return Object.entries(s).every(([k, v]) => k.startsWith('melt-') && typeof v === 'string' && v.length < 4e6 && (JSON.parse(v), true)) && Array.isArray(JSON.parse(s['melt-family']).kids); } catch { return false; } };
  // The old page answers that it knows. A message of a page that has already left would not be heard.
  let left = false; const leave = () => { if (!left) { left = true; location.replace('./'); } }, done = () => { window.opener.postMessage('melt-done', FROM); setTimeout(leave, 1500); };
  function lay(saves) {
    const was = Object.fromEntries(mine().map(k => [k, localStorage.getItem(k)])), put = o => { for (const k of mine()) localStorage.removeItem(k); for (const k in o) localStorage.setItem(k, o[k]); };
    try { put(saves); } catch { put(was); say(T[6]); return; } done();
  }
  let got = false; say(T[0]);
  addEventListener('message', e => {
    if (e.origin === FROM && e.source === window.opener && e.data === 'melt-bye' && got) return leave();
    if (got || e.origin !== FROM || e.source !== window.opener || !e.data?.melt || !fits(e.data.saves)) return; got = true; const { saves } = e.data; T = W[JSON.parse(saves['melt-family']).lang] || T;
    if (!played()) return lay(saves);
    $('title').textContent = T[1]; say(T[2]); $('old').textContent = T[3]; $('here').textContent = T[4]; $('choice').hidden = false; $('old').onclick = () => lay(saves); $('here').onclick = done;
  });
  if (window.opener) window.opener.postMessage('melt-ready', FROM); else say(T[5]);
})();
