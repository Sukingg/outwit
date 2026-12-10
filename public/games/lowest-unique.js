GameUI['lowest-unique'] = (v, ctx) => {
  const L = ctx.local;
  const me = v.me;
  const root = h('div', { class: 'lu' });
  const numCard = (n, opts = {}) => h('button', { class: 'ncard' + (opts.sel ? ' sel' : '') + (opts.dim ? ' dim' : '') + (opts.cls ? ' ' + opts.cls : ''), disabled: opts.disabled, onclick: opts.onclick }, n);

  root.append(h('div', { class: 'status' }, `Round ${Math.min(v.round, v.rounds)} of ${v.rounds}`,
    h('small', { class: 'muted' }, ` · fresh hands every ${v.deckEvery} rounds`)));

  // Table: each player's state
  const table = h('div', { class: 'lu-table' }, v.players.map(p => {
    let body;
    if (v.phase === 'reveal') body = h('span', { class: 'muted' }, p.revealed ? 'revealed ✓' : 'choosing…');
    else if (v.phase === 'play') body = h('span', null, p.pair.map(n => numCard(n, { cls: 'mini', disabled: true })), h('small', { class: 'muted' }, p.played ? ' played ✓' : ' deciding…'));
    else {
      const pl = v.last.plays[p.id];
      body = h('span', null, pl.pair.map(n => numCard(n, { cls: 'mini' + (n === pl.play ? (v.last.winner === p.id ? ' win' : ' played') : ' dim'), disabled: true })));
    }
    return h('div', { class: 'seat' + (p.id === ctx.me ? ' mine' : '') + (v.last && v.last.winner === p.id ? ' winner' : '') },
      h('div', { class: 'seat-name' }, ctx.nameOf(p.id)), body,
      h('div', { class: 'muted small' }, `${p.score} pts · ${p.tokens} wins`));
  }));
  root.append(table);

  if (v.phase === 'over') {
    const top = v.standings[0];
    root.append(UI.banner(`${ctx.nameOf(top.id)} wins with ${top.score} points!`, 'win'));
    root.append(UI.scoreboard(v.standings.map((s, i) => ({ name: `${i + 1}. ${ctx.nameOf(s.id)}`, value: `${s.score} pts`, note: `${s.tokens} tokens`, highlight: s.id === ctx.me }))));
    if (ctx.isHost) root.append(h('p', { class: 'muted' }, 'Use "Back to lobby" to pick another game.'));
    return root;
  }

  if (v.phase === 'result') {
    root.append(UI.banner(v.last.winner ? `${ctx.nameOf(v.last.winner)} wins the round with ${v.last.value}!` : 'No unique number this round. Nobody scores.', v.last.winner === ctx.me ? 'win' : ''));
    root.append(h('button', { class: 'big', onclick: () => ctx.send({ type: 'next' }) }, v.round >= v.rounds ? 'See final results' : 'Next round'));
    return root;
  }

  if (!me) return root;
  const hand = h('div', { class: 'hand' });
  if (v.phase === 'reveal') {
    L.sel = (L.sel || []).filter(n => me.available.includes(n));
    const need = Math.min(2, me.available.length);
    if (me.pair) hand.append(h('p', null, 'You revealed ', me.pair.join(' and '), '. Waiting for others…'));
    else {
      hand.append(h('p', null, `Pick ${need} card${need > 1 ? 's' : ''} to reveal.`));
      hand.append(h('div', { class: 'cards' }, [1, 2, 3, 4, 5, 6, 7, 8].map(n => {
        const has = me.hand.includes(n), locked = n === me.locked;
        return numCard(n, { sel: L.sel.includes(n), dim: !has, cls: locked ? 'locked' : '', disabled: !has || locked,
          onclick: () => { L.sel = L.sel.includes(n) ? L.sel.filter(x => x !== n) : [...L.sel, n].slice(-need); ctx.rerender(); } });
      })));
      if (me.locked) hand.append(h('small', { class: 'muted' }, `${me.locked} is locked this round.`));
      hand.append(h('button', { class: 'big', disabled: L.sel.length !== need, onclick: () => { ctx.send({ type: 'reveal', cards: L.sel }); L.sel = []; } }, 'Reveal'));
    }
  } else if (v.phase === 'play') {
    if (me.play != null) hand.append(h('p', null, `You played ${me.play}. Waiting for others…`));
    else {
      hand.append(h('p', null, 'Everyone has revealed. Secretly play one of your two cards.'));
      hand.append(h('div', { class: 'cards' }, me.pair.map(n => numCard(n, { cls: 'big', onclick: () => ctx.send({ type: 'play', card: n }) }))));
    }
  }
  root.append(hand);
  return root;
};
