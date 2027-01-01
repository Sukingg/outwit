// Bridge screen: score and contract up top, then the bidding box, or the table, the dummy and your hand grouped by suit.
GameUI['bridge'] = (v, ctx) => {
  const root = h('div');
  const SYM = { C: '♣', D: '♦', H: '♥', S: '♠', N: 'NT' }, RED = s => s === '♥' || s === '♦';
  const STRAINS = ['C', 'D', 'H', 'S', 'N'];
  const call = c => (c === 'P' ? 'Pass' : c === 'X' ? 'Dbl' : c === 'XX' ? 'Rdbl' : c[0] + SYM[c[1]]);
  const bidText = b => `${b.level}${SYM[b.strain]}${['', ' doubled', ' redoubled'][b.dbl || 0]}`;
  const teamName = t => v.teams[t].map(ctx.nameOf).join(' & ');
  const myTeam = v.seat >= 0 ? v.seat % 2 : -1;
  const same = (a, b) => a.r === b.r && a.s === b.s;

  if (v.phase === 'over' && v.winners) {
    const tie = v.winners.length === 4;
    root.append(UI.banner(tie ? 'A tie! Both partnerships share the win.' : v.winners.includes(ctx.me) ? 'Your partnership wins!' : `${v.winners.map(ctx.nameOf).join(' & ')} win!`, 'win'));
  }
  root.append(h('div', { class: 'status' }, v.phase === 'over' ? 'Game over' : `Deal ${v.deal} of ${v.deals} · Dealer ${ctx.nameOf(v.dealer)}`));
  root.append(UI.scoreboard([0, 1].map(t => ({ name: teamName(t) + (t === myTeam ? ' (you)' : ''), value: v.total[t], highlight: t === myTeam,
    note: v.contract ? `${v.tricks[t]} tricks` : '' }))));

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
    root.append(h('div', { class: 'br-auction' }, ...v.order.map((id, i) => h('b', null, (id === ctx.me ? 'You' : ctx.nameOf(id)) + (i % 2 === myTeam && id !== ctx.me ? ' (partner)' : ''))), ...cells));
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
  if (c) {
    root.append(h('div', { class: 'br-meta' },
      h('span', null, 'Contract ', h('b', null, bidText(c))),
      h('span', null, 'Declarer ', h('b', null, ctx.nameOf(c.declarer))),
      h('span', null, 'Dummy ', h('b', null, ctx.nameOf(c.dummy))),
      h('span', null, 'Declarer tricks ', h('b', null, `${v.tricks[v.order.indexOf(c.declarer) % 2]} of ${c.level + 6}`))));
  }
  if (v.phase === 'play') {
    const mineToPlay = v.actor === ctx.me;
    const forDummy = mineToPlay && v.turn === c.dummy;
    root.append(h('div', { class: 'status' }, mineToPlay ? (forDummy ? `Your turn: play a card from the dummy (${ctx.nameOf(c.dummy)})` : 'Your turn: play a card')
      : v.turn === c.dummy ? `${ctx.nameOf(c.declarer)} is playing the dummy` : `${ctx.nameOf(v.turn)} is playing`));
    root.append(h('div', { class: 'br-table' }, v.trick.length ? v.trick.map(p => h('div', { class: 'br-play' }, UI.card(p.card), h('b', null, p.id === ctx.me ? 'You' : ctx.nameOf(p.id))))
      : h('span', { class: 'muted' }, v.lastTrick ? `Last trick won by ${ctx.nameOf(v.lastTrick.winner)}` : `${ctx.nameOf(v.turn)} leads`)));
    if (v.dummy && ctx.me !== c.dummy) root.append(h('div', { class: 'br-dummy' }, h('h3', null, `Dummy: ${ctx.nameOf(c.dummy)}`), suits(v.dummy, v.legal || [], forDummy)));
    if (v.hand) root.append(h('h3', null, ctx.me === c.dummy ? 'Your hand (you are the dummy)' : 'Your hand'), suits(v.hand, v.legal || [], mineToPlay && !forDummy));
    if (!v.hand) root.append(h('p', { class: 'muted' }, 'Watching this hand.'));
  }
  if (v.result) {
    const r = v.result;
    if (r.passedOut) root.append(h('p', null, 'Everyone passed. The cards are dealt again.'));
    else root.append(h('p', null, `${ctx.nameOf(r.declarer)} bid ${bidText({ level: r.level, strain: r.strain, dbl: r.dbl })} and took ${r.tricks} tricks: `,
      h('b', null, r.made ? `made${r.tricks > r.need ? ' +' + (r.tricks - r.need) : ''}` : `down ${r.need - r.tricks}`), `. ${teamName(r.gain[0] ? 0 : 1)} score ${r.gain[0] || r.gain[1]}.`));
    if (v.phase === 'handEnd') root.append(h('button', { class: 'big', onclick: () => ctx.send({ type: 'next' }) }, r.passedOut ? 'Deal again' : 'Next deal'));
  }
  return root;
};
