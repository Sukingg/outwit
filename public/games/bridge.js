// Bridge screen (hidden partner): scores and contract up top, then the bidding box, the declarer's card call, or the table and your hand grouped by suit.
GameUI['bridge'] = (v, ctx) => {
  const root = h('div');
  const SYM = { C: '♣', D: '♦', H: '♥', S: '♠', N: 'NT' }, RED = s => s === '♥' || s === '♦';
  const STRAINS = ['C', 'D', 'H', 'S', 'N'];
  const call = c => (c === 'P' ? 'Pass' : c === 'X' ? 'Dbl' : c === 'XX' ? 'Rdbl' : c[0] + SYM[c[1]]);
  const bidText = b => `${b.level}${SYM[b.strain]}${['', ' doubled', ' redoubled'][b.dbl || 0]}`;
  const RANKS = ['A', 'K', 'Q', 'J', '10', '9', '8', '7', '6', '5', '4', '3', '2'];
  const name = id => (id === ctx.me ? 'You' : ctx.nameOf(id));
  const same = (a, b) => a.r === b.r && a.s === b.s;

  if (v.phase === 'over' && v.winners) {
    root.append(UI.banner(v.winners.length === 4 ? 'A four-way tie! Everyone shares the win.' : v.winners.includes(ctx.me) ? (v.winners.length > 1 ? 'You share the win!' : 'You win!') : `${v.winners.map(ctx.nameOf).join(' & ')} ${v.winners.length > 1 ? 'share the win' : 'wins'}!`, 'win'));
  }
  root.append(h('div', { class: 'status' }, v.phase === 'over' ? 'Game over' : `Deal ${v.deal} of ${v.deals} · Dealer ${ctx.nameOf(v.dealer)}`));
  root.append(UI.scoreboard(v.order.map((id, i) => ({ name: id === ctx.me ? `${ctx.nameOf(id)} (you)` : ctx.nameOf(id), value: v.total[i], highlight: id === ctx.me,
    note: v.playing ? `${v.tricks[i]} ${v.tricks[i] === 1 ? 'trick' : 'tricks'}${v.partner === id ? ' · partner' : v.contract && v.contract.declarer === id ? ' · declarer' : ''}` : '' }))));
  // the called card, for everyone, with what each player is allowed to know about who holds it
  const calledCard = v.called ? h('div', { class: 'br-called' + (v.youPartner ? ' mine' : '') },
    h('div', null, UI.card(v.called, { cls: 'br-card' })),
    h('div', null, h('b', null, `Called card: ${v.called.r}${v.called.s}`),
      h('div', { class: 'muted' }, v.partner ? `${ctx.nameOf(v.partner)} held it: the partner of ${ctx.nameOf(v.contract.declarer)}`
        : `Whoever holds it is ${ctx.nameOf(v.contract.declarer)}'s secret partner`),
      v.youPartner && !v.partner ? h('div', { class: 'br-secret' }, 'You are the secret partner') : null,
      v.youPartner && v.partner ? h('div', { class: 'br-secret' }, 'You are the partner') : null)) : null;

  // Cards grouped by suit; `legal` lights up what can be played, `play` makes them tappable
  const suits = (cards, legal, play) => h('div', { class: 'br-hands' }, ['♠', '♥', '♦', '♣'].map(s => {
    const row = cards.filter(c => c.s === s);
    return row.length ? h('div', { class: 'br-suit' }, h('i', { class: RED(s) ? 'red' : '' }, s),
      ...row.map(c => {
        const ok = !play || legal.some(l => same(l, c));
        return UI.card(c, { cls: (play ? (ok ? 'click' : 'off') : '') + ' br-card', onclick: play && ok ? () => ctx.send({ type: 'play', card: c }) : undefined });
      })) : null;
  }).filter(Boolean));

  if (v.phase === 'bidding') {
    const mine = v.turn === ctx.me;
    root.append(h('h3', null, 'Auction'));
    // columns are seats in order; blank cells before the dealer's first call
    const cells = [];
    const dealerSeat = v.order.indexOf(v.dealer);
    for (let i = 0; i < dealerSeat; i++) cells.push(h('span', null, ''));
    v.auction.forEach(a => cells.push(h('span', { class: 'br-call' + (/[DH]$/.test(a.call) ? ' red' : '') }, call(a.call))));
    if (v.turn) cells.push(h('span', { class: 'br-call' }, mine ? '…' : '?'));
    root.append(h('div', { class: 'br-auction' }, ...v.order.map(id => h('b', null, name(id))), ...cells));
    root.append(h('p', { class: 'muted' }, v.high ? `High bid: ${bidText(v.high)} by ${ctx.nameOf(v.high.by)}` : 'No bid yet'));
    if (v.hand) root.append(h('h3', null, 'Your hand'), suits(v.hand, [], false));
    if (mine) {
      const high = v.high ? (v.high.level - 1) * 5 + STRAINS.indexOf(v.high.strain) : -1;
      root.append(h('h3', null, 'Your bid'));
      const grid = h('div', { class: 'br-bids' });
      for (let level = 1; level <= 7; level++) for (const strain of STRAINS) {
        grid.append(h('button', { class: 'secondary' + (strain === 'H' || strain === 'D' ? ' red' : ''), disabled: (level - 1) * 5 + STRAINS.indexOf(strain) <= high,
          onclick: () => ctx.send({ type: 'bid', level, strain }) }, `${level}${SYM[strain]}`));
      }
      root.append(grid, h('div', { class: 'row' },
        h('button', { class: 'big', onclick: () => ctx.send({ type: 'pass' }) }, 'Pass'),
        h('button', { class: 'big', disabled: !v.can.double, onclick: () => ctx.send({ type: 'double' }) }, 'Double'),
        h('button', { class: 'big', disabled: !v.can.redouble, onclick: () => ctx.send({ type: 'redouble' }) }, 'Redouble')));
    } else root.append(h('p', { class: 'muted' }, `${ctx.nameOf(v.turn)} is bidding…`));
    return root;
  }

  const c = v.contract;
  if (c && v.phase === 'call') {
    const mine = c.declarer === ctx.me, pick = ctx.local.callPick;
    root.append(h('div', { class: 'br-meta' }, h('span', null, 'Contract ', h('b', null, bidText(c))), h('span', null, 'Declarer ', h('b', null, name(c.declarer)))));
    if (v.hand) root.append(h('h3', null, 'Your hand'), suits(v.hand, [], false));
    if (!mine) root.append(h('p', { class: 'status' }, `${ctx.nameOf(c.declarer)} is choosing a card to call…`), h('p', { class: 'muted' }, 'Whoever holds the called card becomes their secret partner.'));
    else {
      root.append(h('h3', null, 'Call a card for your partner'), h('p', { class: 'muted' }, 'Whoever holds it is your secret partner. You can’t call a card from your own hand.'));
      const all = ['♠', '♥', '♦', '♣'].map(s => h('div', { class: 'br-suit' }, h('i', { class: RED(s) ? 'red' : '' }, s),
        ...RANKS.map(r => { const cd = { r, s }, own = v.hand.some(x => same(x, cd));
          return UI.card(cd, { cls: (own ? 'off' : 'click') + ' br-card' + (pick && same(pick, cd) ? ' picked' : ''), onclick: own ? undefined : () => { ctx.local.callPick = cd; ctx.rerender(); } }); })));
      root.append(h('div', { class: 'br-hands br-pick' }, ...all),
        h('button', { class: 'big', disabled: !pick, onclick: () => { const cd = ctx.local.callPick; ctx.local.callPick = null; ctx.send({ type: 'call', card: cd }); } },
          pick ? `Call the ${pick.r}${pick.s}` : 'Pick a card to call'));
    }
    return root;
  }
  if (c) {
    root.append(h('div', { class: 'br-meta' },
      h('span', null, 'Contract ', h('b', null, bidText(c))),
      h('span', null, 'Declarer ', h('b', null, name(c.declarer))),
      h('span', null, 'Need ', h('b', null, `${c.level + 6} tricks`))));
    if (calledCard) root.append(calledCard);
  }
  if (v.phase === 'play') {
    const mineToPlay = v.turn === ctx.me;
    root.append(h('div', { class: 'status' }, mineToPlay ? 'Your turn: play a card' : `${ctx.nameOf(v.turn)} is playing`));
    root.append(h('div', { class: 'br-table' }, v.trick.length ? v.trick.map(p => h('div', { class: 'br-play' }, UI.card(p.card), h('b', null, name(p.id))))
      : h('span', { class: 'muted' }, v.lastTrick ? `Last trick won by ${ctx.nameOf(v.lastTrick.winner)}` : `${ctx.nameOf(v.turn)} leads`)));
    if (v.hand) root.append(h('h3', null, 'Your hand'), suits(v.hand, v.legal || [], mineToPlay));
    else root.append(h('p', { class: 'muted' }, 'Watching this hand.'));
  }
  if (v.result) {
    const r = v.result;
    if (r.passedOut) root.append(h('p', null, 'Everyone passed. The cards are dealt again.'));
    else {
      root.append(h('p', null, `${ctx.nameOf(r.declarer)} bid ${bidText({ level: r.level, strain: r.strain, dbl: r.dbl })} with ${ctx.nameOf(r.partner)} as the partner (${r.called.r}${r.called.s}), taking ${r.tricks} ${r.tricks === 1 ? "trick" : "tricks"}: `,
        h('b', null, r.made ? `made${r.tricks > r.need ? ' +' + (r.tricks - r.need) : ''}` : `down ${r.need - r.tricks}`), '.'));
      root.append(h('div', { class: 'br-meta' }, ...v.order.map((id, i) => h('span', null, name(id) + ' ', h('b', null, (r.gain[i] > 0 ? '+' : '') + r.gain[i])))));
    }
    if (v.phase === 'handEnd') root.append(h('button', { class: 'big', onclick: () => ctx.send({ type: 'next' }) }, r.passedOut ? 'Deal again' : 'Next deal'));
  }
  return root;
};
