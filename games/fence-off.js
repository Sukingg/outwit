// Fence Off: move a piece up to 2 steps, then build a wall next to it. Enclose the most territory.
const { assert } = require('./_util');

const N = 7, PIECES = 2;
const DIRS = { N: [-1, 0], S: [1, 0], W: [0, -1], E: [0, 1] };

module.exports = {
  id: 'fence-off', order: 4,
  name: 'Fence Off',
  minPlayers: 2, maxPlayers: 4,
  blurb: 'Move, then build a wall. Fence off the biggest territory before your rivals box you in.',
  rules: `<p>A <b>${N}×${N}</b> board. Each player has <b>${PIECES} pieces</b>.</p>
<p><b>Setup:</b> players take turns placing pieces on empty squares (snake order: 1, 2, 3, 3, 2, 1).</p>
<p><b>Your turn:</b> pick one of your pieces and move it <b>0, 1 or 2 steps</b> up, down, left or right (you can turn in between). You can't pass through walls or other pieces. Then you <b>must build a wall</b> on one side of the square where that piece stopped.</p>
<p>A <b>region</b> is a group of squares connected without crossing walls. When a region holds only your pieces, it's yours. Once all your pieces are in your own regions you're done and your turns are skipped.</p>
<p>The game ends when no region is shared by two players. <b>Most squares in your regions wins</b>; ties go to the biggest single region.</p>`,
  create(players, opts) { return new WallGo(players, opts); },
};

