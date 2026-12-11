// Tower of Equations screen. Thinking and calling happen on your own copy of the blocks; only the builder's moves
// go to the server. The blocks are public, so everything here is visible to everyone.
const BLOCK = { // a block is "7" (a number) or an operator like "+3", "-2", "*5", "/2"
  kind: b => (/^\d/.test(b) ? 'num' : { '+': 'plus', '-': 'minus', '*': 'times', '/': 'over' }[b[0]]),
  text: b => (/^\d/.test(b) ? b : { '+': '+', '-': '−', '*': '×', '/': '÷' }[b[0]] + b.slice(1)),
};
GameUI['tower-of-equations'] = (v, ctx) => {
  const L = ctx.local, root = h('div', { class: 'te' });
  const iBuild = v.phase === 'build' && v.builder === ctx.me;
  const timer = v.deadline ? h('span', { class: 'wc-timer' }, UI.countdown(v.deadline)) : null;
  const scores = UI.scoreboard(v.scores.map(s => ({ name: ctx.nameOf(s.id), value: s.score, highlight: s.id === ctx.me })));
  const moves = n => (n === 1 ? '1 move' : `${n} moves`);
  const symbol = { plus: '+', minus: '−', times: '×', over: '÷' };

  // what a stack is worth: the same reading the server uses (keep the two in step)
  const worth = stack => {
    const top = stack[stack.length - 1];
    if (stack.length < 2 || !/^\d+$/.test(top)) return null;
    const terms = [{ s: 1, v: Number(top) }];
    for (let i = stack.length - 2; i >= 0; i--) {
      if (/^\d+$/.test(stack[i])) return null;
      const op = stack[i][0], n = Number(stack[i].slice(1)), last = terms[terms.length - 1];
      if (op === '+') terms.push({ s: 1, v: n }); else if (op === '-') terms.push({ s: -1, v: n });
      else if (op === '*') last.v *= n; else { if (n === 0 || last.v % n) return null; last.v /= n; }
    }
    return terms.reduce((sum, t) => sum + t.s * t.v, 0);
  };
  const reading = stack => { // "5 + 3 × 2 = 11"
    const val = worth(stack); if (val == null) return '';
    const parts = [stack[stack.length - 1]];
    for (let i = stack.length - 2; i >= 0; i--) parts.push(BLOCK.text(stack[i]).replace(/^([+−×÷])/, '$1 '));
    return parts.join(' ').replace(/ ([+−×÷]) /g, ' $1 ') + ' = ' + val;
  };
  const lift = (slots, from, index, to) => {
    if (!(slots[from] && slots[from][index] != null) || !slots[to] || from === to || (!slots[to].length && index === 0)) return null;
    const next = slots.map(s => s.slice()), bundle = next[from].splice(index); next[to].push(...bundle); return next;
  };
  const flip = (slots, slot, index) => {
    if (!(slots[slot] && slots[slot].length - index >= 2)) return null;
    const next = slots.map(s => s.slice()); next[slot].push(...next[slot].splice(index).reverse()); return next;
  };

  // Your own copy for working things out, until the build begins.
  const sandbox = v.phase === 'think' || v.phase === 'undercut';
  if (sandbox && (!L.box || L.box.round !== v.round)) L.box = { round: v.round, stacks: v.stacks.map(s => s.slice()), moves: 0 };
  if (!sandbox) { L.box = null; }
  if (L.selPhase !== v.phase + v.round) { L.sel = null; L.selPhase = v.phase + v.round; }
  const shown = sandbox ? L.box.stacks : v.stacks;
  const canTouch = sandbox || iBuild;

  const apply = (kind, a) => {
    if (sandbox) {
      const next = kind === 'flip' ? flip(L.box.stacks, a.slot, a.index) : lift(L.box.stacks, a.from, a.index, a.to);
      if (!next) return toast(kind === 'flip' ? 'Pick two or more blocks to flip' : 'That move isn’t possible');
      L.box.stacks = next; L.box.moves++; L.sel = null; ctx.rerender();
    } else { L.sel = null; ctx.send({ type: kind, ...a }); }
  };
  const tapBlock = (slot, index) => {
    if (!canTouch) return;
    if (L.sel && L.sel.slot !== slot) return apply('move', { from: L.sel.slot, index: L.sel.index, to: slot });
    L.sel = L.sel && L.sel.slot === slot && L.sel.index === index ? null : { slot, index };
    ctx.rerender();
  };
  const tapColumn = slot => { if (canTouch && L.sel && L.sel.slot !== slot) apply('move', { from: L.sel.slot, index: L.sel.index, to: slot }); };

  const column = (stack, slot) => {
    const bundle = L.sel && L.sel.slot === slot ? L.sel.index : null;
    const top = [...stack.keys()].reverse().map(i => h('button', { class: 'te-block ' + BLOCK.kind(stack[i]) + (bundle != null && i >= bundle ? ' lifted' : '') + (i === stack.length - 1 ? ' head' : ''),
      disabled: !canTouch, 'aria-label': `Block ${BLOCK.text(stack[i])}`, onclick: e => { e.stopPropagation(); tapBlock(slot, i); } }, BLOCK.text(stack[i])));
    const val = worth(stack);
    return h('div', { class: 'te-col' + (stack.length ? '' : ' empty') + (L.sel && L.sel.slot !== slot && canTouch ? ' drop' : ''), onclick: () => tapColumn(slot) },
      h('div', { class: 'te-stack' }, top),
      v.aid && stack.length ? h('small', { class: 'te-val' }, val == null ? '–' : val) : null);
  };
  const board = () => h('div', { class: 'te-board' }, shown.map(column));
  const flipBtn = () => {
    const can = canTouch && L.sel && shown[L.sel.slot].length - L.sel.index >= 2;
    return h('button', { class: 'secondary', disabled: !can, onclick: () => apply('flip', { slot: L.sel.slot, index: L.sel.index }) }, 'Flip');
  };
  const target = h('div', { class: 'te-target' }, h('div', null, h('small', null, 'Target'), h('b', null, v.target.value)), h('div', null, h('small', null, 'Height'), h('b', null, `${v.target.height} blocks`)));

  const head = h('div', { class: 'status' }, `Round ${v.round} of ${v.rounds}`, ' · first to ', h('b', null, v.goal), ' points', timer ? [' · ', timer] : '');
  if (v.phase === 'over') {
    const w = v.winners.map(ctx.nameOf).join(' and ');
    root.append(UI.banner(v.winners.length > 1 ? `${w} share the win!` : `${w} wins!`, v.winners.includes(ctx.me) ? 'win' : ''), scores);
    return root;
  }
  root.append(head, target);

  if (v.phase === 'result') {
    const o = v.outcome, who = o.by ? ctx.nameOf(o.by) : '';
    root.append(UI.banner(o.kind === 'nobid' ? 'Nobody called, so nobody scores.' : o.kind === 'success' ? `${who} built it in ${moves(o.used)} and scores ${o.points > 0 ? '+' : ''}${o.points}.`
      : `${who} couldn’t do it in ${moves(o.bid)} (${o.why === 'time' ? 'time ran out' : o.why === 'gave up' ? 'gave up' : 'out of moves'}) and scores ${o.points}.`, o.by === ctx.me && o.points > 0 ? 'win' : ''),
      h('p', { class: 'muted small' }, `The shortest way takes ${moves(v.minMoves)}.`), board(), scores,
      h('button', { class: 'big', onclick: () => ctx.send({ type: 'next' }) }, 'Next round'));
    return root;
  }

  if (v.phase === 'build') {
    root.append(UI.banner(iBuild ? `Your turn to build: ${moves(v.best.n - v.used)} left of ${v.best.n}` : `${ctx.nameOf(v.builder)} is building: ${v.used} of ${v.best.n} moves used`));
    root.append(board());
    if (iBuild) root.append(h('p', { class: 'muted small' }, L.sel ? 'Now tap the stack to put them on, or Flip.' : 'Tap a block to lift it with everything above it.'),
      h('div', { class: 'row' }, flipBtn(), h('button', { class: 'link', onclick: () => confirmDialog('Give up?', 'You lose the points for a failed build.', 'Give up', () => ctx.send({ type: 'giveup' })) }, 'Give up')));
    root.append(scores);
    return root;
  }

  // think / undercut
  const best = v.best, mine = v.bids.find(b => b.id === ctx.me);
  root.append(h('p', { class: 'muted small' }, best ? `${ctx.nameOf(best.id)} called ${moves(best.n)}. Call fewer to undercut, before time runs out.` : 'Play with the blocks below on your own copy. When you’ve found a way, call how many moves it takes.'), board());
  if (L.sel) root.append(h('p', { class: 'muted small' }, 'Now tap the stack to put them on.'));
  root.append(h('div', { class: 'row' }, flipBtn(), h('button', { class: 'secondary', disabled: !L.box.moves, onclick: () => { L.box = { round: v.round, stacks: v.stacks.map(s => s.slice()), moves: 0 }; L.sel = null; ctx.rerender(); } }, 'Reset'),
    h('span', { class: 'muted small' }, `Your copy: ${moves(L.box.moves)}`)));
  if (v.aid) root.append(h('div', { class: 'te-reads' }, L.box.stacks.filter(s => s.length > 1 && worth(s) != null).map(s => h('div', null, reading(s)))));
  const limit = best ? best.n - 1 : v.maxBid;
  if (limit < 1) root.append(h('p', { class: 'muted small' }, 'Nobody can call lower than 1 move.'));
  else {
    L.call = Math.min(L.call || Math.min(L.box.moves || 2, limit), limit);
    const num = h('b', { class: 'te-call' }, String(Math.max(1, L.call)));
    const step = d => () => { L.call = Math.max(1, Math.min(limit, (L.call || 1) + d)); ctx.rerender(); };
    root.append(h('div', { class: 'te-bid' }, h('button', { class: 'secondary', 'aria-label': 'Fewer moves', onclick: step(-1) }, '−'), num, h('button', { class: 'secondary', 'aria-label': 'More moves', onclick: step(1) }, '+'),
      h('button', { class: 'big', onclick: () => ctx.send({ type: 'bid', n: Math.max(1, L.call) }) }, best ? 'Undercut' : 'Call it')));
    if (mine) root.append(h('p', { class: 'muted small' }, `You called ${moves(mine.n)}.`));
  }
  if (v.bids.length) root.append(h('div', { class: 'te-bids' }, v.bids.map(b => h('span', { class: 'bg-count' + (b.id === ctx.me ? ' me' : '') }, b.id === ctx.me ? 'You' : ctx.nameOf(b.id), h('b', null, b.n)))));
  root.append(scores);
  return root;
};
