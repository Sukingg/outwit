GameUI['jewel-market'] = (v, ctx) => {
  const L = ctx.local;
  const root = h('div', { class: 'sp' });
  const GEMS = ['w', 'u', 'g', 'r', 'k'];
  const NAME = { w: 'Diamond', u: 'Sapphire', g: 'Emerald', r: 'Ruby', k: 'Onyx', o: 'Gold' };
  const me = v.players.find(p => p.id === ctx.me);
  const myTurn = v.turn === ctx.me && v.phase === 'turn';
  const discarding = v.turn === ctx.me && v.phase === 'discard';
  const key = v.turn + ':' + v.phase;
  if (L.key !== key) { L.key = key; L.take = []; L.card = null; }

  const gem = (g, n, attrs = {}) => h(attrs.onclick ? 'button' : 'span', { ...attrs, class: 'gem ' + g + (attrs.class || ''), title: NAME[g], 'aria-label': `${NAME[g]} ${n}` }, n);
  const costs = cost => h('span', { class: 'sp-cost' }, Object.entries(cost).map(([g, n]) => gem(g, n)));
  const card = c => {
    if (!c) return h('div', { class: 'sp-card empty' });
    if (c.secret) return h('div', { class: 'sp-card empty' }, 'Hidden');
    return h('button', { class: 'sp-card' + (L.card === c.id ? ' on' : '') + (v.affordable.includes(c.id) ? ' can' : ''), onclick: () => { L.card = L.card === c.id ? null : c.id; L.take = []; ctx.rerender(); } },
      h('span', { class: 'sp-top' }, h('b', null, c.points || ''), gem(c.gem, '')), costs(c.cost));
  };

  if (v.winners) root.append(UI.banner(`${v.winners.map(ctx.nameOf).join(' and ')} ${v.winners.length > 1 ? 'share the win' : 'wins'}!`, 'win'));
  else root.append(UI.banner(discarding ? 'More than 10 tokens: tap one of yours to return it.' : v.turn === ctx.me ? 'Your turn: take gems, or tap a card.' : `${ctx.nameOf(v.turn)}'s turn.`, v.turn === ctx.me ? 'win' : ''));
  if (v.finalRound && !v.winners) root.append(h('p', { class: 'muted' }, 'Final round: someone reached 15.'));

  root.append(h('div', { class: 'status' }, 'Patrons (3 points each)'), h('div', { class: 'sp-nobles' }, v.nobles.map(n => h('div', { class: 'sp-noble' }, h('b', null, '♛ 3'), costs(n)))));
  for (const t of [2, 1, 0]) root.append(h('div', { class: 'sp-row' }, v.market[t].map(card),
    h('button', { class: 'sp-deck', disabled: !myTurn || !v.left[t] || me.reserved.length >= 3, onclick: () => ctx.send({ type: 'reserve', deck: t }), title: 'Reserve the top card' }, '•'.repeat(t + 1), h('small', null, `${v.left[t]} left`), h('small', null, 'reserve'))));

  const toggle = g => { // up to 3 different, or tap one colour twice for two
    const t = L.take;
    if (t.length === 1 && t[0] === g && v.bank[g] >= 4) L.take = [g, g];
    else if (t.includes(g)) L.take = t.filter(x => x !== g);
    else L.take = [...(t.length === 2 && t[0] === t[1] ? [] : t), g].slice(-3);
    L.card = null; ctx.rerender();
  };
  root.append(h('div', { class: 'sp-bank' }, GEMS.map(g => gem(g, v.bank[g], myTurn && v.bank[g] ? { onclick: () => toggle(g), class: L.take.includes(g) ? ' on' : '' } : {})), gem('o', v.bank.o)));

  if (myTurn) {
    const act = h('div', { class: 'row' });
    if (L.take.length) act.append(h('button', { class: 'big', onclick: () => ctx.send({ type: 'take', gems: L.take }) }, `Take ${L.take.map(g => NAME[g]).join(', ')}`));
    if (L.card) {
      const reservedAlready = me.reserved.some(c => c.id === L.card);
      act.append(h('button', { class: 'big', disabled: !v.affordable.includes(L.card), onclick: () => ctx.send({ type: 'buy', card: L.card }) }, v.affordable.includes(L.card) ? 'Buy card' : 'Can’t afford yet'));
      if (!reservedAlready) act.append(h('button', { class: 'ghost', disabled: me.reserved.length >= 3, onclick: () => ctx.send({ type: 'reserve', card: L.card }) }, 'Reserve'));
    }
    if (!L.take.length && !L.card) act.append(h('button', { class: 'link', onclick: () => confirmDialog('Skip your turn?', 'You take nothing this turn.', 'Skip', () => ctx.send({ type: 'pass' })) }, 'Skip turn'));
    root.append(act);
  }

  for (const p of v.players.slice().sort((a, b) => (b.id === ctx.me) - (a.id === ctx.me))) {
    const mine = p.id === ctx.me;
    root.append(h('div', { class: 'sp-seat' + (p.id === v.turn ? ' turn' : '') },
      h('b', null, `${ctx.nameOf(p.id)}${mine ? ' (you)' : ''} · ${p.points} pts · ${p.cards} cards${p.nobles ? ` · ${p.nobles} patron${p.nobles > 1 ? 's' : ''}` : ''}`),
      h('div', { class: 'sp-holdings' }, [...GEMS, 'o'].map(g => h('span', { class: 'sp-stack' },
        gem(g, p.tokens[g], mine && discarding && p.tokens[g] ? { onclick: () => ctx.send({ type: 'discard', gem: g }) } : {}),
        h('small', null, g === 'o' ? 'gold' : `+${p.bonus[g]}`)))),
      p.reserved.length ? h('div', null, h('small', { class: 'muted' }, 'Reserved'), h('div', { class: 'sp-row' }, p.reserved.map(c => (mine ? card(c) : c.secret ? card(c) : h('div', { class: 'sp-card' }, h('span', { class: 'sp-top' }, h('b', null, c.points || ''), gem(c.gem, '')), costs(c.cost)))))) : null));
  }
  return root;
};
