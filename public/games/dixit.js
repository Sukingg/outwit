// Dixit screen: big picture cards; tap to select, a button to confirm.
const lift = n => (n <= 84 ? ' lift' : ''); // the old paintings get a little extra colour; the drawings don't need it
const pic = n => `/dixit/${n}.jpg?v=2`; // browsers keep pictures for a week: bump v whenever a card's file changes
GameUI['dixit'] = (v, ctx) => {
  const L = ctx.local;
  const key = v.round + ':' + v.phase;
  if (L.key !== key) { L.key = key; L.sel = []; }
  const playing = v.order.includes(ctx.me);
  const teller = v.storyteller === ctx.me;
  const tellerName = ctx.nameOf(v.storyteller);

  const picking = playing && (v.phase === 'clue' ? teller : v.phase === 'submit' && !teller && !v.mine.length);
  const voting = playing && v.phase === 'vote' && !teller && v.myVote == null;
  const need = v.phase === 'submit' ? v.each : 1;

  const toggle = card => {
    if (L.sel.includes(card)) L.sel = L.sel.filter(c => c !== card);
    else L.sel = [...L.sel, card].slice(-need);
    ctx.rerender();
  };
  const zoom = card => {
    const bg = modal(h('img', { class: 'dx-big' + lift(card), src: pic(card), alt: 'Picture card' }), h('div', { class: 'row' }, h('button', { onclick: () => bg.remove() }, 'Close')));
  };
  // A card: the picture selects (or enlarges, when there is nothing to choose); the corner button always enlarges.
  const card = (n, { pick, label, note, cls } = {}) => h('figure', { class: 'dx-card ' + (L.sel.includes(n) ? 'selected ' : '') + (cls || '') },
    h('button', { class: 'dx-pic', 'aria-label': pick ? 'Select this picture' : 'Enlarge picture', 'aria-pressed': pick ? String(L.sel.includes(n)) : null, onclick: () => (pick ? toggle(n) : zoom(n)) },
      h('img', { class: lift(n).trim(), src: pic(n), alt: label || 'Picture card', loading: 'lazy' })),
    h('button', { class: 'dx-zoom', 'aria-label': 'Enlarge picture', onclick: () => zoom(n) }, '⤢'),
    note ? h('figcaption', null, note) : null);

  const names = ids => ids.map(ctx.nameOf).join(', ');
  const waiting = v.waiting.length ? `Waiting for ${names(v.waiting)}.` : '';
  const banner = {
    clue: teller ? 'You’re the storyteller. Pick a card and give a clue.' : `${tellerName} is thinking of a clue…`,
    submit: picking ? (v.each === 1 ? 'Add the card that fits the clue best.' : 'Add the two cards that fit the clue best.') : waiting,
    vote: voting ? `Which card is ${tellerName}’s?` : waiting,
    reveal: v.gained ? (v.gained[v.storyteller] ? `Some found ${tellerName}’s card.` : `Everyone or no one found ${tellerName}’s card.`) : '',
    over: `${names(v.winners)} ${v.winners.length > 1 ? 'win' : 'wins'}!`,
  }[v.phase];

  const root = h('div', { class: 'dx' }, UI.banner(banner, picking || voting || v.phase === 'over' ? 'win' : ''),
    v.clue ? h('p', { class: 'dx-clue' }, `“${v.clue}”`) : null);

  if (v.table.length) {
    root.append(h('div', { class: 'dx-grid' }, v.table.map(t => {
      const own = v.mine.includes(t.card);
      if (t.owner == null) return card(t.card, { pick: voting && !own, note: own ? 'Yours' : v.myVote === t.card ? 'Your vote' : null, cls: v.myVote === t.card ? 'voted' : '' });
      const answer = t.owner === v.storyteller;
      return card(t.card, { cls: answer ? 'answer' : '', note: [h('b', null, (answer ? '★ ' : '') + ctx.nameOf(t.owner)), t.voters.length ? h('span', null, ' ← ' + names(t.voters)) : null] });
    })));
  }
  if (voting) root.append(h('div', { class: 'row dx-act' }, h('button', { class: 'big', disabled: !L.sel.length, onclick: () => ctx.send({ type: 'vote', card: L.sel[0] }) }, L.sel.length ? 'Vote for this card' : 'Tap a card')));
  if (v.phase === 'reveal' && playing) root.append(h('div', { class: 'row dx-act' }, h('button', { class: 'big', onclick: () => ctx.send({ type: 'next' }) }, 'Next round')));

  if (playing && v.hand.length && (v.phase === 'clue' || v.phase === 'submit')) {
    root.append(h('div', { class: 'status' }, 'Your hand'), h('div', { class: 'dx-grid' }, v.hand.map(n => card(n, { pick: picking }))));
  }
  if (picking && v.phase === 'clue') {
    const input = h('input', { id: 'dx-clue', maxlength: 100, placeholder: 'Your clue', autocomplete: 'off' });
    root.append(h('div', { class: 'row dx-act' }, input, h('button', { class: 'big', onclick: () => {
      if (!L.sel.length) return toast('Pick a card first');
      if (!input.value.trim()) return toast('Type a clue');
      ctx.send({ type: 'clue', card: L.sel[0], text: input.value });
    } }, 'Give clue')));
  } else if (picking) {
    root.append(h('div', { class: 'row dx-act' }, h('button', { class: 'big', disabled: L.sel.length !== need, onclick: () => ctx.send({ type: 'submit', cards: L.sel }) },
      need === 1 ? 'Add this card' : `Add these cards (${L.sel.length}/2)`)));
  }
  root.append(h('div', { class: 'status' }, `Scores · first to ${v.goal}`),
    h('div', { class: 'dx-scores' }, v.order.slice().sort((a, b) => v.scores[b] - v.scores[a]).map(id => h('div', { class: 'dx-score' },
      h('span', null, ctx.nameOf(id) + (id === ctx.me ? ' (you)' : ''), id === v.storyteller && v.phase !== 'over' ? ' · storyteller' : ''),
      h('span', null, v.gained && v.gained[id] ? h('small', null, `+${v.gained[id]} `) : null, h('b', null, String(v.scores[id])))))));
  return root;
};
