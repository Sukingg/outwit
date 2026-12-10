// Blind Grid Poker screen: one glass "table" with the shared cards and your hand on top, the 4x4 grid below.
GameUI['grid-poker'] = (v, ctx) => {
  const L = ctx.local;
  const root = h('div', { class: 'mp' });
  const playing = v.contenders || v.scores.map(s => s.id);
  const inRound = playing.includes(ctx.me);

  // Status line: round, sudden death, timer
  const roundLabel = v.phase === 'over' ? 'Game over'
    : (v.round > v.rounds ? `Extra round ${v.round - v.rounds} · sudden death` : `Round ${v.round} of ${v.rounds}`)
      + (v.phase === 'memorize' ? ' · memorize' : '');
  const timer = v.phase === 'memorize' || v.phase === 'pick' ? [' · ', UI.countdown(v.deadline)] : null;

  // Score chips, the round's winner glowing
  const chips = h('div', { class: 'mp-chips' }, v.scores.map(s => h('div', {
    class: 'mp-chip' + (s.id === ctx.me ? ' me' : '') + (v.result && v.result.winner === s.id ? ' won' : '') + (v.contenders && !v.contenders.includes(s.id) ? ' out' : '') },
    h('span', null, ctx.nameOf(s.id)), h('b', null, s.score))));

  root.append(h('div', { class: 'mp-top' }, h('div', { class: 'status' }, roundLabel, timer), chips));

  // Memorize: big grid only
  if (v.phase === 'memorize') {
    root.append(h('div', { class: 'mp-table memo' },
      h('p', { class: 'mp-hint' }, 'Remember where each card is. They flip face down when the timer ends.'),
      h('div', { class: 'grid4' }, v.grid.map(g => UI.card(g.card, { label: g.letter })))));
    const ready = v.ready.includes(ctx.me);
    root.append(h('div', { class: 'mp-actions' },
      h('button', { class: 'ghost', disabled: ready, onclick: () => ctx.send({ type: 'skipMemo' }) },
        ready ? `Waiting for others (${v.ready.filter(id => playing.includes(id)).length} of ${playing.length} ready)` : "I'm ready, flip early")));
    return root;
  }

  // Cards shown in this round's reveal
  const revealed = {}, whoPicked = {};
  if (v.result) for (const [pid, hd] of Object.entries(v.result.hands)) hd.letters.forEach((l, i) => {
    revealed[l] = hd.cards[i]; (whoPicked[l] = whoPicked[l] || []).push(pid);
  });

  if (L.round !== v.round) { L.sel = []; L.round = v.round; }
  if (v.phase === 'pick') L.sel = v.myPick || (L.sel || []).slice(0, 2);
  const sel = v.phase === 'pick' ? L.sel : (v.myPick || []);
  const canPick = v.phase === 'pick' && inRound && !v.myPick;

  // Your hand: 3 shared + 2 slots
  const slot = i => {
    const l = sel[i];
    if (!l) return h('div', { class: 'pcard slot' }, h('span', null, '?'));
    const known = revealed[l] || (v.phase === 'over' ? v.grid.find(g => g.letter === l).card : null);
    return UI.card(known, { label: l, cls: 'mine' + (canPick ? ' click' : ''), onclick: canPick ? () => { L.sel = L.sel.filter(x => x !== l); ctx.rerender(); } : null });
  };
  const hand = h('div', { class: 'mp-hand' },
    h('div', null, h('label', null, 'Shared cards'), h('div', { class: 'cards' }, (v.community || []).map(c => UI.card(c)))),
    h('div', { class: 'plus' }, '+'),
    h('div', null, h('label', null, inRound ? 'Your two picks' : 'Picks'), h('div', { class: 'cards' }, slot(0), slot(1))));

  const grid = h('div', { class: 'grid4' }, v.grid.map(g => {
    const shown = g.card || revealed[g.letter] || null;
    const isSel = sel.includes(g.letter);
    const by = whoPicked[g.letter];
    const c = UI.card(shown, {
      label: g.letter, cls: [isSel ? 'sel' : '', canPick ? 'click' : '', shown && !g.card ? 'used' : ''].join(' '),
      onclick: canPick ? () => { L.sel = isSel ? L.sel.filter(x => x !== g.letter) : [...L.sel, g.letter].slice(-2); ctx.rerender(); } : null });
    if (by && v.phase !== 'over') c.append(h('span', { class: 'who' }, by.length === 1 ? ctx.nameOf(by[0]).slice(0, 4) : by.length === 2 && v.scores.length === 2 ? 'Both' : `${by.length} picked`));
    return c;
  }));

  root.append(h('div', { class: 'mp-table' }, hand, grid));

  // Action area
  const act = h('div', { class: 'mp-actions' });
  if (v.phase === 'pick') {
    if (!inRound) act.append(h('p', { class: 'muted' }, `Sudden death: ${v.contenders.map(ctx.nameOf).join(' vs ')}. Watch this one.`));
    else if (v.myPick) act.append(h('p', { class: 'muted' }, `Locked in ${v.myPick.join(' + ')}. Waiting for ${playing.length - v.locked.length} more…`));
    else act.append(
      h('p', { class: 'muted' }, sel.length === 2 ? `${sel.join(' + ')} selected. Tap a card to change.` : 'Tap two face-down cards to finish your hand. Miss the timer and you lose the round.'),
      h('button', { class: 'big', disabled: sel.length !== 2, onclick: () => ctx.send({ type: 'pick', letters: sel }) }, 'Lock in'));
  }

  if (v.result) {
    const r = v.result;
    act.append(UI.banner(
      r.winner ? (r.winner === ctx.me ? `You win ${v.phase === 'over' ? 'the game' : 'the round'}!` : `${ctx.nameOf(r.winner)} wins ${v.phase === 'over' ? 'the game' : 'the round'}`)
        : r.tied ? 'Draw. Equal hands, no point.' : 'Nobody picked in time. Draw.',
      r.winner === ctx.me ? 'win' : ''));
    act.append(h('div', { class: 'mp-hands' }, Object.entries(r.hands).map(([pid, hd]) => h('div', { class: 'mp-row' + (r.winner === pid ? ' won' : '') },
      h('b', null, ctx.nameOf(pid)),
      h('div', { class: 'cards' }, (v.community || []).map(c => UI.card(c, { cls: 'sm dim' })), hd.letters.map((l, i) => UI.card(hd.cards[i], { label: l, cls: 'sm' }))),
      h('span', { class: 'hand-name' }, hd.name)))));
    if (v.phase === 'result') {
      if (v.contenders && v.round >= v.rounds) act.append(h('p', { class: 'muted' }, `Tied at the top after ${v.rounds} rounds. Sudden death: ${v.contenders.map(ctx.nameOf).join(' vs ')}.`));
      act.append(h('button', { class: 'big', onclick: () => ctx.send({ type: 'next' }) }, v.round >= v.rounds ? 'Extra round' : 'Next round'));
    }
  }
  root.append(act);
  return root;
};
