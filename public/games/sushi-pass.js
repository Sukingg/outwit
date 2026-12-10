GameUI['sushi-pass'] = (v, ctx) => {
  const L = ctx.local;
  const root = h('div', { class: 'sg' });
  const INFO = {
    tempura: ['🍤', 'Tempura', '2 = 5'], sashimi: ['🐟', 'Sashimi', '3 = 10'], dumpling: ['🥟', 'Dumpling', '1 3 6 10 15'],
    maki1: ['🍙', 'Maki ×1', 'most 6 / 3'], maki2: ['🍙', 'Maki ×2', 'most 6 / 3'], maki3: ['🍙', 'Maki ×3', 'most 6 / 3'],
    egg: ['🍳', 'Egg nigiri', '1'], salmon: ['🍣', 'Salmon nigiri', '2'], squid: ['🦑', 'Squid nigiri', '3'],
    pudding: ['🍮', 'Pudding', 'end game'], wasabi: ['🟢', 'Wasabi', 'next nigiri ×3'], chopsticks: ['🥢', 'Chopsticks', 'take 2 later'],
  };
  const key = v.round + ':' + (v.hand ? v.hand.length : 0) + ':' + (v.hand || []).join();
  if (L.key !== key) { L.key = key; L.sel = []; }
  const canTwo = !!(v.table[ctx.me] && v.table[ctx.me].includes('chopsticks'));

  root.append(h('div', { class: 'status' }, v.phase === 'over' ? 'Game over' : `Round ${v.round} of ${v.rounds}`));
  if (v.winners) root.append(UI.banner(`${v.winners.map(ctx.nameOf).join(' and ')} ${v.winners.length > 1 ? 'share the win' : 'wins'}!`, 'win'));
  if (v.phase === 'roundEnd' || v.phase === 'over') root.append(h('p', { class: 'muted' }, `Round ${v.last.round}: ` + v.order.map(id => `${ctx.nameOf(id)} +${v.last.points[id]}`).join(', '),
    v.last.pudding ? ` · Pudding: ` + v.order.map(id => `${ctx.nameOf(id)} ${v.last.pudding[id] >= 0 ? '+' : ''}${v.last.pudding[id]}`).join(', ') : ''));
  if (v.phase === 'roundEnd') root.append(h('button', { class: 'big', onclick: () => ctx.send({ type: 'next' }) }, 'Next round'));

  const face = (c, attrs) => h('button', { ...attrs, class: 'sg-card' + (attrs.class || '') }, h('span', { class: 'sg-pic' }, INFO[c][0]), h('b', null, INFO[c][1]), h('small', null, INFO[c][2]));
  if (v.phase === 'pick' && v.hand) {
    const waiting = !!v.myPick;
    root.append(h('h3', null, waiting ? `Waiting for ${v.order.length - v.picked.length} more…` : `Your hand: pick ${canTwo ? 'one, or two with chopsticks' : 'one card'}`));
    root.append(h('div', { class: 'sg-hand' }, v.hand.map((c, i) => face(c, {
      class: (waiting ? v.myPick : L.sel).includes(i) ? ' on' : '', disabled: waiting,
      onclick: () => { L.sel = L.sel.includes(i) ? L.sel.filter(x => x !== i) : [...L.sel, i].slice(canTwo ? -2 : -1); ctx.rerender(); } }))));
    if (!waiting) root.append(h('button', { class: 'big', disabled: !L.sel.length, onclick: () => ctx.send({ type: 'pick', cards: L.sel }) }, L.sel.length === 2 ? 'Take both' : 'Take it'));
  }

  root.append(v.order.map(id => h('div', { class: 'sg-seat' },
    h('b', null, `${ctx.nameOf(id)}${id === ctx.me ? ' (you)' : ''} · ${v.score[id]} pts · ${v.pudding[id]} 🍮`, v.phase === 'pick' && v.picked.includes(id) ? ' · picked' : ''),
    h('div', { class: 'sg-plate' }, v.table[id].length ? v.table[id].map(c => h('span', { title: INFO[c][1] }, INFO[c][0], c.startsWith('maki') ? h('sup', null, c[4]) : null)) : h('small', { class: 'muted' }, 'empty plate')))).reduce((box, el) => (box.append(el), box), h('div')));
  return root;
};
