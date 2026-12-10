// Dot Tangle: take turns placing pairs of dots. Challenge when you think the board can no longer be solved.
const { assert } = require('./_util');

const MIN_LEN = 6, PROOF_MS = 180000, WIN_ROUNDS = 2;
const PALETTE = ['#e0565b', '#5b8def', '#3fb67a', '#e0b64a', '#b065e0', '#40c5c9', '#f08a3c', '#e86fb0', '#9fd14a', '#c9c9d6', '#8a6a4a', '#6a7cff'];

// '#' is a square, '.' is a gap. At most 8 wide so squares stay tappable on a phone.
const BOARDS = {
  'Square': ['#######', '#######', '#######', '#######', '#######', '#######', '#######'],
  'Big square': ['########', '########', '########', '########', '########', '########', '########', '########'],
  'Wide': ['########', '########', '########', '########', '########', '########'],
  'Tall': ['######', '######', '######', '######', '######', '######', '######', '######', '######'],
  'Cross': ['..####..', '..####..', '########', '########', '########', '########', '..####..', '..####..'],
  'Ring': ['########', '########', '###..###', '##....##', '##....##', '###..###', '########', '########'],
  'Diamond': ['...##...', '..####..', '.######.', '########', '########', '.######.', '..####..', '...##...'],
  'Hourglass': ['########', '########', '.######.', '..####..', '..####..', '.######.', '########', '########'],
  'Corner': ['####....', '####....', '####....', '####....', '########', '########', '########', '########'],
  'Stairs': ['###.....', '####....', '#####...', '######..', '#######.', '########', '########', '########'],
  'Twin rooms': ['###..###', '###..###', '###..###', '########', '########', '###..###', '###..###', '###..###'],
  'Pillars': ['########', '#.####.#', '########', '###..###', '###..###', '########', '#.####.#', '########'],
};
const CLASSIC = BOARDS.Square;
const isSquare = (shape, r, c) => !!shape[r] && shape[r][c] === '#';

module.exports = {
  id: 'dot-tangle', order: 7,
  name: 'Dot Tangle',
  minPlayers: 2, maxPlayers: 2,
  blurb: 'Take turns adding pairs of colored dots. Call "impossible" when the links can no longer all be drawn.',
  rules: `<p>Each round starts with an empty board of a <b>random size and shape</b>. Gaps aren't squares: links can't pass through them. On your turn, either:</p>
<ul><li><b>Place a pair:</b> put two dots of a new color on empty squares, or</li>
<li><b>Challenge:</b> claim your opponent's last placement made the board <b>impossible</b>.</li></ul>
<p>The board is solvable if every pair can be linked by a path that goes up/down/left/right, is <b>at least ${MIN_LEN} squares long</b> (counting both dots), and doesn't cross another path or run through another dot. Paths don't have to fill the board.</p>
<p>When challenged, the opponent has <b>${PROOF_MS / 60000} minutes</b> to draw all the links. If they do, <b>they win the round</b>. If they can't (or give up), <b>the challenger wins</b>.</p>
<p>So place pairs that still work, but leave your opponent nowhere safe to go. If there's no room left for a pair, you must challenge. First to <b>${WIN_ROUNDS} rounds</b> wins.</p>`,
  create(players) { return new ColorLink(players); },
  _check: checkPaths,
  _boards: BOARDS,
};

function checkPaths(pairs, paths, shape = CLASSIC) {
  const used = new Map();
  pairs.forEach((p, i) => { used.set(`${p[0][0]},${p[0][1]}`, i); used.set(`${p[1][0]},${p[1][1]}`, i); });
  const taken = new Set();
  for (let i = 0; i < pairs.length; i++) {
    const path = paths && paths[i];
    if (!Array.isArray(path) || path.length < 2) return `The ${i + 1}${['st', 'nd', 'rd'][i] || 'th'} color has no link`;
    const [a, b] = pairs[i];
    const s = path[0], e = path[path.length - 1];
    const eq = (x, y) => x[0] === y[0] && x[1] === y[1];
    if (!((eq(s, a) && eq(e, b)) || (eq(s, b) && eq(e, a)))) return `A link doesn't join its two dots`;
    if (path.length < MIN_LEN) return `A link is shorter than ${MIN_LEN} squares`;
    for (let k = 0; k < path.length; k++) {
      const [r, c] = path[k];
      if (!isSquare(shape, r, c)) return 'A link leaves the board';
      if (k && Math.abs(r - path[k - 1][0]) + Math.abs(c - path[k - 1][1]) !== 1) return 'A link jumps';
      const key = `${r},${c}`;
      if (taken.has(key)) return 'Links cross or overlap';
      if (used.has(key) && used.get(key) !== i) return 'A link runs through another dot';
      if (used.has(key) && k > 0 && k < path.length - 1) return 'A link runs through its own dot';
      taken.add(key);
    }
  }
  return null;
}

