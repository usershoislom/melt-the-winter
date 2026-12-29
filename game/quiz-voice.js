// Screens of the tasks that are said aloud. The child taps the microphone and speaks. Nothing heard is never a mistake, one wrong word is
// not either, because the ear can be wrong too. The hand turns every task into one without a voice, for a bus, a sleeping brother or a sore throat.
const KEYED = ['sum', 'row', 'scales'];   // tasks with number keys: there the microphone is one more way to fill in the number
const MIC = (c = '') => `<button class="mic ${c}" id="mic" data-act="talk" aria-label="${T.vTap}"><i></i>${icon('mic')}</button>`;
const VOICEBOX = touch => `<div class="voicebox" id="voicebox">${MIC()}<p id="heard" aria-live="polite">${T.vTap}</p><button class="byhand" data-act="byHand" aria-label="${T.vHand}">${icon('hand')}</button></div><div id="touch" hidden>${touch}</div>`;
const cap1 = (lang, w) => w.toLocaleUpperCase(lang), touchOpts = (t, draw, c) => choice(t.touch.list, draw, c).replace(/data-act="choose"/g, 'data-act="vpick"');
const unit = (t, i) => t.by === 1 ? pic(t.what) : `${pic(t.what)}<u>${t.by}</u>`;
Object.assign(SHOW, {
  vnum: t => `<div class="look"><b class="says">${t.v}</b></div>${VOICEBOX(touchOpts(t, n => tensPic(n), 'sticks'))}`,
  vcount: t => `<div class="things n${t.v.length}${t.by > 1 ? ' packs2' : ''}" id="line">${t.v.map((_, i) => `<span>${unit(t, i)}<b></b></span>`).join('')}</div>${VOICEBOX(`<div class="eq small">${pic(t.what, 'mini')}${sign('=')}${hole()}</div>${KEYPAD()}`)}`,
  vname: t => `<div class="look">${pic(t.v)}<span class="bubble">…?</span></div>${VOICEBOX(touchOpts(t, c => `<b class="letter">${cap1(t.lang, c)}</b>`))}`,
  vfirst: t => `<div class="look"><b class="says">${cap1(t.lang, t.letter)}</b></div>${VOICEBOX('')}${touchOpts(t, k => pic(k)).replace('class="opts ', 'id="things" class="opts still ')}`,
  vabc: t => `<div class="letters" id="line">${t.v.map((c, i) => `<span><b>${t.gaps.includes(i) ? '?' : cap1(t.lang, c)}</b></span>`).join('')}</div>${VOICEBOX(`<div class="opts row5">${t.mix.map(c => `<button data-act="nextLetter" data-k="${c}"><b class="letter">${cap1(t.lang, c)}</b></button>`).join('')}</div>`)}`,
  vread: t => `<div class="look"><b class="says word" lang="${t.lang}">${esc(t.word)}</b></div>${VOICEBOX(touchOpts(t, k => pic(k)))}`
});
const tensPic = n => { const [d, w] = tens(n, 4, FIRST); return `<svg class="stick" viewBox="0 0 ${Math.max(30, w + 4)} 82" aria-hidden="true">${n ? d : ''}</svg>`; };
// How the microphone looks: '' ready, 'wait' getting ready, 'on' listening.
function micState(c, text) { const m = $('mic'); if (!m) return; m.classList.remove('wait', 'on', 'call'); if (c) m.classList.add(c); m.setAttribute('aria-pressed', c === 'on'); if ($('heard') && text !== undefined) $('heard').innerHTML = text; }
function startVoice() { Object.assign(job, { at0: 0, skipped: 0, tryout: 0, quiet: 0, row: 0 }); if (!VOICE.on()) return byHand(); VOICE.warm(); micState('call'); lightRow(0); }
function byHand() { const t = job?.t; if (!t) return; VOICE.stop(); if (!t.lang) return; $('voicebox').hidden = true; if (t.kind === 'vfirst') $('things').classList.remove('still'); else $('touch').hidden = false; fillPics(); job.hand = true; if (t.kind === 'vabc') lightRow(job.row); }
// After two tries in vain the hand waves: here is another way.
function another(text) { micState('call', text); if (++job.quiet > 1) document.querySelector('.byhand')?.classList.add('bump', 'wave'); }
function lightRow(n) {
  const t = job.t; if (t.kind !== 'vabc' && t.kind !== 'vcount') return; const fresh = n > job.row; job.row = n;
  [...$('line').children].forEach((el, i) => { el.classList.toggle('on', i < n); el.classList.toggle('next', i === n); el.querySelector('b').textContent = t.kind === 'vcount' ? i < n ? t.v[i] : '' : t.gaps.includes(i) && i >= n ? '?' : cap1(t.lang, t.v[i]); });
  if (fresh) buzz(8);
}
function talk() {
  if (!job) { if (document.querySelector('.try')) tryVoice(); return; } if (job.wait) return; if (VOICE.busy()) return VOICE.stop();
  const j = job, t = j.t, row = t.kind === 'vabc' || t.kind === 'vcount', keyed = !t.lang, asked = t.lang ? t : { ...t, lang: VOICE.lang(), ans: t.ans }, choices = choicesFor(asked);
  // The whole row goes to the ear as one phrase too: then it expects these words in this order.
  const phrases = choices.flatMap(([, names]) => names); if (row) phrases.push(t.v.map(v => t.kind === 'vabc' ? v : SAY[t.lang].n(v)[0]).join(' '));
  let same = '', since = 0, any = false, base = [j.row || 0, j.skipped || 0]; micState('wait', T.vWait);
  VOICE.listen({
    phrases, wait: row ? 6000 : 5000,
    opened: () => job === j && micState('on', T.vHear),
    level: v => $('mic')?.style.setProperty('--lv', v.toFixed(2)),
    words(text, end) {
      if (job !== j || !text) return; any = true;
      if (row) { const [at, skipped] = rowAt(t, text, ...base); if (at > j.row) lightRow(at); if (end) { base = [Math.max(at, base[0]), skipped]; j.skipped = skipped; } if (j.row >= t.v.length) { VOICE.stop(); right(j, ''); } return; }
      // "Twenty" may still become "twenty seven": an answer counts when it stands still for a moment.
      const now = performance.now(); if (text !== same) { same = text; since = now; } if (!end && now - since < 450) return;
      const got = spoken(text, choices); if (!got.length) return; const last = got[got.length - 1], good = saidIt(asked, got);
      if (!good && !end) return; VOICE.stop();
      if (keyed) { j.v = String(good ? t.ans : last); $('ans').textContent = j.v; $('ans').classList.remove('hint'); $('ok').disabled = false; micState('', ''); if (good) solved(); return; }
      if (good) return right(j, typeof last === 'number' ? t.aloud ? t.ans : t.v : last);
      wrong(j, last);
    },
    done(why) {
      if (job !== j) return; $('mic')?.style.setProperty('--lv', 0);
      if (why === 'denied' || why === 'error' || why === 'silent') { const text = why === 'denied' ? T.vDenied : T.vBroken; micState('', text); if (!keyed) byHand(); else note(text); return; }
      if (why === 'quiet' || why === 'unclear') { if (keyed) micState('', ''); else if (row && any) { j.quiet--; another(T.vOn); } else another(`${icon('ear')}${why === 'unclear' ? T.vOdd : T.vQuiet}`); }
      else if (why === 'ok' && $('mic')?.classList.contains('on')) micState('call', row && any ? T.vOn : T.vTap);
    }
  });
}
const heardAs = v => typeof v === 'number' ? `<b>${v}</b>` : job.t.kind === 'vnum' ? '' : `${pic(v, 'mini')}<b>${esc(SAY[job.t.lang].items[v][0])}</b>`;
// The answer is right: it is shown for a moment, so that the child sees that the game understood.
function right(j, v) { j.wait = true; micState('', `${icon('ok')}${v === '' ? '' : heardAs(v)}`); $('voicebox').classList.add('good'); if (j.t.aloud) $('ans').textContent = j.t.ans; if (j.t.kind === 'vread') document.querySelector('.look').insertAdjacentHTML('beforeend', pic(j.t.v, 'reveal')); if (j.t.kind === 'vfirst') $('things').querySelectorAll('button').forEach((b, i) => b.classList.toggle('yes', j.t.touch.list[i] === v)); fillPics(); SOUND.play('coin'); setTimeout(() => job === j && solved(), calm ? 300 : j.t.kind === 'vread' ? 1100 : 750); }
function wrong(j, v) { const text = `${icon('ear')}${heardAs(v)}`; shake($('heard')); if (j.tryout++) { j.bad++; SOUND.play('wrong'); if (j.t.aloud && $('help')) $('help').innerHTML = helpFor(j.t); } another(text); fillPics(); }
Object.assign(ACT, {
  talk, byHand: () => { SOUND.play('button'); byHand(); },
  vpick: (d, b) => { const t = job.t; if (job.wait || t.kind === 'vfirst' && !job.hand) return; if (+d.i === t.touch.ans) return solved(); b.disabled = true; miss(b); },
  nextLetter: (d, b) => { const t = job.t; if (job.wait) return; if (d.k !== t.v[job.row]) return miss(b); b.style.visibility = 'hidden'; SOUND.play('button'); lightRow(job.row + 1); if (job.row === t.v.length) solved(); }
});
