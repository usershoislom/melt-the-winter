// Help for the grown-ups: saying yes or no to support, letters, what is kept, moving to another device, and repairs that come from support.
// All of it is there only when link.js knows an address of the server.
const HELP = (() => {
  let say = '', trouble = '', list = null, kept = null, about = 'broken', moving = 0, wait = false, draft = '', answering = 0, mailIn = '', codeIn = '', digitsIn = '';
  const L = () => LINK.state, fail = e => { trouble = T.hBad[e.message] || (e.status === 429 ? T.hBad.slow : T.hBad.net); say = ''; }, here = () => tab === 'help' && !$('veil').hidden && document.querySelector('.grown') && !WZ, again = () => { if (here()) parents('help', true); };
  async function doing(f) { if (wait) return; wait = true; say = trouble = ''; redraw(); try { await f(); } catch (e) { fail(e); } wait = false; redraw(); }
  const redraw = () => WZ ? WZ.steps[WZ.at]?.[0] === 'help' && drawSetup(true) : again();
  const told = () => `${trouble ? `<p class="trouble" role="alert">${trouble}</p>` : ''}${say ? `<p class="safe" role="status">${icon('ok')}<span>${say}</span></p>` : ''}`;
  const btn = (act, text, c = 'soft', more = '') => `<button class="${c}" data-act="${act}"${wait ? ' disabled' : ''}${more}>${text}</button>`;
  const field = (id, label, v, more = '') => `<label for="${id}">${label}</label><input id="${id}" value="${esc(v)}" autocomplete="off" ${more}>`;
  const MAILBOX = 'type="email" inputmode="email" maxlength="200" autocapitalize="none" spellcheck="false" enterkeyhint="done"';
  const facts = () => `<ul class="where facts"><li>${icon('ok')}<span><b>${T.hSend}:</b> ${T.hSendList}</span></li><li>${icon('lock')}<span><b>${T.hNever}:</b> ${T.hNeverList}</span></li></ul><p class="small">${T.hUse}${window.MeltShell?.place === 'web' ? ` <a href="help.html#${S.lang}" target="_blank" rel="noopener">${T.hPolicy}</a>` : ''}</p>`;
  const time = t => new Date(t).toLocaleDateString(S.lang === 'pt' ? 'pt-BR' : S.lang, { day: 'numeric', month: 'short' });

  // The question itself. Both answers are of the same size, "no" is always in sight, and nothing is chosen beforehand.
  const ask = () => L().consent === 'asked' ? `<h3>${T.hSent}</h3><p>${T.hSentNote}</p>${told()}${btn('hAgain', T.hAgain)}${btn('hStop', T.hStop)}`
    : `<p>${T.hWhy}</p>${facts()}${field('hMail', T.hMail, mailIn, MAILBOX)}${told()}${btn('hYes', T.hYes, 'big')}`;
  const step = () => `<h2>${T.hAsk}</h2>${ask()}${L().consent === 'asked' ? '' : `<p class="small">${T.hNoNote}</p>`}<div class="goon"><button class="soft prev" data-act="wBack" aria-label="${T.sBack}">${icon('arrow')}</button>${L().consent === 'asked' ? `<button class="big" data-act="wNext">${T.sNext}${icon('arrow')}</button>` : `<button class="big plain" data-act="hNo">${T.hNo}</button>`}</div>`;

  const letters = () => (list?.tickets || []).map(t => `<div class="talk"><p class="small"><b>${T.hAbout[t.about] || ''}</b> ${time(t.made_at)}</p>${t.letters.map(l => `<div class="say${l.us ? ' us' : ''}"><b>${l.us ? T.hUs : T.hYou}</b><p>${esc(l.text)}</p></div>`).join('')}${t.letters.at(-1)?.us && !t.rated ? `<div class="row"><span>${T.hRate}</span>${T.hRates.map((r, i) => btn('hRate', r, 'soft', ` data-i="${i + 1}" data-t="${t.id}"`)).join('')}</div>` : ''}${btn('hReply', T.hReply, 'soft', ` data-i="${t.id}" aria-pressed="${answering === t.id}"`)}</div>`).join('');
  const mine = () => { const k = kept, n = (k.children || []).length; return `<h3>${T.hKept}</h3><ul class="where facts"><li>${icon('people')}<span>${esc(k.family.email)}, ${k.family.code}</span></li><li>${icon('kids')}<span>${k.children.map(c => `${T.child(c.id)}: ${c.age}, ${icon('learn')} ${c.state.jobs || 0}, ${icon('coin')} ${Math.round(c.state.coins || 0)}`).join('<br>')}</span></li><li>${icon('gear')}<span>${esc([k.family.device.os, k.family.device.browser].filter(Boolean).join(', '))}</span></li></ul>${btn('hCopy', T.hCopy)}`; };
  const on = () => `<h3>${T.hOn}</h3><p>${T.hNumber}: <b class="number">${esc(L().code || '')}</b></p>${L().notice ? `<p class="safe">${icon('sun')}<span>${esc(L().notice)}</span></p>` : ''}${told()}
    ${list?.tickets?.length ? `<h3>${T.hLetters}</h3>${letters()}` : ''}<h3>${answering ? T.hReply : T.hWrite}</h3>${answering ? '' : `<div class="chips">${Object.entries(T.hAbout).map(([k, t]) => `<button data-act="hAbout" data-k="${k}" aria-pressed="${about === k}">${t}</button>`).join('')}</div>`}<textarea id="hText" rows="4" maxlength="2000" aria-label="${T.hWrite}">${esc(draft)}</textarea><p class="small">${T.hWriteNote}</p>${btn('hPost', T.hPost, 'big')}
    ${list?.fixes?.length ? `<h3>${T.hFixes}</h3>${list.fixes.map(f => `<p class="small">${time(f.done_at)}: ${T.hOps[f.op] || ''}${f.op === 'coins' ? ` ${f.args.n > 0 ? '+' : ''}${f.args.n}` : ''}</p>`).join('')}` : ''}
    ${kept ? mine() : btn('hMine', T.hMine)}${twiceBtn('hOff', T.hOff, T.hOffSure)}`;
  const move = () => moving ? `<h3>${T.hMove}</h3><p>${T.hMoveNote}</p>${field('hMail2', T.hMail, mailIn, MAILBOX)}${btn('hLost', T.hMoveGo)}${moving > 1 ? `${field('hCode', T.hMoveCode, codeIn, 'maxlength="9" autocapitalize="characters" spellcheck="false"')}${field('hDigits', T.hMoveDigits, digitsIn, 'inputmode="numeric" maxlength="6"')}<p class="small">${T.hMoveWarn}</p>${btn('hBack', T.hMoveDo, 'big')}` : ''}` : btn('hMove', T.hMove);
  const page = () => L().consent === 'yes' ? on() : `<h3>${L().consent === 'asked' ? '' : T.hAsk}</h3>${ask()}${L().consent === 'asked' ? '' : move()}`;
  async function read() { list = await LINK.talk(); LINK.read(); }

  if (LINK.on) {
    TABS.help = 'ask'; PAGES.help = page; const base = parents;
    // The letters are fetched when the page is opened.
    ACT.tab = d => { if (d.k === 'help') { say = trouble = ''; kept = null; list = null; if (L().consent === 'yes') doing(read); } base(d.k); };
    const v = id => $(id)?.value.trim() || '';
    Object.assign(ACT, {
      hYes: () => { mailIn = v('hMail'); doing(async () => { if (!/^\S+@\S+\.\S{2,}$/.test(mailIn)) throw Error('email'); await LINK.join(mailIn, S.lang); mailIn = ''; }); }, hNo: () => { LINK.no(); say = trouble = ''; ACT.wNext(); },
      hAgain: () => doing(async () => { await LINK.again(); say = T.hSent; }), hStop: () => doing(async () => { await LINK.forget(); }),
      hAbout: d => { about = d.k; again(); }, hReply: d => { answering = answering === +d.i ? 0 : +d.i; again(); $('hText')?.focus(); }, hPost: () => doing(async () => { if (!draft.trim()) throw Error('empty'); list = await LINK.write(about, draft.trim(), answering || undefined); draft = ''; answering = 0; say = T.hPosted; LINK.soon(30); }),
      hRate: d => doing(async () => { list = await LINK.rate(+d.t, +d.i); say = T.hThanks; }), hMine: () => doing(async () => { await LINK.sync(); kept = await LINK.mine(); }), hCopy: () => { navigator.clipboard?.writeText(JSON.stringify(kept, null, 1)).then(() => { say = T.hCopied; again(); }).catch(() => {}); },
      hOff: () => twice('hOff', () => doing(async () => { await LINK.forget(); list = kept = null; say = T.hOffDone; })), hMove: () => { moving = 1; again(); }, hLost: () => { mailIn = v('hMail2'); doing(async () => { if (!/^\S+@\S+\.\S{2,}$/.test(mailIn)) throw Error('email'); await LINK.lost(mailIn); moving = 2; say = T.hMoveSent; }); }, hBack: () => { codeIn = v('hCode'); digitsIn = v('hDigits'); doing(() => LINK.back(codeIn, digitsIn)); }
    });
    $('veil').addEventListener('input', e => { if (e.target.id === 'hText') draft = e.target.value; if (/^hMail/.test(e.target.id)) mailIn = e.target.value; });
    LINK.told = () => { if (here() && L().consent === 'yes' && !list && !wait) doing(read); else if (here() && document.activeElement?.id !== 'hText') again(); };
    // A repair waits for a quiet moment. Small ones happen while the child plays; for the others the game opens anew.
    setInterval(() => {
      const x = LINK.todo[0]; if (!x || LINK.hold || !S || !F || sail3.on || finale || job || pad || gate || !($('veil').hidden || shut || bedtime && !document.querySelector('.grown'))) return;
      if (LINK.small(x)) { const coins = S.coins; LINK.mend(x, { S, F, id: kid().id }); save(); saveF(); hud(); if (x.op === 'open') dressBoat(); if (x.op === 'minutes') { warned = false; if (bedtime && remain() > 0) close(); } if (S.coins > coins) { toast('chest', S.coins - coins, T.hCame); SOUND.play('coin'); } return; }
      save(); saveF(); LINK.hold = true; toast('sun', 0, T.hCame); setTimeout(() => { LINK.mend(x); location.reload(); }, 1200);
    }, 1500);
  }
  return { step, steps: () => LINK.on && !L().consent ? [['help']] : [], get news() { return LINK.on && L().letters > 0; } };
})();