class WallGo {
  constructor(players) {
    this.order = players.map(p => p.id);
    this.pieces = []; // {owner, r, c}
    this.walls = new Set(); // "r,c,E" or "r,c,S" (canonical)
    const n = this.order.length;
    this.setupSeq = [];
    for (let k = 0; k < PIECES; k++) { const row = this.order.slice(); if (k % 2) row.reverse(); this.setupSeq.push(...row); }
    this.phase = 'setup'; this.setupIdx = 0; this.turn = this.setupSeq[0];
    this.lastMove = null; this.n = n;
  }
  wallKey(r, c, d) {
    if (d === 'N') return wallKey(r - 1, c, 'S'); if (d === 'W') return wallKey(r, c - 1, 'E');
    return wallKey(r, c, d);
    function wallKey(r, c, d) { return `${r},${c},${d}`; }
  }
  hasWall(r, c, d) {
    const [dr, dc] = DIRS[d]; const r2 = r + dr, c2 = c + dc;
    if (r2 < 0 || r2 >= N || c2 < 0 || c2 >= N) return true; // board edge
    return this.walls.has(this.wallKey(r, c, d));
  }
  pieceAt(r, c) { return this.pieces.find(p => p.r === r && p.c === c); }
  reachable(p) { // cells within 2 steps
    const out = new Map(); out.set(`${p.r},${p.c}`, [p.r, p.c]);
    let frontier = [[p.r, p.c]];
    for (let step = 0; step < 2; step++) {
      const nf = [];
      for (const [r, c] of frontier) for (const d of Object.keys(DIRS)) {
        if (this.hasWall(r, c, d)) continue;
        const r2 = r + DIRS[d][0], c2 = c + DIRS[d][1];
        if (this.pieceAt(r2, c2)) continue;
        const k = `${r2},${c2}`; if (!out.has(k)) { out.set(k, [r2, c2]); nf.push([r2, c2]); }
      }
      frontier = nf;
    }
    return [...out.values()];
  }
  freeSides(r, c) { return Object.keys(DIRS).filter(d => !this.hasWall(r, c, d)); }
  canPlay(id) {
    return this.pieces.some(p => p.owner === id && this.reachable(p).some(([r, c]) => this.freeSides(r, c).length));
  }
  regions() {
    const seen = Array.from({ length: N }, () => Array(N).fill(-1)); const regs = [];
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
      if (seen[r][c] >= 0) continue;
      const idx = regs.length; const cells = []; const st = [[r, c]]; seen[r][c] = idx;
      while (st.length) {
        const [a, b] = st.pop(); cells.push([a, b]);
        for (const d of Object.keys(DIRS)) {
          if (this.hasWall(a, b, d)) continue;
          const a2 = a + DIRS[d][0], b2 = b + DIRS[d][1];
          if (seen[a2][b2] < 0) { seen[a2][b2] = idx; st.push([a2, b2]); }
        }
      }
      const owners = [...new Set(this.pieces.filter(p => seen[p.r][p.c] === idx).map(p => p.owner))];
      regs.push({ cells, owners });
    }
    return { regs, map: seen };
  }
  isDone(id, R) {
    return this.pieces.filter(p => p.owner === id).every(p => R.regs[R.map[p.r][p.c]].owners.length === 1);
  }
  scores(R) {
    const s = Object.fromEntries(this.order.map(id => [id, { total: 0, biggest: 0 }]));
    for (const g of R.regs) if (g.owners.length === 1) { const o = s[g.owners[0]]; o.total += g.cells.length; o.biggest = Math.max(o.biggest, g.cells.length); }
    return s;
  }
  advance() {
    const R = this.regions();
    if (R.regs.every(g => g.owners.length <= 1)) { this.phase = 'over'; this.turn = null; return; }
    let i = this.order.indexOf(this.turn);
    for (let k = 1; k <= this.order.length; k++) {
      const id = this.order[(i + k) % this.order.length];
      if (!this.isDone(id, R) && this.canPlay(id)) { this.turn = id; return; }
    }
    this.phase = 'over'; this.turn = null; // nobody can move
  }
  action(id, d) {
    assert(this.turn === id, 'Not your turn');
    if (this.phase === 'setup') {
      assert(d.type === 'place', 'Place a piece');
      const r = Number(d.r), c = Number(d.c);
      assert(r >= 0 && r < N && c >= 0 && c < N && !this.pieceAt(r, c), 'Pick an empty square');
      this.pieces.push({ owner: id, r, c });
      this.setupIdx++;
      if (this.setupIdx >= this.setupSeq.length) { this.phase = 'play'; this.turn = this.order[this.order.length - 1]; this.advance(); }
      else this.turn = this.setupSeq[this.setupIdx];
      return;
    }
    assert(this.phase === 'play' && d.type === 'move', 'Not now');
    const [fr, fc] = d.from.map(Number), [tr, tc] = d.to.map(Number);
    const p = this.pieceAt(fr, fc);
    assert(p && p.owner === id, 'Pick one of your pieces');
    assert(this.reachable(p).some(([r, c]) => r === tr && c === tc), "Can't reach that square");
    assert(DIRS[d.wall], 'Pick a side for the wall');
    p.r = tr; p.c = tc;
    if (this.hasWall(tr, tc, d.wall)) { p.r = fr; p.c = fc; throw new Error('There is already a wall there'); }
    this.walls.add(this.wallKey(tr, tc, d.wall));
    this.lastMove = { by: id, from: [fr, fc], to: [tr, tc], wall: d.wall };
    this.advance();
  }
  view() {
    const R = this.regions();
    const sc = this.scores(R);
    return {
      n: N, phase: this.phase, turn: this.turn, order: this.order,
      pieces: this.pieces, walls: [...this.walls], lastMove: this.lastMove,
      regionOwner: R.map.map(row => row.map(i => R.regs[i].owners.length === 1 ? R.regs[i].owners[0] : null)),
      regionClosed: R.map.map(row => row.map(i => R.regs[i].owners.length <= 1)),
      scores: this.order.map(id => ({ id, ...sc[id], done: this.phase !== 'setup' && this.isDone(id, R) }))
        .sort((a, b) => this.phase === 'over' ? (b.total - a.total || b.biggest - a.biggest) : 0),
    };
  }
}

module.exports.Class = WallGo;
