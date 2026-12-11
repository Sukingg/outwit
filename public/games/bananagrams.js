// Bananagrams screen. The layout is kept on this phone (and in its storage, so a refresh keeps it);
// the server only ever sees it when you tap Peel.
GameUI.bananagrams = (v, ctx) => {
  const L = ctx.local, root = h('div', { class: 'bg' });
  const SIZE = 15, CELL = 34;
  const tilesLeft = n => (n === 1 ? '1 tile' : `${n} tiles`);
  const players = v.tiles.map(t => h('span', { class: 'bg-count' + (t.id === ctx.me ? ' me' : '') }, t.id === ctx.me ? 'You' : ctx.nameOf(t.id), h('b', null, t.n)));

  if (v.phase === 'over') { // the winning board, for everyone to see
    const cells = v.layout || [];
    const r0 = Math.min(...cells.map(c => c[0])), c0 = Math.min(...cells.map(c => c[1]));
    const rows = Math.max(...cells.map(c => c[0])) - r0 + 1, cols = Math.max(...cells.map(c => c[1])) - c0 + 1;
    const grid = h('div', { class: 'bg-grid small', style: { gridTemplateColumns: `repeat(${cols}, 26px)`, gridTemplateRows: `repeat(${rows}, 26px)` } });
    for (const [r, c, letter] of cells) grid.append(h('span', { class: 'bg-tile', style: { gridRow: r - r0 + 1, gridColumn: c - c0 + 1 } }, letter));
    root.append(UI.banner(`${ctx.nameOf(v.winners[0])} used every tile! 🍌`, v.winners.includes(ctx.me) ? 'win' : ''),
      h('p', { class: 'muted small' }, `${ctx.nameOf(v.winners[0])}’s winning board:`), h('div', { class: 'bg-board still' }, grid),
      h('div', { class: 'bg-counts' }, players));
    return root;
  }
  if (!v.hand) { root.append(UI.banner('A game is in progress. You’ll join the next one.'), h('div', { class: 'bg-counts' }, players)); return root; }

  // Keep what's on the board saved, and only ever use tiles you actually hold (a peel or a swap changes your tiles).
  const key = `bg:${ctx.room.code}:${S.gameNo}`;
  if (!L.grid) { try { L.grid = JSON.parse(localStorage.getItem(key)) || {}; } catch { L.grid = {}; } }
  const left = v.hand.slice();
  for (const [at, letter] of Object.entries(L.grid)) { const i = left.indexOf(letter); if (i < 0) delete L.grid[at]; else left.splice(i, 1); }
  const rack = left; // tiles not on the board
  const save = () => { try { localStorage.setItem(key, JSON.stringify(L.grid)); } catch {} };
  if (L.sel && L.sel.rack && !rack.includes(L.sel.rack)) L.sel = null;
  if (L.sel && L.sel.at && !L.grid[L.sel.at]) L.sel = null;

  // which tiles are new since you last looked
  const was = L.prevHand ? L.prevHand.slice() : null;
  if (was) { const fresh = v.hand.slice(); for (const l of was) { const i = fresh.indexOf(l); if (i >= 0) fresh.splice(i, 1); } if (v.hand.length > was.length) L.fresh = fresh; }
  L.prevHand = v.hand.slice();
  const fresh = (L.fresh || []).slice();

  const change = fn => { fn(); save(); ctx.rerender(); };
  const tapCell = at => change(() => {
    const s = L.sel;
    if (L.grid[at]) { L.sel = s && s.at === at ? null : { at }; L.fresh = []; return; } // pick up a placed tile
    if (!s) return;
    if (s.rack) { L.grid[at] = s.rack; L.sel = null; }
    else { L.grid[at] = L.grid[s.at]; delete L.grid[s.at]; L.sel = null; }
  });

  // the board
  const grid = h('div', { class: 'bg-grid', style: { gridTemplateColumns: `repeat(${SIZE}, ${CELL}px)`, gridTemplateRows: `repeat(${SIZE}, ${CELL}px)` } });
  for (let r = 0; r < SIZE; r++) for (let c = 0; c < SIZE; c++) {
    const at = r + ',' + c, letter = L.grid[at];
    grid.append(letter
      ? h('button', { class: 'bg-tile' + (L.sel && L.sel.at === at ? ' on' : ''), 'aria-label': `Tile ${letter}, row ${r + 1}, column ${c + 1}`, onclick: () => tapCell(at) }, letter)
      : h('button', { class: 'bg-cell' + (L.sel ? ' open' : ''), 'aria-label': `Empty, row ${r + 1}, column ${c + 1}`, onclick: () => tapCell(at) }));
  }
  const board = h('div', { class: 'bg-board', onscroll: e => { L.sx = e.target.scrollLeft; L.sy = e.target.scrollTop; } }, grid);
  setTimeout(() => { // keep your place in the board across refreshes; the first time, start in the middle
    board.scrollLeft = L.sx != null ? L.sx : (SIZE * CELL - board.clientWidth) / 2;
    board.scrollTop = L.sy != null ? L.sy : (SIZE * CELL - board.clientHeight) / 2;
  });

  // your tiles
  const rackEl = h('div', { class: 'bg-rack', 'aria-label': 'Your tiles' }, rack.length
    ? rack.map((letter, i) => {
      const isFresh = fresh.includes(letter) && (fresh.splice(fresh.indexOf(letter), 1), true);
      return h('button', { class: 'bg-tile' + (L.sel && L.sel.rack === letter && rack.indexOf(letter) === i ? ' on' : '') + (isFresh ? ' fresh' : ''), 'aria-label': `Your tile ${letter}`,
        onclick: () => change(() => { L.fresh = []; L.sel = L.sel && L.sel.rack === letter ? null : { rack: letter }; }) }, letter);
    })
    : h('span', { class: 'muted small' }, 'All your tiles are on the board.'));

  const sel = L.sel;
  const ready = !rack.length;
  const peel = h('button', { class: 'big', disabled: !ready, onclick: async () => {
    const cells = Object.entries(L.grid).map(([at, letter]) => [...at.split(',').map(Number), letter]);
    await ctx.send({ type: 'peel', grid: cells });
  } }, ready ? (v.finale ? 'Bananas! 🍌' : 'Peel') : `${tilesLeft(rack.length)} to place`);
  const dump = h('button', { class: 'secondary', disabled: !(sel && sel.rack) || v.pool < 3,
    onclick: () => change(() => { const letter = L.sel.rack; L.sel = null; ctx.send({ type: 'dump', letter }); }) }, sel && sel.rack ? `Swap ${sel.rack} for 3 new tiles` : 'Swap a tile');
  const pickUp = h('button', { class: 'secondary', disabled: !(sel && sel.at), onclick: () => change(() => { delete L.grid[L.sel.at]; L.sel = null; }) }, 'Back to my tiles');
  const clear = h('button', { class: 'link', disabled: !Object.keys(L.grid).length, onclick: () => confirmDialog('Clear your board?', 'All your tiles go back to your tiles.', 'Clear', () => change(() => { L.grid = {}; L.sel = null; })) }, 'Clear board');

  const last = v.last, who = last && (last.by === ctx.me ? 'You' : ctx.nameOf(last.by));
  const news = !last ? 'Build words. When every tile is used, tap Peel.'
    : last.kind === 'peel' ? `${who} peeled! Everyone took a tile.` : `${who} swapped a tile for three.`;
  root.append(h('div', { class: 'bg-status' }, h('b', null, `Bag: ${tilesLeft(v.pool)}`), v.finale ? h('span', { class: 'bg-final' }, 'No more peeling: first to use every tile wins!') : h('span', { class: 'muted small' }, news)),
    h('div', { class: 'bg-counts' }, players), board,
    h('p', { class: 'muted small' }, sel ? 'Now tap an empty square.' : 'Tap one of your tiles, then a square. Tap a placed tile to move it.'),
    rackEl, h('div', { class: 'bg-actions' }, peel, h('div', { class: 'row' }, dump, pickUp), clear));
  return root;
};
