GameUI['circus-lineup'] = (v, ctx) => {
  const L = ctx.local;
  const root = h('div');
  const mine = v.players.find(p => p.id === ctx.me);
  const myTurn = v.phase === 'play' && v.turn === ctx.me;
  const key = v.round + ':' + v.phase + ':' + v.turn;
  if (L.key !== key) { L.key = key; L.sel = null; L.scout = null; L.both = false; }

  const card = (c, attrs = {}) => h(attrs.onclick ? 'button' : 'div', { ...attrs, class: 'sc-card' + (attrs.class || '') }, h('b', null, c[0]), h('small', null, c[1]));
  if (v.winners) root.append(UI.banner(`${v.winners.map(ctx.nameOf).join(' and ')} ${v.winners.length > 1 ? 'share the win' : 'wins'}!`, 'win'));
  root.append(h('div', { class: 'status' }, v.phase === 'over' ? 'Game over' : `Round ${v.round} of ${v.rounds}`));
  if (v.phase === 'roundEnd' || v.phase === 'over') root.append(h('p', { class: 'muted' }, `${ctx.nameOf(v.last.ender)} ended round ${v.last.round}. ` + v.order.map(id => `${ctx.nameOf(id)} ${v.last.points[id] >= 0 ? '+' : ''}${v.last.points[id]}`).join(', ')));
  if (v.phase === 'roundEnd') root.append(h('button', { class: 'big', onclick: () => ctx.send({ type: 'next' }) }, 'Next round'));

  root.append(UI.scoreboard(v.players.map(p => ({ name: ctx.nameOf(p.id) + (p.id === ctx.me ? ' (you)' : ''), value: p.total,
    highlight: v.phase === 'play' && p.id === v.turn, note: `${p.cards} cards · +${p.taken + p.tokens} this round${p.usedBoth ? ' · used Recruit & Perform' : ''}` }))));

  if (v.phase === 'play') {
    root.append(h('h3', null, v.active && v.active.length ? `On the table (${ctx.nameOf(v.owner)})` : 'The table is empty'));
    root.append(h('div', { class: 'sc-row' }, (v.active || []).map(c => card(c))));
  }
  if (!v.hand || v.phase === 'roundEnd' || v.phase === 'over') return root;

  if (v.phase === 'ready') {
    const done = v.ready.includes(ctx.me);
    root.append(h('h3', null, done ? 'Waiting for the others…' : 'Keep this hand, or flip it all?'), h('div', { class: 'sc-row' }, v.hand.map(c => card(c))));
    if (!done) root.append(h('div', { class: 'row' },
      h('button', { class: 'big', onclick: () => ctx.send({ type: 'ready', flip: false }) }, 'Keep'),
      h('button', { class: 'big', onclick: () => ctx.send({ type: 'ready', flip: true }) }, 'Flip the hand')));
    return root;
  }

  // The hand as it would be after the scout being planned
  let hand = v.hand;
  if (L.scout && L.scout.at != null) {
    let c = L.scout.end === 'left' ? v.active[0] : v.active[v.active.length - 1];
    if (L.scout.flip) c = [c[1], c[0]];
    hand = v.hand.slice(); hand.splice(L.scout.at, 0, c);
  }
  const placing = L.scout && L.scout.at == null;
  const choosing = myTurn && (!L.scout || L.both);
  const tap = i => { // tap one card, then another to take everything between
    const s = L.sel;
    if (!s || s[0] !== s[1]) L.sel = [i, i];
    else if (s[0] === i) L.sel = null;
    else L.sel = [Math.min(s[0], i), Math.max(s[0], i)];
    ctx.rerender();
  };
  root.append(h('h3', null, !myTurn ? 'Your hand' : placing ? 'Tap where the card goes' : L.both ? 'Now perform: tap the first and last card' : 'Your hand: tap the first and last card to perform'));
  const row = h('div', { class: 'sc-row' });
  const slot = i => h('button', { class: 'sc-slot', 'aria-label': 'Insert here', onclick: () => { L.scout.at = i; ctx.rerender(); } }, '+');
  hand.forEach((c, i) => {
    if (placing) row.append(slot(i));
    const on = L.sel && i >= L.sel[0] && i <= L.sel[1];
    const added = L.scout && L.scout.at === i;
    row.append(card(c, { class: (on ? ' on' : '') + (added ? ' added' : ''), ...(choosing ? { onclick: () => tap(i) } : {}) }));
  });
  if (placing) row.append(slot(hand.length));
  root.append(row);
  if (!myTurn) return root;

  const act = h('div', { class: 'row' });
  const showing = L.sel ? { from: L.sel[0], count: L.sel[1] - L.sel[0] + 1 } : null;
  const cancel = h('button', { class: 'ghost', onclick: () => { L.scout = null; L.both = false; L.sel = null; ctx.rerender(); } }, 'Cancel');
  if (!L.scout) {
    act.append(h('button', { class: 'big', disabled: !showing, onclick: () => ctx.send({ type: 'show', ...showing }) }, 'Perform'));
    if (v.active && v.active.length) {
      const take = end => { const c = end === 'left' ? v.active[0] : v.active[v.active.length - 1];
        return [false, true].map(f => h('button', { class: 'secondary', onclick: () => { L.scout = { end, flip: f, at: null }; L.sel = null; ctx.rerender(); } }, `Recruit ${end} as ${f ? c[1] : c[0]}`)); };
      act.append(...take('left'), ...(v.active.length > 1 ? take('right') : []));
    }
  } else if (placing) act.append(cancel);
  else if (!L.both) {
    act.append(h('button', { class: 'big', onclick: () => ctx.send({ type: 'scout', ...L.scout }) }, 'Just recruit'));
    if (!mine.usedBoth) act.append(h('button', { class: 'big', onclick: () => { L.both = true; ctx.rerender(); } }, 'Recruit & Perform'));
    act.append(cancel);
  }
  else act.append(h('button', { class: 'big', disabled: !showing, onclick: () => ctx.send({ type: 'scoutShow', ...L.scout, ...showing }) }, 'Recruit & Perform'), cancel);
  root.append(act);
  return root;
};
