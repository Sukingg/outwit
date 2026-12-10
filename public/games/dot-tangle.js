GameUI['dot-tangle'] = (v, ctx) => {
  const L = ctx.local;
  const rows = v.shape.length, cols = v.shape[0].length;
  const k = (r, c) => r + ',' + c;
  const dotAt = {};
  v.pairs.forEach((p, i) => { dotAt[k(...p.a)] = i; dotAt[k(...p.b)] = i; });

  const roundKey = v.round + ':' + v.phase;
  if (L.key !== roundKey) { L.key = roundKey; L.pick = null; if (v.phase !== 'proof') { L.paths = {}; L.active = null; } else { L.paths = L.paths || {}; } }
  const proving = v.phase === 'proof' && v.challenge.target === ctx.me;
  const myTurn = v.phase === 'place' && v.turn === ctx.me;
  const shownPaths = v.result && v.result.paths ? v.result.paths : proving ? L.paths : {};

  const inPath = {};
  for (const [ci, path] of Object.entries(shownPaths)) (path || []).forEach(([r, c], idx) => { inPath[k(r, c)] = { ci: +ci, idx }; });

  const clickCell = (r, c) => {
    const key = k(r, c);
    if (myTurn) {
      if (dotAt[key] !== undefined) return;
      if (!L.pick) L.pick = [r, c];
      else if (L.pick[0] === r && L.pick[1] === c) L.pick = null;
      else { ctx.send({ type: 'place', a: L.pick, b: [r, c] }); L.pick = null; return; }
      ctx.rerender(); return;
    }
    if (!proving) return;
    const dot = dotAt[key];
    const here = inPath[key];
    if (dot !== undefined && (L.active !== dot || !(L.paths[dot] || []).length)) { // start/restart path from a dot
      L.active = dot; L.paths[dot] = [[r, c]]; ctx.rerender(); return;
    }
    if (L.active == null) return;
    const path = L.paths[L.active] || [];
    if (here && here.ci === L.active) { L.paths[L.active] = path.slice(0, here.idx + 1); ctx.rerender(); return; }
    const last = path[path.length - 1];
    if (!last || Math.abs(last[0] - r) + Math.abs(last[1] - c) !== 1) return;
    const end = path[0];
    const p = v.pairs[L.active];
    const target = (p.a[0] === end[0] && p.a[1] === end[1]) ? p.b : p.a;
    if (here) return; // other color's path
    if (dot !== undefined && dot !== L.active) return;
    if (dot === L.active && !(target[0] === r && target[1] === c)) return;
    const done = path.length && path[path.length - 1][0] === target[0] && path[path.length - 1][1] === target[1];
    if (done) return;
    path.push([r, c]); L.paths[L.active] = path;
    if (target[0] === r && target[1] === c) L.active = null;
    ctx.rerender();
  };

  // Squares shrink so that wider boards still fit a phone
  const SZ = Math.min(50, Math.floor((Math.min(innerWidth - 56, 520) - 22 - 4 * (cols - 1)) / cols));
  const board = h('div', { class: 'board cl', style: { gridTemplateColumns: `repeat(${cols}, ${SZ}px)`, gridTemplateRows: `repeat(${rows}, ${SZ}px)`, zoom: 1 } });
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    if (v.shape[r][c] !== '#') { board.append(h('div', { 'aria-hidden': 'true' })); continue; }
    const key = k(r, c); const dot = dotAt[key]; const ip = inPath[key];
    const cell = h('div', { class: 'cl-cell' + (L.pick && L.pick[0] === r && L.pick[1] === c ? ' pick' : '') + ((myTurn && dot === undefined) || proving ? ' click' : ''), onclick: () => clickCell(r, c) });
    if (ip) {
      const color = v.pairs[ip.ci].color; const path = shownPaths[ip.ci];
      const prev = path[ip.idx - 1], next = path[ip.idx + 1];
      for (const nb of [prev, next]) if (nb) {
        const dir = nb[0] < r ? 'n' : nb[0] > r ? 's' : nb[1] < c ? 'w' : 'e';
        cell.append(h('div', { class: 'cl-seg ' + dir, style: { background: color } }));
      }
      if (dot === undefined) cell.append(h('div', { class: 'cl-knot', style: { background: color } }));
    }
    if (dot !== undefined) cell.append(h('div', { class: 'cl-dot' + (L.active === dot && proving ? ' active' : ''), style: { background: v.pairs[dot].color } }, ''));
    if (L.pick && L.pick[0] === r && L.pick[1] === c) cell.append(h('div', { class: 'cl-dot ghost', style: { background: nextColor() } }));
    board.append(cell);
  }
  function nextColor() { return ['#e0565b', '#5b8def', '#3fb67a', '#e0b64a', '#b065e0', '#40c5c9', '#f08a3c', '#e86fb0', '#9fd14a', '#c9c9d6', '#8a6a4a', '#6a7cff'][v.pairs.length]; }

  const side = h('div');
  side.append(h('div', { class: 'status' }, v.phase === 'over' ? 'Game over' : `Round ${v.round} · ${v.boardName} board`, ` · first to ${v.winTarget}`));
  side.append(UI.scoreboard(v.wins.map(w => ({ name: ctx.nameOf(w.id), value: w.wins, highlight: w.id === ctx.me }))));

  if (v.phase === 'place') {
    if (myTurn) {
      side.append(UI.banner(v.mustChallenge ? 'No room for another pair. You must challenge.' : L.pick ? 'Now pick the second square.' : 'Your turn: click two empty squares to place a pair.', 'win'));
      if (v.canChallenge) side.append(h('button', { class: 'big secondary', onclick: () => ctx.send({ type: 'challenge' }) }, 'Call it impossible'));
      side.append(h('p', { class: 'muted small' }, `Every pair must be linkable with a path of at least ${v.minLen} squares, no crossings.`));
    } else side.append(h('p', { class: 'muted' }, `${ctx.nameOf(v.turn)} is placing…`));
  }
  if (v.phase === 'proof') {
    side.append(UI.banner(`${ctx.nameOf(v.challenge.by)} says it's impossible!`, 'bad'), h('p', null, 'Time left: ', UI.countdown(v.deadline)));
    if (proving) {
      const linked = v.pairs.filter((p, i) => { const pa = L.paths[i]; if (!pa || pa.length < 2) return false; const e = pa[pa.length - 1]; return (e[0] === p.a[0] && e[1] === p.a[1]) || (e[0] === p.b[0] && e[1] === p.b[1]); }).length;
      side.append(h('p', null, 'Prove it can be done: click a dot, then click squares one by one to draw its link to the matching dot. Click a square on a link to cut it back.'),
        h('p', null, `Linked ${linked} of ${v.pairs.length}`),
        h('div', { class: 'row' },
          h('button', { onclick: () => ctx.send({ type: 'proof', paths: v.pairs.map((_, i) => L.paths[i] || null) }) }, 'Submit proof'),
          h('button', { class: 'ghost', onclick: () => { L.paths = {}; L.active = null; ctx.rerender(); } }, 'Clear'),
          h('button', { class: 'secondary', onclick: () => ctx.send({ type: 'giveUp' }) }, 'Give up')));
    } else side.append(h('p', { class: 'muted' }, `${ctx.nameOf(v.challenge.target)} is trying to draw every link…`));
  }
  if (v.result) {
    side.append(UI.banner(`${ctx.nameOf(v.result.winner)} wins ${v.phase === 'over' ? 'the game' : 'the round'} (${v.result.reason}).`, v.result.winner === ctx.me ? 'win' : ''));
    if (v.phase === 'roundEnd') side.append(h('button', { class: 'big', onclick: () => ctx.send({ type: 'next' }) }, 'Next round'));
  }
  return h('div', { class: 'two-col' }, board, side);
};
