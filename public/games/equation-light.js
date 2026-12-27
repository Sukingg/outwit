GameUI['equation-light'] = (v, ctx) => {
  const L = ctx.local;
  const root = h('div', { class: 'eq' });
  const KEYS = '0123456789+-*/^='.split('');
  const show = ch => ch === '*' ? '×' : ch === '/' ? '÷' : ch;
  const row = (eq, fb) => h('div', { class: 'eq-row' + (v.len > 8 ? ' n9' : '') }, Array.from({ length: v.len }, (_, i) => h('div', { class: 'eq-cell ' + (fb ? fb[i] : '') }, eq && eq[i] ? show(eq[i]) : '')));

  if (L.phaseKey !== v.phase + v.round) { L.buf = ''; L.phaseKey = v.phase + v.round; }
  const canType = (v.phase === 'setup' && !v.mySecret) || (v.phase === 'guess' && !v.myPending); // (solo has no pending guess)

  // best known color per key, from my guesses
  const keyState = {};
  const rank = { g: 3, y: 2, r: 1 };
  for (const g of v.myGuesses) for (let i = 0; i < v.len; i++) { const c = g.eq[i], s = g.fb[i]; if (!keyState[c] || rank[s] > rank[keyState[c]]) keyState[c] = s; }

  const submit = () => ctx.send({ type: v.phase === 'setup' ? 'secret' : 'guess', eq: L.buf });
  const press = k => {
    if (!canType) return;
    if (k === 'back') L.buf = L.buf.slice(0, -1);
    else if (k === 'enter') return submit();
    else if (L.buf.length < v.len) L.buf += k;
    ctx.rerender();
  };
  if (!window.__eqKeys) {
    window.__eqKeys = true;
    window.addEventListener('keydown', e => {
      const st = S.state; if (!st || !st.game || st.game.id !== 'equation-light' || e.target.tagName === 'INPUT') return;
      const k = e.key === 'Backspace' ? 'back' : e.key === 'Enter' ? 'enter' : e.key === 'x' ? '*' : e.key;
      if (k === 'back' || k === 'enter' || KEYS.includes(k)) { e.preventDefault(); window.__eqPress && window.__eqPress(k); }
    });
  }
  window.__eqPress = press;

  const keypad = h('div', { class: 'keypad' },
    KEYS.map(k => h('button', { class: keyState[k] || '', disabled: !canType, onclick: () => press(k) }, show(k))),
    h('button', { class: 'wide', disabled: !canType, onclick: () => press('back') }, '⌫ Delete'),
    h('button', { class: 'wide', disabled: !canType || L.buf.length !== v.len, style: { background: 'var(--gold)', color: '#1a1405' }, onclick: () => press('enter') }, 'Enter'));

  if (v.solo) { // on your own: the computer has an equation, and you have a limited number of guesses
    const won = v.result && v.result.winners.includes(ctx.me), n = v.myGuesses.length;
    root.append(h('div', { class: 'status' }, v.phase === 'over' ? (won ? `Cracked it in ${n}!` : 'Out of guesses') : `Guess ${v.round} of ${v.maxRounds}`));
    if (v.phase === 'guess') root.append(h('p', { class: 'muted small' }, v.hard ? 'Every guess must be a true equation, like 12+35=47.' : 'Find the computer’s equation. Green: right spot, yellow: wrong spot, red: not in it.'));
    const board = h('div', { class: 'eq-solo' }, v.myGuesses.map(g => row(g.eq, g.fb)));
    if (v.phase === 'guess') board.append(row(L.buf));
    for (let i = n + (v.phase === 'guess' ? 1 : 0); i < v.maxRounds; i++) board.append(row('', null));
    root.append(board);
    if (v.phase === 'over') root.append(...[UI.banner(won ? 'You cracked the computer’s equation!' : 'Not this time. The equation was:', won ? 'win' : ''), won ? null : row(v.oppSecret, 'g'.repeat(v.len))].filter(Boolean));
    else root.append(keypad);
    return root;
  }

  if (v.phase === 'setup') {
    root.append(h('div', { class: 'status' }, 'Write your secret equation'));
    if (v.mySecret) {
      root.append(h('p', null, 'Your secret:'), row(v.mySecret), h('p', { class: 'muted' }, v.oppReady ? 'Starting…' : `Waiting for ${ctx.nameOf(v.opp)} to write theirs…`));
    } else {
      root.append(h('p', { class: 'muted' }, `Exactly ${v.len} characters, e.g. ${v.len === 9 ? '1+345=346 or 2^0+98=99' : '12+35=47 or 2^0+9=10'}. Type or tap the keys.`), row(L.buf), keypad);
    }
    return root;
  }

  const mine = h('div', null, h('h3', null, `Your guesses at ${ctx.nameOf(v.opp)}'s equation`),
    v.myGuesses.map(g => row(g.eq, g.fb)),
    v.phase === 'guess' && v.hard && !v.myPending ? h('p', { class: 'muted small' }, 'Your guess must be a true equation, like 12+35=47.') : null,
    v.phase === 'guess' ? (v.myPending ? h('div', null, row(v.myPending), h('p', { class: 'muted' }, `Locked in. Waiting for ${ctx.nameOf(v.opp)}…`)) : h('div', null, row(L.buf), keypad)) : null,
    v.oppSecret ? h('div', null, h('p', null, 'Their equation was:'), row(v.oppSecret, 'g'.repeat(v.len))) : null);

  const theirs = h('div', null, h('h3', null, `${ctx.nameOf(v.opp)}'s guesses at yours`),
    h('div', { class: 'muted small' }, 'Your secret: ', h('b', null, v.mySecret)),
    v.oppGuesses.map(g => row(g.eq, g.fb)),
    v.phase === 'guess' ? h('p', { class: 'muted small' }, v.oppPending ? 'They have guessed this round.' : 'They are thinking…') : null);

  root.append(h('div', { class: 'status' }, v.phase === 'over' ? 'Game over' : `Round ${v.round} of ${v.maxRounds}`));
  if (v.result) root.append(UI.banner(v.result.draw ? 'Draw!' : `${ctx.nameOf(v.result.winners[0])} cracked it first and wins!`, v.result.winners.includes(ctx.me) ? 'win' : ''));
  root.append(h('div', { class: 'eq-cols' }, mine, theirs));
  return root;
};
