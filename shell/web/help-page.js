// The page the letters to parents lead to: saying yes, seeing what is kept, deleting it, and the notice about data.
(() => {
  const SERVER = '%SERVER%', $ = id => document.getElementById(id), hash = location.hash.slice(1), [, kind, token] = hash.match(/^(yes|my)=([\w-]{20,100})$/) || [], el = (tag, text, c = '') => { const e = document.createElement(tag); e.textContent = text; if (c) e.className = c; return e; };
  // The key from the letter does not stay in the address and the history.
  if (token) history.replaceState(null, '', location.pathname);
  let lang = HELP_TEXT[hash] ? hash : Object.keys(HELP_TEXT).find(l => navigator.languages?.some(n => n.toLowerCase().startsWith(l))) || 'en', known = null, state = '', data = null, sure = false;
  const ask = async (path, body) => { const r = await fetch(`${SERVER}/${path}`, { method: 'POST', body: JSON.stringify(body), credentials: 'omit' }), o = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(Error(o.error || 'server'), { status: r.status }); return o; };
  async function act(f) { document.querySelectorAll('#task button').forEach(b => { b.disabled = true; }); try { await f(); } catch (e) { state = e.status === 404 ? 'old' : 'net'; } draw(); }
  const button = (text, f, c) => { const b = el('button', text, c); b.type = 'button'; b.onclick = f; return b; };
  function draw() {
    const t = HELP_TEXT[lang]; document.documentElement.lang = lang; document.title = 'Melt the Winter: ' + t.title;
    $('langs').replaceChildren(...Object.keys(HELP_TEXT).map(l => { const b = button(HELP_TEXT[l].name, () => { lang = l; draw(); }); b.lang = l; b.setAttribute('aria-pressed', l === lang); return b; }));
    const box = el('div', '', 'box'), put = (...a) => box.append(...a.filter(Boolean)); if (!token) $('task').replaceChildren(); else {
      if (state === 'old' || state === 'net' || state === 'gone' || state === 'yes') put(el('h1', t[state]), state === 'yes' && el('p', t.yesNote), state === 'net' && button(t.retry, () => act(look)));
      else if (!known) put(el('p', '…')); else if (kind === 'yes') put(el('h1', t.askTitle), el('p', t.ask), el('p', `${t.number}: ${known.code}`), button(t.agree, () => act(async () => { await ask('agree', { token }); state = 'yes'; })), button(t.refuse, () => act(async () => { await ask('careForget', { token }); state = 'gone'; }), 'calm'));
      else { put(el('h1', t.mine), el('p', `${t.number}: ${known.code}`)); if (data) { const p = el('pre', JSON.stringify(data, null, 1)); p.tabIndex = 0; put(p, button(t.save, () => { const a = el('a', ''); a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 1)], { type: 'application/json' })); a.download = `melt-${known.code}.json`; a.click(); }, 'calm')); } else put(button(t.show, () => act(async () => { data = await ask('careMine', { token }); }))); put(button(sure ? t.sure : t.erase, () => { if (!sure) { sure = true; return draw(); } act(async () => { await ask('careForget', { token }); state = 'gone'; }); }, 'warn')); }
      $('task').replaceChildren(box);
    }
    $('policy').replaceChildren(...t.policy.flatMap(([h, ...list]) => [el(h === t.policy[0][0] ? 'h1' : 'h2', h), ...list.map(x => { if (!Array.isArray(x)) return el('p', x); const u = el('ul', ''); u.append(...x.map(i => el('li', i))); return u; })]), el('h2', t.who), el('p', OWNER.name ? [OWNER.name, OWNER.address, OWNER.phone, OWNER.email].join(', ') : t.nobody));
  }
  async function look() { state = ''; known = await ask('look', { token }); if (HELP_TEXT[known.lang]) lang = known.lang; }
  draw(); if (token) act(look);
})();
