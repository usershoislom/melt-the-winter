// What is free and what is sold. Everything about the price is in OFFER; the rest of the game only asks owned(i).
// per: what one payment opens: 'isle' that island, 'world' its three islands, 'all' every island.
// live: false while no payment service is connected. Then nothing is charged and an island opens for free, and the window says so.
// pay: when there is a service, a function that takes the numbers of the islands and gives a promise that is kept after the payment.
const OFFER = { price: 4.9, currency: 'USD', per: 'isle', free: [0], live: false, pay: null };
const owned = i => STORE || OFFER.free.includes(i) || !!F?.owned?.includes(i);
// The next island, when this one is clear and the next still has to be bought; otherwise -1.
const nextShut = () => S.isle < last() && !owned(S.isle + 1) ? S.isle + 1 : -1;
const OFFERS = (() => {
  const WORDS = {
    en: { next: 'Next island', ask: 'Ask a grown-up to open it', button: 'For grown-ups', whole: ['this island', 'the three islands of this world', 'all the other islands'], once: 'one payment', parts: n => `${n} new parts to clear`, friends: (a, b) => `New friends: ${a} and ${b}`, tasks: 'You choose what your child practises there', ever: 'One payment, no subscription. Stays open for all children on this device', testing: 'The game is still being tested. Payment is not connected yet and no money is taken: the island opens for free.', free: 'Open for free while testing', buy: p => `Buy for ${p}`, open: 'The island is open!', store: 'More islands', fail: 'The payment did not go through. No island was opened.' },
    es: { next: 'La próxima isla', ask: 'Pide a un adulto que la abra', button: 'Para adultos', whole: ['esta isla', 'las tres islas de este mundo', 'todas las demás islas'], once: 'un solo pago', parts: n => `${n} zonas nuevas para limpiar`, friends: (a, b) => `Nuevos amigos: ${a} y ${b}`, tasks: 'Usted elige qué practica allí su hijo o hija', ever: 'Un solo pago, sin suscripción. Queda abierta para todos los niños de este dispositivo', testing: 'El juego todavía está en pruebas. El pago aún no está conectado y no se cobra nada: la isla se abre gratis.', free: 'Abrir gratis durante las pruebas', buy: p => `Comprar por ${p}`, open: '¡La isla está abierta!', store: 'Más islas', fail: 'El pago no se realizó. No se abrió ninguna isla.' },
    fr: { next: 'La prochaine île', ask: 'Demande à un adulte de l’ouvrir', button: 'Pour les adultes', whole: ['cette île', 'les trois îles de ce monde', 'toutes les autres îles'], once: 'un seul paiement', parts: n => `${n} nouvelles zones à dégager`, friends: (a, b) => `Nouveaux amis : ${a} et ${b}`, tasks: 'Vous choisissez ce que votre enfant y travaille', ever: 'Un seul paiement, sans abonnement. Reste ouverte pour tous les enfants sur cet appareil', testing: 'Le jeu est encore en test. Le paiement n’est pas encore branché et rien n’est débité : l’île s’ouvre gratuitement.', free: 'Ouvrir gratuitement pendant le test', buy: p => `Acheter pour ${p}`, open: 'L’île est ouverte !', store: 'D’autres îles', fail: 'Le paiement n’a pas abouti. Aucune île n’a été ouverte.' },
    pt: { next: 'A próxima ilha', ask: 'Peça a um adulto para abrir', button: 'Para adultos', whole: ['esta ilha', 'as três ilhas deste mundo', 'todas as outras ilhas'], once: 'um só pagamento', parts: n => `${n} novas partes para limpar`, friends: (a, b) => `Novos amigos: ${a} e ${b}`, tasks: 'Você escolhe o que a criança treina lá', ever: 'Um só pagamento, sem assinatura. Fica aberta para todas as crianças neste aparelho', testing: 'O jogo ainda está em teste. O pagamento ainda não está ligado e nada é cobrado: a ilha abre de graça.', free: 'Abrir de graça durante o teste', buy: p => `Comprar por ${p}`, open: 'A ilha está aberta!', store: 'Mais ilhas', fail: 'O pagamento não foi concluído. Nenhuma ilha foi aberta.' },
    ru: { next: 'Следующий остров', ask: 'Попроси взрослого открыть его', button: 'Для взрослых', whole: ['этот остров', 'три острова этого мира', 'все остальные острова'], once: 'один платёж', parts: n => `Новых участков для уборки: ${n}`, friends: (a, b) => `Новые друзья: ${a} и ${b}`, tasks: 'Вы сами выбираете, что ребёнок там тренирует', ever: 'Один платёж, без подписки. Остров остаётся открытым для всех детей на этом устройстве', testing: 'Игра ещё проверяется. Оплата пока не подключена, деньги не списываются: остров открывается бесплатно.', free: 'Открыть бесплатно на время проверки', buy: p => `Купить за ${p}`, open: 'Остров открыт!', store: 'Другие острова', fail: 'Оплата не прошла. Остров не открыт.' }
  };
  const say = () => WORDS[S.lang] || WORDS.en, price = () => new Intl.NumberFormat({ pt: 'pt-BR' }[S.lang] || S.lang, { style: 'currency', currency: OFFER.currency }).format(OFFER.price);
  const gives = i => ISLES.map((_, n) => n).filter(n => !owned(n) && (OFFER.per === 'all' || (OFFER.per === 'world' ? ISLES[n].w === ISLES[i].w : n === i)));
  const cost = () => `<p class="cost">${price()}<small>${say().once}: ${say().whole[['isle', 'world', 'all'].indexOf(OFFER.per)]}</small></p>`;
  // Seen by the child too: what it is, what it costs, and that a grown-up is needed.
  const card = i => `<div class="offer">${pic('isle.' + i)}<h3>${say().next}: ${T.isles[i]}</h3>${cost()}<p style="grid-column:1/-1">${say().ask}</p><button class="soft" data-act="offer" data-i="${i}">${icon('lock')}${say().button}</button></div>`;
  function page(i, trouble = '') {
    const w = ISLES[i], t = say(), [a, b] = [0, 1].map(n => T.pets[w.pets[i % 3 * 2 + n]]);
    sheet(`<h2>${T.names[i]}</h2><div class="offer buyisle">${pic('isle.' + i)}<h3>${T.isles[i]}</h3>${cost()}<ul style="grid-column:1/-1"><li>${icon('flag')}${t.parts(gives(i).reduce((n, k) => n + ISLES[k].n, 0))}</li><li>${icon('heart')}${t.friends(a, b)}</li><li>${icon('learn')}${t.tasks}</li><li>${icon('ok')}${t.ever}</li></ul></div>${OFFER.live ? '' : `<p class="testing">${t.testing}</p>`}${trouble ? `<p class="testing" role="alert">${trouble}</p>` : ''}<button class="big" data-act="buyIsle" data-i="${i}">${OFFER.live ? t.buy(price()) : t.free}</button>`);
  }
  async function buy(i) {
    const list = gives(i); if (OFFER.live) { try { await OFFER.pay(list); } catch { return page(i, say().fail); } }
    F.owned = [...new Set([...F.owned, ...list])]; saveF(); close(); toast('isle.' + i, 0, say().open, 4200); SOUND.play('win'); boatLatch = false; hud();
  }
  Object.assign(ACT, { offer: d => enter(() => page(+d.i)), buyIsle: d => buy(+d.i) });
  // In the grown-ups' area: only after the first island is clear.
  const list = () => { const i = ISLES.findIndex((_, n) => !owned(n)); return i < 0 || !stateOf(0)?.won ? '' : `<h4>${say().store}</h4><div class="offer">${pic('isle.' + i)}<h3>${T.names[i]}</h3>${cost()}<button class="soft" data-act="offerOpen" data-i="${i}">${say().next}${icon('arrow')}</button></div>`; };
  ACT.offerOpen = d => page(+d.i);
  return { card, list, page };
})();
