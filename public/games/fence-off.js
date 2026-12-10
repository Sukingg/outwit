GameUI['fence-off'] = (v, ctx) => {
  const L = ctx.local;
  const COLORS = ['#e0565b', '#5b8def', '#3fb67a', '#e0b64a'];
  const col = id => COLORS[v.order.indexOf(id)];
  const N = v.n, walls = new Set(v.walls);
  const D = { N: [-1, 0], S: [1, 0], W: [0, -1], E: [0, 1] };
  const key = (r, c, d) => d === 'N' ? `${r - 1},${c},S` : d === 'W' ? `${r},${c - 1},E` : `${r},${c},${d}`;
  const edge = (r, c, d) => { const r2 = r + D[d][0], c2 = c + D[d][1]; return r2 < 0 || r2 >= N || c2 < 0 || c2 >= N; };
  const hasWall = (r, c, d) => edge(r, c, d) || walls.has(key(r, c, d));
  const pieceAt = (r, c) => v.pieces.find(p => p.r === r && p.c === c);
  const reach = p => {
    const out = new Map([[`${p.r},${p.c}`, [p.r, p.c]]]); let f = [[p.r, p.c]];
    for (let s = 0; s < 2; s++) { const nf = []; for (const [r, c] of f) for (const d in D) { if (hasWall(r, c, d)) continue; const r2 = r + D[d][0], c2 = c + D[d][1]; if (pieceAt(r2, c2)) continue; const k = `${r2},${c2}`; if (!out.has(k)) { out.set(k, [r2, c2]); nf.push([r2, c2]); } } f = nf; }
    return out;
  };

  const myTurn = v.turn === ctx.me;
  if (!myTurn || v.phase !== 'play') { L.sel = null; L.dest = null; }
  if (L.sel && !(pieceAt(L.sel[0], L.sel[1]) || {}).owner) L.sel = null;
  const reachSet = L.sel ? reach(pieceAt(L.sel[0], L.sel[1])) : null;

  const CELL = 52, GAP = 10;
  const tracks = Array.from({ length: 2 * N - 1 }, (_, i) => i % 2 ? GAP + 'px' : CELL + 'px').join(' ');
  const board = h('div', { class: 'board wg', style: { gridTemplateColumns: tracks, gridTemplateRows: tracks } });

  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
    const p = pieceAt(r, c);
    const owner = v.regionOwner[r][c];
    const closed = v.regionClosed[r][c] && v.phase !== 'setup';
    const isSel = L.sel && L.sel[0] === r && L.sel[1] === c;
    const isDest = L.dest && L.dest[0] === r && L.dest[1] === c;
    const canDest = reachSet && reachSet.has(`${r},${c}`) && !L.dest;
    const last = v.lastMove && v.lastMove.to[0] === r && v.lastMove.to[1] === c;
    const cell = h('div', {
      class: 'wg-cell' + (canDest ? ' can' : '') + (isDest ? ' dest' : '') + (isSel ? ' sel' : ''),
      style: { gridRow: 2 * r + 1, gridColumn: 2 * c + 1, background: closed && owner ? col(owner) + '44' : null },
      onclick: () => {
        if (!myTurn) return;
        if (v.phase === 'setup') { if (!p) ctx.send({ type: 'place', r, c }); return; }
        if (L.dest) { L.dest = null; ctx.rerender(); return; }
        if (isSel) { L.dest = [r, c]; ctx.rerender(); return; }
        if (p && p.owner === ctx.me) { L.sel = [r, c]; ctx.rerender(); return; }
        if (canDest) { L.dest = [r, c]; ctx.rerender(); }
      } });
    const showPiece = L.dest && isSel ? null : p;
    if (showPiece) cell.append(h('div', { class: 'wg-piece' + (last ? ' last' : ''), style: { background: col(p.owner) } }));
    if (isDest) {
      const mine = pieceAt(L.sel[0], L.sel[1]);
      cell.append(h('div', { class: 'wg-piece ghost', style: { background: col(mine.owner) } }));
      for (const d of ['N', 'S', 'E', 'W']) if (!hasWall(r, c, d)) cell.append(h('button', { class: 'wg-side ' + d, title: 'Build wall ' + d,
        onclick: e => { e.stopPropagation(); ctx.send({ type: 'move', from: L.sel, to: L.dest, wall: d }); L.sel = L.dest = null; } }));
    }
    board.append(cell);
  }
  for (const w of v.walls) {
    const [r, c, d] = w.split(','); const R = +r, C = +c;
    const lastW = v.lastMove && key(v.lastMove.to[0], v.lastMove.to[1], v.lastMove.wall) === w;
    board.append(h('div', { class: 'wg-wall' + (lastW ? ' last' : ''), style: d === 'E'
      ? { gridRow: 2 * R + 1, gridColumn: 2 * C + 2 }
      : { gridRow: 2 * R + 2, gridColumn: 2 * C + 1 } }));
  }

  let prompt;
  if (v.phase === 'over') {
    const w = v.scores[0];
    prompt = UI.banner(`${ctx.nameOf(w.id)} wins with ${w.total} squares!`, 'win');
  } else if (myTurn) {
    prompt = UI.banner(v.phase === 'setup' ? 'Place a piece on an empty square.'
      : !L.sel ? 'Pick one of your pieces.' : !L.dest ? 'Pick where it moves (0–2 steps). Click the piece itself to stay put.' : 'Now click a side of the square to build a wall.', 'win');
  } else prompt = h('p', { class: 'muted' }, `Waiting for ${ctx.nameOf(v.turn)}…`);

  const side = h('div', null, prompt,
    h('div', { class: 'legend', style: { flexDirection: 'column', gap: '6px' } }, v.scores.map(s => h('div', { class: s.id === v.turn ? 'b' : '' },
      h('span', { class: 'dot', style: { background: col(s.id) } }), ctx.nameOf(s.id), ' · ', h('b', null, s.total), ' sq',
      s.done && v.phase !== 'over' ? h('span', { class: 'muted' }, ' (sealed)') : '', s.id === v.turn ? h('span', { class: 'tag me', style: { marginLeft: '6px' } }, 'turn') : ''))),
    h('p', { class: 'muted small' }, 'Tinted squares are sealed territory.'));
  return h('div', { class: 'two-col' }, board, side);
};
