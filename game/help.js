// The account of the parent: saying yes or no, signing in on another device, the devices, letters to support, what is kept, and repairs that come from support.
// All of it is there only when link.js knows an address of the server.
const HELP = (() => {
  let say = '', trouble = '', list = null, kept = null, about = 'broken', wait = false, draft = '', answering = 0, mailIn = '', digitsIn = '', both = null, certain = false, calm = 0;
  const L = () => LINK.state, fail = e => { trouble = T.hBad[e.message] || (e.status === 429 ? T.hBad.slow : T.hBad.net); say = ''; }, here = () => tab === 'help' && !$('veil').hidden && document.querySelector('.grown') && !WZ, again = () => { if (here()) parents('help', true); };
  async function doing(f) { if (wait) return; wait = true; say = trouble = ''; redraw(); try { await f(); } catch (e) { fail(e); } wait = false; redraw(); }
  const OURS = ['help', 'enter'], redraw = () => WZ ? OURS.includes(WZ.steps[WZ.at]?.[0]) && drawSetup(true) : again();
  const told = () => `${trouble ? `<p class="trouble" role="alert">${trouble}</p>` : ''}${say ? `<p class="safe" role="status">${icon('ok')}<span>${say}</span></p>` : ''}`;
  const btn = (act, text, c = 'soft', more = '') => `<button class="${c}" data-act="${act}"${wait ? ' disabled' : ''}${more}>${text}</button>`;
  const field = (id, label, v, more = '') => `<label for="${id}">${label}</label><input id="${id}" value="${esc(v)}" autocomplete="off" ${more}>`;
  const MAILBOX = 'type="email" inputmode="email" maxlength="200" autocapitalize="none" spellcheck="false" enterkeyhint="done"';
  const facts = () => `<ul class="where facts"><li>${icon('ok')}<span><b>${T.hSend}:</b> ${T.hSendList}</span></li><li>${icon('lock')}<span><b>${T.hNever}:</b> ${T.hNeverList}</span></li></ul><p class="small">${T.hUse}${window.MeltShell?.place === 'web' ? ` <a href="help.html#${S.lang}" target="_blank" rel="noopener">${T.hPolicy}</a>` : ''}</p>`;
  const time = t => new Date(t).toLocaleDateString(S.lang === 'pt' ? 'pt-BR' : S.lang, { day: 'numeric', month: 'short' });

  // The question itself. Both answers are of the same size, "no" is always in sight, and nothing is chosen beforehand.
  const typed = () => `<h3>${T.hSent}</h3><p>${T.hSentNote}</p>${field('hDigits', T.hDigits, digitsIn, 'inputmode="numeric" autocomplete="one-time-code" maxlength="7" enterkeyhint="done"')}${told()}${btn('hGo', T.hGo, 'big')}${btn('hAgain', T.hAgain)}${btn('hStop', T.hStop)}`;
  const brief = (k, n) => `<li>${icon('kids')}<span><b>${esc(k.name || T.child(n + 1))}</b>, ${k.age}: ${T.boardLine(starsOf(k.s), k.s.jobs || 0, islesOf(k.s))}</span></li>`;
  // Progress here and in the account: nothing is replaced before the parent has chosen.
  const choose = () => `<h3>${T.hBoth}</h3><h4>${T.hHere}</h4><ul class="where facts">${LINK.played().map((k, i) => brief({ ...k, s: kidState(k) }, F.kids.findIndex(x => x.id === k.id))).join('')}</ul><h4>${T.hThere}</h4><ul class="where facts">${both.kids.map((k, i) => brief({ age: k.age, s: { ...fresh(), ...upgrade(k.state, k.age) } }, i)).join('')}</ul>${btn('hAdd', T.hAdd, 'big')}<p class="small">${T.hAddNote}</p>${btn('hOnly', certain ? T.hOnlySure : T.hOnly, 'soft warn')}`;
  const ask = () => both ? choose() : L().consent === 'asked' ? typed() : `<p>${T.hWhy}</p>${facts()}${field('hMail', T.hMail, mailIn, MAILBOX)}${told()}${btn('hYes', T.hYes, 'big')}`;
  const step = () => `<h2>${T.hAsk}</h2>${ask()}${both ? '' : `${L().consent === 'asked' ? '' : `<p class="small">${T.hNoNote}</p>`}<div class="goon"><button class="soft prev" data-act="wBack" aria-label="${T.sBack}">${icon('arrow')}</button>${L().consent === 'asked' ? `<button class="big plain" data-act="wNext">${T.later}</button>` : `<button class="big plain" data-act="hNo">${T.hNo}</button>`}</div>`}`;
  // In the very first setup: the game is already played somewhere else, so nothing has to be set up twice.
  const have = () => LINK.on && L().consent !== 'yes' ? btn('hHave', icon('people') + T.hHave, 'soft') : '';
  const come = () => `<h2>${T.hIn}</h2>${both ? choose() : `${L().consent === 'asked' ? typed() : `<p>${T.hInNote}</p>${field('hMail', T.hMail, mailIn, MAILBOX)}${told()}${btn('hYes', T.hIn, 'big')}${facts()}`}${btn('hBackTo', icon('arrow') + T.hBackTo, 'soft prevline')}`}`;

  const letters = () => (list?.tickets || []).map(t => `<div class="talk"><p class="small"><b>${T.hAbout[t.about] || ''}</b> ${time(t.made_at)}</p>${t.letters.map(l => `<div class="say${l.us ? ' us' : ''}"><b>${l.us ? T.hUs : T.hYou}</b><p>${esc(l.text)}</p></div>`).join('')}${t.letters.at(-1)?.us && !t.rated ? `<div class="row"><span>${T.hRate}</span>${T.hRates.map((r, i) => btn('hRate', r, 'soft', ` data-i="${i + 1}" data-t="${t.id}"`)).join('')}</div>` : ''}${btn('hReply', T.hReply, 'soft', ` data-i="${t.id}" aria-pressed="${answering === t.id}"`)}</div>`).join('');
  const nameOf = id => { const k = F.kids.find(k => k.id === id); return k ? kidName(k) : '–'; };
  const mine = () => { const k = kept; return `<h3>${T.hKept}</h3><ul class="where facts"><li>${icon('people')}<span>${esc(k.family.email)}, ${k.family.code}</span></li><li>${icon('kids')}<span>${k.children.map(c => `${esc(nameOf(c.id))}: ${c.age}, ${icon('learn')} ${c.state.jobs || 0}, ${icon('coin')} ${Math.round(c.state.coins || 0)}`).join('<br>')}</span></li><li>${icon('gear')}<span>${esc([k.family.device.os, k.family.device.browser].filter(Boolean).join(', '))}</span></li></ul>${btn('hCopy', T.hCopy)}`; };
  const gadget = d => [d.os, d.browser.split('/')[0].replace('Version', 'Safari')].filter(Boolean).join(', ') || d.place;
  const devices = () => list?.devices ? `<h3>${T.hDevices}</h3><ul class="where facts gadgets">${list.devices.map(d => `<li>${icon(d.me ? 'ok' : 'gear')}<span><b>${esc(gadget(d))}</b>${d.me ? ` (${T.hMe})` : `, ${time(d.at)}`}</span>${d.me ? '' : btn('hOut', T.hOut, 'soft', ` data-i="${d.id}"`)}</li>`).join('')}</ul>${twiceBtn('hLeave', T.hLeave, T.hLeaveSure)}` : '';
  const on = () => `<h3>${T.hOn}</h3>${list?.email ? `<p class="wrap">${esc(list.email)}</p>` : ''}<p>${T.hNumber}: <b class="number">${esc(L().code || '')}</b></p>${L().notice ? `<p class="safe">${icon('sun')}<span>${esc(L().notice)}</span></p>` : ''}${told()}
    ${devices()}${list?.tickets?.length ? `<h3>${T.hLetters}</h3>${letters()}` : ''}<h3>${answering ? T.hReply : T.hWrite}</h3>${answering ? '' : `<div class="chips">${Object.entries(T.hAbout).map(([k, t]) => `<button data-act="hAbout" data-k="${k}" aria-pressed="${about === k}">${t}</button>`).join('')}</div>`}<textarea id="hText" rows="4" maxlength="2000" aria-label="${T.hWrite}">${esc(draft)}</textarea><p class="small">${T.hWriteNote}</p>${btn('hPost', T.hPost, 'big')}
    ${list?.fixes?.length ? `<h3>${T.hFixes}</h3>${list.fixes.map(f => `<p class="small">${time(f.done_at)}: ${T.hOps[f.op] || ''}${f.op === 'coins' ? ` ${f.args.n > 0 ? '+' : ''}${f.args.n}` : ''}</p>`).join('')}` : ''}
    ${kept ? mine() : btn('hMine', T.hMine)}${twiceBtn('hOff', T.hOff, T.hOffSure)}`;
  const page = () => L().consent === 'yes' ? on() : `<h3>${L().consent === 'asked' || both ? '' : T.hAsk}</h3>${ask()}`;
  async function read() { list = await LINK.talk(); LINK.read(); }

  if (LINK.on) {
    TABS.help = 'ask'; PAGES.help = page; const base = parents;
    // The letters are fetched when the page is opened.
    ACT.tab = d => { if (d.k === 'help') { say = trouble = ''; kept = null; list = null; if (L().consent === 'yes') doing(read); } base(d.k); };
    const v = id => $(id)?.value.trim() || '';
    // The children of the account come here; the game then opens anew and asks for their names.
    const bring = (r, add) => { save(); saveF(); LINK.hold = true; LINK.gather(r, add); location.reload(); };
    const inside = () => { digitsIn = ''; if (!WZ) return read(); const here_ = WZ.steps[WZ.at][0]; WZ.steps = WZ.steps.filter((s, i) => i < WZ.at || !OURS.includes(s[0])); wait = false; setTimeout(() => openStep(here_ === 'enter' ? WZ.at : Math.min(WZ.at, WZ.steps.length)), 0); };
    Object.assign(ACT, {
      hYes: () => { mailIn = v('hMail'); doing(async () => { if (!/^\S+@\S+\.\S{2,}$/.test(mailIn)) throw Error('email'); await LINK.join(mailIn, S.lang); mailIn = ''; }); }, hNo: () => { LINK.no(); say = trouble = ''; ACT.wNext(); },
      hGo: () => { digitsIn = v('hDigits'); doing(async () => { if (digitsIn.replace(/\D/g, '').length !== 6) throw Error('digits'); const r = await LINK.enter(digitsIn); if (!r) return inside(); digitsIn = ''; if (!LINK.played().length) return bring(r, false); LINK.choosing = true; both = r; certain = false; }); },
      hAdd: () => bring(both, true), hOnly: () => { if (certain) return bring(both, false); certain = true; redraw(); }, hHave: () => { nameNow(); keepW(); say = trouble = ''; WZ.steps.splice(WZ.at, 0, ['enter']); openStep(WZ.at); }, hBackTo: () => { say = trouble = ''; WZ.steps.splice(WZ.at, 1); openStep(WZ.at); },
      hOut: d => doing(async () => { list = await LINK.leave(+d.i); }), hLeave: () => twice('hLeave', () => doing(async () => { await LINK.leave(); list = kept = null; })),
      hAgain: () => doing(async () => { await LINK.again(); digitsIn = ''; say = T.hSent; }), hStop: () => doing(async () => { await LINK.forget(); }),
      hAbout: d => { about = d.k; again(); }, hReply: d => { answering = answering === +d.i ? 0 : +d.i; again(); $('hText')?.focus(); }, hPost: () => doing(async () => { if (!draft.trim()) throw Error('empty'); list = await LINK.write(about, draft.trim(), answering || undefined); draft = ''; answering = 0; say = T.hPosted; LINK.soon(30); }),
      hRate: d => doing(async () => { list = await LINK.rate(+d.t, +d.i); say = T.hThanks; }), hMine: () => doing(async () => { await LINK.sync(); kept = await LINK.mine(); }), hCopy: () => { navigator.clipboard?.writeText(JSON.stringify(kept, null, 1)).then(() => { say = T.hCopied; again(); }).catch(() => {}); },
      hOff: () => twice('hOff', () => doing(async () => { await LINK.forget(); list = kept = null; say = T.hOffDone; }))
    });
    $('veil').addEventListener('input', e => { if (e.target.id === 'hText') draft = e.target.value; if (e.target.id === 'hMail') mailIn = e.target.value; if (e.target.id === 'hDigits') digitsIn = e.target.value; });
    LINK.live = () => F && S && settled < 1e12 ? { F, id: kid().id } : null;
    LINK.told = () => { if (here() && L().consent === 'yes' && !list && !wait) doing(read); else if (here() && !['hText', 'hDigits', 'hMail'].includes(document.activeElement?.id)) again(); };
    // A repair waits for a quiet moment. Small ones happen while the child plays; for the others the game opens anew.
    setInterval(() => {
      const x = LINK.todo[0]; if (!x && !LINK.come && !LINK.news || LINK.hold || WZ || Date.now() < calm || !S || !F || sail3.on || finale || job || pad || gate || !($('veil').hidden || shut || bedtime && !document.querySelector('.grown'))) return;
      // The parent said yes by the link in the letter, and the account has children already: everybody stays.
      if (LINK.come) return bring(LINK.come, true);
      // This child has played on another device. What was done here goes there first, so that the server can tell which of the two got further.
      if (LINK.news) { save(); saveF(); LINK.hold = true; LINK.sync().then(() => { if (!LINK.news) return location.reload(); LINK.hold = false; calm = Date.now() + 60000; }); return; }
      if (LINK.small(x)) { const coins = S.coins; LINK.mend(x, { S, F, id: kid().id }); save(); saveF(); hud(); if (x.op === 'open') dressBoat(); if (x.op === 'minutes') { warned = false; if (bedtime && remain() > 0) close(); } if (S.coins > coins) { toast('chest', S.coins - coins, T.hCame); SOUND.play('coin'); } return; }
      save(); saveF(); LINK.hold = true; toast('sun', 0, T.hCame); setTimeout(() => { LINK.mend(x); location.reload(); }, 1200);
    }, 1500);
  }
  return { step, come, have, steps: () => LINK.on && !L().consent ? [['help']] : [], get news() { return LINK.on && L().letters > 0; } };
})();
