GameUI['code-names'] = (v, ctx) => {
  const L = ctx.local;
  const root = h('div');
  const Team = t => (t === 'red' ? 'Red' : 'Blue');
  const roster = t => v.teams.filter(p => p.team === t).map(p => ctx.nameOf(p.id) + (p.spy ? ' (spymaster)' : '')).join(', ') || 'nobody yet';

  if (v.phase === 'teams') {
    root.append(UI.banner('Pick your team. Each side needs a spymaster and at least one operative.'));
    root.append(h('div', { class: 'cn-teams' }, ['red', 'blue'].map(t => h('div', { class: 'card' },
      h('h3', null, Team(t) + ' team'), h('p', null, roster(t)),
      v.me ? h('div', { class: 'row' },
        h('button', { class: 'secondary', onclick: () => ctx.send({ type: 'seat', team: t, spy: false }) }, 'Join'),
        h('button', { class: 'secondary', onclick: () => ctx.send({ type: 'seat', team: t, spy: true }) }, 'Be spymaster')) : null))));
    root.append(h('button', { class: 'big', disabled: !v.ready || !v.me, onclick: () => ctx.send({ type: 'begin' }) }, 'Deal the words'));
    return root;
  }

  const me = v.me, myTurn = me && me.team === v.turn;
  const canGuess = v.phase === 'guess' && myTurn && !me.spy;
  if (L.key !== v.turnNo + ':' + v.guessed) { L.key = v.turnNo + ':' + v.guessed; L.sel = null; }

  root.append(h('div', { class: 'status' }, `Red: ${v.left.red} left · Blue: ${v.left.blue} left`, me ? ` · You: ${Team(me.team)} ${me.spy ? 'spymaster' : 'operative'}` : ''));
  if (v.winner) root.append(UI.banner(`${Team(v.winner)} team wins! ${v.reason}`, 'win'));
  else if (v.phase === 'clue') root.append(UI.banner(myTurn && me.spy ? 'Give your team a clue.' : `${Team(v.turn)} spymaster is thinking.`));
  else root.append(UI.banner(`${Team(v.turn)}: “${v.clue.word}” ${v.clue.count || '(no limit)'}${canGuess ? '. Tap a word.' : ''}`));

  root.append(h('div', { class: 'cn-grid' }, v.cards.map((c, i) => h('button', {
    class: 'cn-word' + (c.color ? ' ' + c.color : '') + (c.shown ? ' shown' : '') + (L.sel === i ? ' on' : ''),
    disabled: !canGuess || c.shown,
    onclick: () => { L.sel = i; ctx.rerender(); },
  }, c.word))));

  if (canGuess) root.append(h('div', { class: 'row' },
    h('button', { class: 'big', disabled: L.sel == null, onclick: () => ctx.send({ type: 'guess', index: L.sel }) }, L.sel == null ? 'Pick a word' : `Guess ${v.cards[L.sel].word.toUpperCase()}`),
    h('button', { class: 'ghost', disabled: v.guessed === 0, onclick: () => ctx.send({ type: 'pass' }) }, 'End turn')));

  if (v.phase === 'clue' && myTurn && me.spy) {
    const word = h('input', { id: 'cn-clue-' + v.turnNo, placeholder: 'One word', maxlength: 24, autocomplete: 'off' });
    const count = h('select', { id: 'cn-count', onchange: e => { L.count = e.target.value; } }, Array.from({ length: 10 }, (_, n) => h('option', { value: n, selected: String(n) === String(L.count ?? 1) }, n)));
    root.append(h('div', { class: 'row cn-clue' }, word, count,
      h('button', { class: 'big', onclick: () => ctx.send({ type: 'clue', word: word.value, count: Number(count.value) }) }, 'Give clue')));
  }

  root.append(h('p', { class: 'muted small' }, `Red: ${roster('red')}`), h('p', { class: 'muted small' }, `Blue: ${roster('blue')}`));
  if (v.log.length) root.append(h('div', { class: 'muted small' }, v.log.slice().reverse().map(l => h('div', null, `${Team(l.team)}: ${l.word} ${l.count}`))));
  return root;
};