class ColorLink {
  constructor(players) {
    this.order = players.map(p => p.id);
    this.wins = Object.fromEntries(this.order.map(id => [id, 0]));
    this.roundNo = 0; this.starter = 1;
    this.newRound();
  }
  tick(now) {
    if (this.phase === 'proof' && now >= this.challenge.deadline) { this.endRound(this.challenge.by, 'Time ran out'); return true; }
    return false;
  }
  nextDeadline() { return this.phase === 'proof' ? this.challenge.deadline : null; }
  opp(id) { return this.order.find(x => x !== id); }
  newRound() {
    this.roundNo++; this.starter = 1 - this.starter;
    const names = Object.keys(BOARDS).filter(n => n !== this.boardName);
    this.boardName = names[Math.floor(Math.random() * names.length)];
    this.shape = BOARDS[this.boardName];
    this.pairs = []; this.placedBy = []; this.turn = this.order[this.starter];
    this.phase = 'place'; this.challenge = null; this.result = null;
  }
  grid() { return this.shape || CLASSIC; } // games saved before boards varied have no shape
  occupied(r, c) { return this.pairs.some(p => p.some(q => q[0] === r && q[1] === c)); }
  emptyCount() { return this.grid().join('').split('#').length - 1 - this.pairs.length * 2; }
  endRound(winner, reason, paths = null) {
    this.wins[winner]++;
    this.result = { winner, reason, paths };
    this.phase = this.wins[winner] >= WIN_ROUNDS ? 'over' : 'roundEnd';
  }
  action(id, d) {
    if (d.type === 'next') { assert(this.phase === 'roundEnd', 'Not yet'); this.newRound(); return; }
    if (this.phase === 'place') {
      assert(this.turn === id, 'Not your turn');
      if (d.type === 'challenge') {
        assert(this.pairs.length && this.placedBy[this.placedBy.length - 1] === this.opp(id), 'Nothing to challenge yet');
        this.phase = 'proof';
        this.challenge = { by: id, target: this.opp(id), deadline: Date.now() + PROOF_MS };
        return;
      }
      assert(d.type === 'place', 'Place a pair or challenge');
      assert(this.pairs.length < PALETTE.length, 'Out of colors. You must challenge');
      const [a, b] = [d.a, d.b].map(x => (x || []).map(Number));
      for (const [r, c] of [a, b]) assert(isSquare(this.grid(), r, c) && !this.occupied(r, c), 'Pick two empty squares');
      assert(!(a[0] === b[0] && a[1] === b[1]), 'Pick two different squares');
      this.pairs.push([a, b]); this.placedBy.push(id);
      this.turn = this.opp(id);
      return;
    }
    if (this.phase === 'proof') {
      const ch = this.challenge;
      assert(id === ch.target, 'Only the challenged player can draw');
      if (d.type === 'giveUp') return this.endRound(ch.by, `${'gave up'}`);
      assert(d.type === 'proof', 'Draw the links');
      const err = checkPaths(this.pairs, d.paths, this.grid());
      if (err) throw new Error(err);
      this.endRound(id, 'Solved it', d.paths);
      return;
    }
    throw new Error('Not now');
  }
  view() {
    return {
      shape: this.grid(), boardName: this.boardName || 'Square', minLen: MIN_LEN, phase: this.phase, round: this.roundNo, turn: this.turn, order: this.order,
      pairs: this.pairs.map((p, i) => ({ a: p[0], b: p[1], color: PALETTE[i], by: this.placedBy[i] })),
      canChallenge: this.phase === 'place' && this.pairs.length > 0 && this.placedBy[this.placedBy.length - 1] !== this.turn,
      mustChallenge: this.phase === 'place' && (this.emptyCount() < 2 || this.pairs.length >= PALETTE.length),
      challenge: this.challenge && { by: this.challenge.by, target: this.challenge.target },
      deadlineIn: this.phase === 'proof' ? Math.max(0, this.challenge.deadline - Date.now()) : null,
      result: this.result,
      wins: this.order.map(id => ({ id, wins: this.wins[id] })), winTarget: WIN_ROUNDS,
    };
  }
}

module.exports.Class = ColorLink;
