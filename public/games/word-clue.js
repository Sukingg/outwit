GameUI['word-clue'] = (v, ctx) => {
  const L = ctx.local;
  const root = h('div', { class: 'wc' });
  const isGiver = v.giver === ctx.me;
  const giverName = v.giver ? ctx.nameOf(v.giver) : '';
  const pct = s => (s == null ? '' : s < 15 ? '<15%' : s + '%');
  const timer = v.deadline ? h('span', { class: 'wc-timer' }, UI.countdown(v.deadline)) : null;

  const scores = UI.scoreboard(v.scores.map(s => ({ name: ctx.nameOf(s.id), value: s.score, note: s.id === v.giver ? 'clue-giver' : '', highlight: s.id === ctx.me })));

  if (v.phase === 'over') {
    root.append(UI.banner(`${ctx.nameOf(v.scores[0].id)} wins with ${v.scores[0].score} points!`, 'win'), scores,
      h('h3', null, 'Every hidden word'),
      h('div', { class: 'wc-history' }, v.history.map(t => h('div', { class: 'clue' },
        h('b', null, t.word), h('span', { class: 'muted small' }, ` · ${ctx.nameOf(t.giver)}, round ${t.round} · `, t.solvedBy.length ? 'guessed by ' + t.solvedBy.map(ctx.nameOf).join(', ') : 'never guessed'),
        h('div', { class: 'small muted' }, t.clues.map(c => `${c.text}${c.score != null ? ' ' + pct(c.score) : ''}${c.by === 'ai' ? ' (computer)' : ''}`).join(' · '))))));
    return root;
  }

  // Pick phase: everyone picks from their envelope at once
  if (v.phase === 'pick') {
    root.append(h('div', { class: 'status' }, `Round ${v.round} of 2`, v.mult > 1 ? h('b', null, ' · double points') : '', ' · ', timer));
    if (v.myPick) root.append(UI.banner(`Your hidden word: ${v.myPick}. Waiting for ${v.scores.length - v.picked.length} more…`));
    else root.append(h('h3', null, v.round === 1 ? 'Open your envelope and pick your Hidden Word' : 'Pick your round 2 word from the same envelope'),
      h('p', { class: 'muted' }, v.round === 1 ? 'Round 2 scores double, so you might save a harder word for later.' : 'Points are doubled this round.'),
      h('div', { class: 'envelope' }, v.envelope.map(w => h('button', { class: 'env-word', onclick: () => ctx.send({ type: 'pick', word: w }) }, w))));
    root.append(h('p', { class: 'muted small' }, `Picked: ${v.picked.length} of ${v.scores.length}`));
    return root;
  }

  root.append(h('div', { class: 'status' }, `Round ${v.round} of 2`, v.mult > 1 ? h('b', null, ' · double points') : '',
    ' · ', h('b', null, giverName), isGiver ? ' (you)' : '', ` · attempt ${v.attempt} of ${v.attempts}`, timer ? [' · ', timer] : ''));

  const main = h('div');
  if (isGiver && v.word && v.phase !== 'turnEnd') main.append(h('div', { class: 'secret' }, h('label', null, 'Only you see your Hidden Word'), h('div', { class: 'secret-word' }, v.word)));

  // Clue board: every clue + score, visible to everyone
  const ordered = L.aid ? v.clues.slice().sort((a, b) => (b.score ?? -1) - (a.score ?? -1)) : v.clues;
  const board = h('div', { class: 'clue-board' },
    h('div', { class: 'row', style: { justifyContent: 'space-between' } },
      h('label', { style: { margin: 0 } }, v.mode === 'ai' ? `Clues · ${v.threshold}% ends the clue phase` : 'Clues'),
      v.mode === 'ai' && v.clues.length > 1 ? h('label', { class: 'inline' }, h('input', { type: 'checkbox', checked: !!L.aid, onchange: e => { L.aid = e.target.checked; ctx.rerender(); } }), ' Closest first') : null),
    v.clues.length ? ordered.map(c => h('div', { class: 'clue-row' + (c.by === 'ai' ? ' ai' : '') + (c.score >= v.threshold ? ' hot' : '') + (c.attempt < v.attempt ? ' old' : '') },
      h('span', { class: 'clue-word' }, c.text), c.by === 'ai' ? h('span', { class: 'tag me' }, 'Computer clue') : null,
      c.score != null ? h('span', { class: 'clue-score' }, h('span', { class: 'meter-bar' }, h('i', { style: { width: Math.max(4, c.score) + '%' } })), h('b', null, pct(c.score))) : null))
      : h('p', { class: 'muted small' }, 'No clues yet.'));
  main.append(board);
  if (v.aiClueFailed) main.append(h('p', { class: 'muted small' }, 'The computer couldn’t add its clue this time, so guess from what’s on the board.'));

  if (v.reveal && (v.phase === 'clue' || v.phase === 'turnEnd')) {
    const r = v.reveal;
    main.append(UI.banner(r.right.length ? `${r.right.map(ctx.nameOf).join(', ')} got it!` : `Nobody got it. ${giverName} scores ${r.giverPoints}.`, r.right.includes(ctx.me) || (!r.right.length && isGiver) ? 'win' : ''),
      h('div', { class: 'small muted' }, 'Guesses: ', Object.entries(r.guesses).map(([pid, g]) => `${ctx.nameOf(pid)}: ${g}`).join(' · ') || 'none'));
  }

  switch (v.phase) {
    case 'clue':
      if (isGiver) {
        const inp = h('input', { id: 'wc-clue', placeholder: 'Any one word', maxlength: 24, autocomplete: 'off', autocapitalize: 'off' });
        const btn = h('button', null, v.mode === 'ai' ? 'Score it' : 'Add clue');
        const go = async () => { if (!inp.value.trim() || btn.disabled) return; btn.disabled = true; btn.textContent = 'Judging…'; const val = inp.value; inp.value = ''; await ctx.send({ type: 'clue', clue: val }); btn.disabled = false; };
        btn.addEventListener('click', go);
        inp.addEventListener('keydown', e => { if (e.key === 'Enter') go(); });
        main.append(h('p', null, `Clue ${v.cluesThisAttempt + 1} of ${v.maxClues}. `,
          v.mode === 'ai' ? ['Say everything but the word. A clue at ', h('b', null, v.threshold + '%'), ' moves straight to guessing; if you stop or run out, the computer adds its own strong clue.'] : 'Stop when you think it’s enough.'),
          h('div', { class: 'row' }, inp, btn,
            h('button', { class: 'secondary', disabled: v.mode !== 'ai' && !v.cluesThisAttempt, onclick: () => ctx.send({ type: 'stop' }) }, 'Stop clues')));
      } else main.append(h('p', { class: 'muted' }, `${giverName} is giving clues…`));
      break;
    case 'aiClue':
      main.append(h('p', { class: 'muted' }, 'No clue hit the mark. The computer is adding its own clue…'));
      break;
    case 'guess':
      if (!isGiver && !v.myGuess) {
        const inp = h('input', { id: 'wc-guess', placeholder: 'Your guess', maxlength: 30, autocomplete: 'off', autocapitalize: 'off' });
        const go = () => { ctx.send({ type: 'guess', guess: inp.value }); inp.value = ''; };
        inp.addEventListener('keydown', e => { if (e.key === 'Enter') go(); });
        main.append(h('p', null, h('b', null, 'One guess. '), 'What is the hidden word?'), h('div', { class: 'row' }, inp, h('button', { class: 'big', style: { marginTop: 0 }, onclick: go }, 'Guess')));
      } else main.append(h('p', { class: 'muted' }, (v.myGuess ? `You guessed “${v.myGuess}”. ` : 'Everyone is guessing. ') + `Guesses in: ${v.guessed.length} of ${v.scores.length - 1}`));
      break;
    case 'turnEnd':
      main.append(h('p', null, 'The hidden word was ', h('b', { class: 'secret-word inline' }, v.word)),
        h('button', { class: 'big', onclick: () => ctx.send({ type: 'next' }) }, 'Next clue-giver'));
      break;
  }
  root.append(h('div', { class: 'two-col wc-cols' }, main, scores));
  return root;
};
