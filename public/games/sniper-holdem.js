GameUI['sniper-holdem'] = (v, ctx) => {
  const L = ctx.local;
  const root = h('div', { class: 'sh' });
  const ncard = (n, cls = '') => h('div', { class: 'pcard ' + cls }, h('span', { class: 'rk' }, n));
  const back = () => UI.card(null, { cls: 'sm' });

  if (v.phase === 'over' || (v.final && v.phase === 'result' && L.showFinal)) {
    const s = v.standings;
    root.append(UI.banner(`${ctx.nameOf(s[0].id)} wins with ${s[0].chips} chips!`, 'win'));
    root.append(UI.scoreboard(s.map((x, i) => ({ name: `${i + 1}. ${ctx.nameOf(x.id)}`, value: x.chips + ' chips', highlight: x.id === ctx.me }))));
    return root;
  }

  root.append(h('div', { class: 'status' }, `Hand ${v.hand} of ${v.maxHands} · Pot `, h('b', { style: { color: 'var(--gold)' } }, v.pot),
    v.carry ? ` (carry-over ${v.carry})` : ''));

  root.append(h('div', { class: 'felt' },
    h('label', null, 'Shared cards'),
    h('div', { class: 'cards' }, [0, 1, 2, 3].map(i => v.board[i] != null ? ncard(v.board[i]) : UI.card(null)))));

  const res = v.result;
  root.append(h('div', { class: 'lu-table' }, v.players.map(p => {
    const hd = res && res.hands && res.hands[p.id];
    const hole = res && res.hole && res.hole[p.id];
    return h('div', { class: 'seat' + (p.id === v.turn ? ' turn' : '') + (!p.in ? ' out' : '') + (res && res.winners.includes(p.id) ? ' winner' : '') + (p.id === ctx.me ? ' mine' : '') },
      h('div', { class: 'seat-name' }, ctx.nameOf(p.id), p.id === v.dealer ? h('span', { class: 'tag' }, 'D') : null),
      h('div', { class: 'row' }, hole ? hole.map(n => ncard(n, 'sm')) : p.in ? [back(), back()] : h('span', { class: 'muted' }, p.chips > 0 ? 'folded' : 'out')),
      hd ? h('div', { class: 'small' + (hd.sniped ? ' err' : '') }, hd.label, hd.sniped ? ' · sniped' : '') : null,
      h('div', { class: 'muted small' }, `${p.chips} chips`, v.bet && p.contrib ? ` · bet ${p.contrib}` : ''));
  })));

  if (v.snipes.length) root.append(h('div', { class: 'snipes' }, h('label', null, 'Snipes'),
    v.snipes.map(s => h('div', null, h('b', null, ctx.nameOf(s.by)), s.pass ? h('span', { class: 'muted' }, ' passed') : [' sniped ', h('b', null, s.label)]))));

  if (v.myHole) root.append(h('div', { class: 'hand' }, h('label', null, 'Your cards'),
    h('div', { class: 'row' }, v.myHole.map(n => ncard(n)), v.myBest ? h('span', { style: { marginLeft: '10px' } }, 'Best hand: ', h('b', null, v.myBest)) : null)));

  const myTurn = v.turn === ctx.me;
  if (v.phase === 'bet') {
    if (myTurn) {
      const b = v.bet; const owe = b.current - b.mine;
      const canRaise = b.max > b.current;
      const minTo = b.current + 1;
      const box = h('div', { class: 'row actions' },
        h('button', { class: 'secondary', onclick: () => ctx.send({ type: 'fold' }) }, 'Fold'),
        owe > 0 ? h('button', { onclick: () => ctx.send({ type: 'call' }) }, `Call ${owe}`) : h('button', { onclick: () => ctx.send({ type: 'check' }) }, 'Check'));
      if (canRaise) {
        const inp = h('input', { id: 'sh-raise', type: 'number', min: minTo, max: b.max, value: Math.min(b.max, Math.max(minTo, b.current * 2 || 2)), style: { width: '80px' } });
        box.append(h('span', { class: 'muted' }, b.current ? 'Raise to' : 'Bet'), inp,
          h('button', { onclick: () => ctx.send({ type: 'raise', to: Number(inp.value) }) }, b.current ? 'Raise' : 'Bet'),
          h('small', { class: 'muted' }, `max ${b.max}`));
      }
      root.append(h('p', null, h('b', null, 'Your move.')), box);
    } else root.append(h('p', { class: 'muted' }, `Waiting for ${ctx.nameOf(v.turn)}…`));
  }

  if (v.phase === 'snipe') {
    if (myTurn) {
      L.cat = L.cat ?? 4; L.rank = L.rank ?? 7;
      const catSel = h('select', { onchange: e => { L.cat = +e.target.value; } }, v.cats.map((c, i) => h('option', { value: i, selected: i === L.cat }, c)));
      const rankSel = h('select', { onchange: e => { L.rank = +e.target.value; } }, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(n => h('option', { value: n, selected: n === L.rank }, n)));
      root.append(h('p', null, h('b', null, 'Snipe a hand?'), ' Anyone else holding it is disqualified. Your own hand is safe from your snipe.'),
        h('div', { class: 'row actions' }, catSel, rankSel,
          h('button', { onclick: () => ctx.send({ type: 'snipe', cat: L.cat, rank: L.rank }) }, 'Snipe'),
          h('button', { class: 'secondary', onclick: () => ctx.send({ type: 'pass' }) }, 'Pass')),
        h('small', { class: 'muted' }, 'Key number = the four/three/pair number, the top of a straight, the higher pair, or the top card.'));
    } else root.append(h('p', { class: 'muted' }, `${ctx.nameOf(v.turn)} is choosing a snipe…`));
  }

  if (v.phase === 'result') {
    L.cat = L.rank = undefined;
    const txt = res.winners.length ? `${res.winners.map(ctx.nameOf).join(' & ')} ${res.winners.length > 1 ? 'split' : 'wins'} ${res.won} chips` + (res.note ? ` (${res.note})` : '') : res.note;
    root.append(UI.banner(txt, res.winners.includes(ctx.me) ? 'win' : ''));
    if (v.final) root.append(h('button', { class: 'big', onclick: () => { L.showFinal = true; ctx.rerender(); } }, 'Final standings'));
    else root.append(h('button', { class: 'big', onclick: () => ctx.send({ type: 'next' }) }, 'Next hand'));
  } else L.showFinal = false;
  return root;
};
