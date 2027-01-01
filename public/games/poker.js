// Poker screen: the table with chip stacks, the shared cards, your two cards, and a chip rack you tap to build a raise.
GameUI['poker'] = (v, ctx) => {
  const L = ctx.local;
  const root = h('div', { class: 'pk' });
  const DENOMS = [500, 100, 50, 10, 5, 1];
  const name = id => (id === ctx.me ? 'You' : ctx.nameOf(id));
  const back = () => UI.card(null, { cls: 'sm' });

  // A chip graphic, and a pile of them for an amount, taller for more chips of that value
  const disc = d => h('span', { class: 'pk-chip d' + d }, h('i', null, d >= 100 ? d : d));
  const pile = (amount, cls = '') => {
    let left = amount; const cols = [];
    for (const d of DENOMS) { const n = Math.floor(left / d); left -= n * d; if (n) cols.push([d, n]); }
    if (!cols.length) return h('div', { class: 'pk-pile empty ' + cls }, h('span', { class: 'muted small' }, '0'));
    return h('div', { class: 'pk-pile ' + cls, title: amount + ' chips' }, cols.slice(0, 4).map(([d, n]) => h('div', { class: 'pk-col' },
      Array.from({ length: Math.min(n, 6) }, () => disc(d)), n > 6 ? h('small', null, '×' + n) : null)));
  };

  if (v.phase === 'over' || (v.final && v.phase === 'result' && L.showFinal)) {
    const s = v.standings, top = s.filter(x => x.chips === s[0].chips);
    root.append(UI.banner(top.length > 1 ? `${top.map(x => ctx.nameOf(x.id)).join(' & ')} share the win!` : `${ctx.nameOf(s[0].id)} wins with ${s[0].chips} chips!`, top.some(x => x.id === ctx.me) ? 'win' : ''));
    root.append(UI.scoreboard(s.map((x, i) => ({ name: `${i + 1}. ${ctx.nameOf(x.id)}`, value: x.chips + ' chips', highlight: x.id === ctx.me }))));
    return root;
  }

  const res = v.result;
  const board = res ? res.board : v.board;
  root.append(h('div', { class: 'status' }, `Hand ${v.hand} of ${v.maxHands} · ${res ? 'Showdown' : v.streetName} · Blinds ${v.blinds.sb}/${v.blinds.bb}`));
  root.append(h('div', { class: 'felt pk-felt' },
    h('div', { class: 'cards' }, [0, 1, 2, 3, 4].map(i => board[i] ? UI.card(board[i]) : UI.card(null, { cls: 'ghost' }))),
    h('div', { class: 'pk-pot' }, pile(v.pot, 'big'), h('div', null, h('b', null, v.pot), h('small', { class: 'muted' }, ' in the pot')))));

  root.append(h('div', { class: 'lu-table pk-seats' }, v.players.map(p => {
    const shown = res && res.shown && res.shown[p.id], won = res && res.won[p.id];
    return h('div', { class: 'seat' + (p.id === v.turn ? ' turn' : '') + (!p.in ? ' out' : '') + (won ? ' winner' : '') + (p.id === ctx.me ? ' mine' : '') },
      h('div', { class: 'seat-name' }, ctx.nameOf(p.id), p.id === v.dealer ? h('span', { class: 'tag' }, 'D') : null,
        p.id === v.blinds.small ? h('span', { class: 'tag' }, 'SB') : p.id === v.blinds.big ? h('span', { class: 'tag' }, 'BB') : null),
      h('div', { class: 'row' }, shown ? shown.hole.map(c => UI.card(c, { cls: 'sm' })) : p.in ? [back(), back()] : h('span', { class: 'muted' }, p.dealt ? 'folded' : 'out')),
      shown ? h('div', { class: 'small' }, shown.label) : null,
      won ? h('div', { class: 'small', style: { color: 'var(--gold)' } }, `+${won}`) : null,
      h('div', { class: 'pk-stack' }, pile(p.chips), h('small', { class: 'muted' }, p.allIn ? 'all in' : `${p.chips}`)),
      p.bet && !res ? h('div', { class: 'pk-bet' }, pile(p.bet, 'sm'), h('small', null, `bet ${p.bet}`)) : null);
  })));

  if (v.myHole) root.append(h('div', { class: 'hand' }, h('label', null, 'Your cards'),
    h('div', { class: 'row' }, v.myHole.map(c => UI.card(c)), v.myBest && v.phase === 'bet' ? h('span', { style: { marginLeft: '10px' } }, 'You have: ', h('b', null, v.myBest)) : null)));

  if (v.phase === 'bet') {
    const c = v.can;
    if (c) {
      // the chip rack: tap chips to build "raise to"
      L.to = Math.min(c.max, Math.max(L.to || 0, c.min));
      const set = n => { L.to = Math.max(c.min > c.max ? c.max : c.min, Math.min(c.max, n)); ctx.rerender(); };
      const box = h('div', { class: 'row actions' }, h('button', { class: 'secondary', onclick: () => { L.to = 0; ctx.send({ type: 'fold' }); } }, 'Fold'),
        c.toCall > 0 ? h('button', { onclick: () => { L.to = 0; ctx.send({ type: 'call' }); } }, c.toCall >= c.chips ? `Call all in (${c.chips})` : `Call ${c.toCall}`)
          : h('button', { onclick: () => { L.to = 0; ctx.send({ type: 'check' }); } }, 'Check'));
      root.append(h('p', null, h('b', null, 'Your move.'), c.toCall > 0 ? ` ${c.toCall} to call.` : ' Nothing to call.'), box);
      if (c.canRaise) {
        const rack = h('div', { class: 'pk-rack' }, [10, 50, 100, 500].filter(d => d <= c.max).map(d =>
          h('button', { class: 'pk-btn', 'aria-label': `Add ${d}`, onclick: () => set(L.to + d) }, disc(d))));
        root.append(h('div', { class: 'pk-raise' },
          h('div', { class: 'pk-amount' }, pile(L.to, 'big'), h('div', null, h('small', { class: 'muted' }, c.current ? 'Raise to' : 'Bet'), h('b', null, L.to))),
          rack,
          h('div', { class: 'row actions' },
            h('button', { class: 'secondary', onclick: () => set(c.min) }, 'Min'),
            h('button', { class: 'secondary', onclick: () => set(c.current + c.toCall + Math.floor(v.pot / 2)) }, '½ pot'),
            h('button', { class: 'secondary', onclick: () => set(c.current + c.toCall + v.pot) }, 'Pot'),
            h('button', { class: 'secondary', onclick: () => set(c.max) }, 'All in')),
          h('button', { class: 'big', disabled: L.to < c.min && L.to !== c.max, onclick: () => { const to = L.to; L.to = 0; ctx.send({ type: 'raise', to }); } },
            L.to >= c.max ? `All in (${c.max})` : `${c.current ? 'Raise' : 'Bet'} to ${L.to}`)));
      }
    } else root.append(h('p', { class: 'muted' }, v.turn ? `Waiting for ${ctx.nameOf(v.turn)}…` : ''));
  }

  if (v.phase === 'result') {
    const won = Object.entries(res.won).filter(([, n]) => n > 0);
    const txt = won.map(([id, n]) => `${name(id)} ${id === ctx.me ? 'win' : 'wins'} ${n}`).join(', ') + (res.note ? ` (${res.note})` : '');
    root.append(UI.banner(txt, res.won[ctx.me] ? 'win' : ''));
    if (v.final) root.append(h('button', { class: 'big', onclick: () => { L.showFinal = true; ctx.rerender(); } }, 'Final standings'));
    else root.append(h('button', { class: 'big', onclick: () => ctx.send({ type: 'next' }) }, 'Next hand'));
  } else L.showFinal = false;
  return root;
};
