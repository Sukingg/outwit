// Dice Limit screen: limit die + pot up top, a seat per player, your hand and controls below.
GameUI['dice-limit'] = (v, ctx) => {
  const L = ctx.local;
  const root = h('div', { class: 'hs' });
  const ncard = (n, cls = '') => h('div', { class: 'pcard ' + (n < 0 ? 'neg ' : '') + cls }, h('span', { class: 'rk' }, n < 0 ? '−1' : n));
  const back = () => UI.card(null, { cls: 'sm' });

  if (v.phase === 'over') {
    const s = v.standings;
    root.append(UI.banner(s[0].id === ctx.me ? 'You win! Last player standing.' : `${ctx.nameOf(s[0].id)} wins! Last player standing.`, s[0].id === ctx.me ? 'win' : ''));
    if (v.result && v.result.hands) root.append(seats());
    root.append(UI.scoreboard(s.map((x, i) => ({ name: `${i + 1}. ${ctx.nameOf(x.id)}`, value: x.chips + ' chips', highlight: x.id === ctx.me }))));
    return root;
  }

  const live = v.phase === 'show' || v.phase === 'bet' || v.phase === 'draw';
  const stage = { show: 'Show a card', bet: v.bet && v.bet.street === 2 ? 'Final betting' : 'Betting', draw: 'Hit or stay', result: 'Showdown' }[v.phase];
  root.append(h('div', { class: 'hs-top' },
    h('div', { class: 'hs-die' }, h('small', null, 'Limit'), h('b', null, v.limit)),
    h('div', { class: 'hs-info' },
      h('div', { class: 'status' }, `Round ${v.round} · ${stage}`, live ? [' · ', UI.countdown(v.deadline)] : null),
      h('div', { class: 'hs-meta' }, h('span', null, 'Pot ', h('b', null, v.pot)), h('span', null, 'Ante ', h('b', null, v.ante)), h('span', null, 'Deck ', h('b', null, v.deckLeft))))));

  function seats() {
    const res = v.result;
    return h('div', { class: 'hs-seats' }, v.players.filter(p => !p.out || (res && res.out.includes(p.id))).map(p => {
      const sv = p.view;
      const hd = res && res.hands && res.hands[p.id];
      const win = res && res.winners.includes(p.id);
      const tag = !p.in ? (p.chips > 0 || !res ? 'folded' : '') : p.stayed && v.phase === 'draw' ? 'stayed' : '';
      return h('div', { class: 'seat' + (p.id === v.turn ? ' turn' : '') + (!p.in ? ' out' : '') + (win ? ' winner' : '') + (p.id === ctx.me ? ' mine' : '') },
        h('div', { class: 'seat-name' }, ctx.nameOf(p.id), p.id === v.first ? h('span', { class: 'tag' }, '1st') : null, tag ? h('span', { class: 'tag soft' }, tag) : null),
        h('div', { class: 'row hs-cards' }, sv && p.in ? [sv.cards.map(n => ncard(n, 'sm')), Array.from({ length: sv.hidden }, back)] : null),
        hd ? h('div', { class: 'small hs-total' + (hd.over ? ' err' : '') }, `Total ${hd.total}`, hd.over ? ` · over by ${hd.total - v.limit}` : '') : null,
        h('div', { class: 'muted small' }, `${p.chips} chips`, p.contrib ? ` · bet ${p.contrib}` : '', res && res.out.includes(p.id) ? ' · out' : ''));
    }));
  }
  root.append(seats());

  // Your hand
  if (v.myCards) {
    const showing = v.phase === 'show' && v.myShow == null;
    const t = v.myTotal, over = t > v.limit;
    root.append(h('div', { class: 'hs-hand' },
      h('label', null, showing ? 'Tap the card everyone will see' : 'Your cards'),
      h('div', { class: 'row' }, v.myCards.map((n, i) => {
        const el = ncard(n, (i === v.myShow ? 'shown ' : '') + (showing ? 'click' : ''));
        if (showing) el.onclick = () => ctx.send({ type: 'show', index: i });
        if (i === v.myShow) el.append(h('span', { class: 'who' }, 'shown'));
        if (i >= 3) el.append(h('span', { class: 'who' }, 'hit'));
        return el;
      })),
      h('div', { class: 'hs-total-big' + (over ? ' err' : t === v.limit ? ' exact' : '') },
        'Total ', h('b', null, t), ' / ', v.limit, over ? ` · over by ${t - v.limit}` : t === v.limit ? ' · exactly on it' : ` · ${v.limit - t} under`)));
  }

  const myTurn = v.turn === ctx.me;
  const act = h('div', { class: 'hs-actions' });
  if (v.phase === 'show') {
    const left = v.players.filter(p => p.in && !p.shown).length;
    if (v.myShow != null) act.append(h('p', { class: 'muted' }, `Waiting for ${left} more to show a card…`));
  }
  if (v.phase === 'bet') {
    if (myTurn) {
      const b = v.bet; const owe = b.current - b.mine;
      const canRaise = b.max > b.current;
      const minTo = b.current + 1;
      const row = h('div', { class: 'row actions' },
        h('button', { class: 'secondary', onclick: () => ctx.send({ type: 'fold' }) }, 'Fold'),
        owe > 0 ? h('button', { onclick: () => ctx.send({ type: 'call' }) }, `Call ${owe}`) : h('button', { onclick: () => ctx.send({ type: 'check' }) }, 'Check'));
      if (canRaise) {
        const inp = h('input', { id: 'hs-raise', type: 'number', min: minTo, max: b.max, value: Math.min(b.max, Math.max(minTo, b.current * 2 || 2)), style: { width: '80px' } });
        row.append(h('span', { class: 'muted' }, b.current ? 'Raise to' : 'Bet'), inp,
          h('button', { onclick: () => ctx.send({ type: 'raise', to: Number(inp.value) }) }, b.current ? 'Raise' : 'Bet'),
          h('small', { class: 'muted' }, `max ${b.max}`));
      }
      act.append(h('p', null, h('b', null, 'Your move.')), row);
    } else act.append(h('p', { class: 'muted' }, `Waiting for ${ctx.nameOf(v.turn)}…`));
  }
  if (v.phase === 'draw') {
    if (myTurn) act.append(h('p', null, h('b', null, 'Hit or stay?'), ' A hit is dealt face up. A −1 can pull you back under.'),
      h('div', { class: 'row actions' },
        h('button', { class: 'big', onclick: () => ctx.send({ type: 'hit' }) }, 'Hit'),
        h('button', { class: 'secondary big', onclick: () => ctx.send({ type: 'stay' }) }, 'Stay')));
    else act.append(h('p', { class: 'muted' }, v.myCards && v.players.find(p => p.id === ctx.me).stayed ? `You stayed. ${ctx.nameOf(v.turn)} is deciding…` : `${ctx.nameOf(v.turn)} is deciding…`));
  }
  if (v.phase === 'result') {
    const r = v.result;
    const who = r.winners.map(id => id === ctx.me ? 'You' : ctx.nameOf(id)).join(' & ');
    act.append(UI.banner(`${who} ${r.winners.length > 1 ? 'split' : r.winners[0] === ctx.me ? 'win' : 'wins'} ${r.won} chips` + (r.note ? ` (${r.note})` : ''), r.winners.includes(ctx.me) ? 'win' : ''));
    if (r.out.length) act.append(h('p', { class: 'muted' }, `${r.out.map(ctx.nameOf).join(' & ')} ${r.out.length > 1 ? 'are' : 'is'} out of chips.`));
    act.append(h('button', { class: 'big', onclick: () => ctx.send({ type: 'next' }) }, 'Next round'));
  }
  root.append(act);
  return root;
};
