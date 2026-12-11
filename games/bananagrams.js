// Bananagrams: everyone races to build their own crossword from the same bag of letter tiles.
// Each player's layout lives on their own phone; the server holds the tiles and checks the layout when someone calls "Peel".
const { assert, shuffle } = require('./_util');
const { isWord } = require('../lib/dictionary');

// The standard 144 tiles. The quick bag is half of each letter, rounded down (65 tiles).
const COUNTS = { A: 13, B: 3, C: 3, D: 6, E: 18, F: 3, G: 4, H: 3, I: 12, J: 2, K: 2, L: 5, M: 3, N: 8, O: 11, P: 3, Q: 2, R: 9, S: 6, T: 9, U: 6, V: 3, W: 3, X: 2, Y: 3, Z: 2 };
const bag = quick => Object.entries(COUNTS).flatMap(([l, n]) => Array(quick ? Math.floor(n / 2) : n).fill(l));
const startTiles = (players, quick) => (quick ? 10 : players <= 4 ? 21 : players <= 6 ? 15 : 11);
const SPAN = 40; // layouts are sent as [row, column, letter] with both numbers in 0..SPAN

const same = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);

// Checks a layout against the tiles a player holds. Throws a message a person can act on.
function checkLayout(hand, cells) {
  assert(Array.isArray(cells) && cells.length <= 144, 'Place your tiles on the board first');
  const at = new Map();
  for (const c of cells) {
    assert(Array.isArray(c) && Number.isInteger(c[0]) && Number.isInteger(c[1]) && c[0] >= 0 && c[1] >= 0 && c[0] <= SPAN && c[1] <= SPAN && /^[A-Z]$/.test(c[2]), 'That layout isn’t valid');
    assert(!at.has(c[0] + ',' + c[1]), 'That layout isn’t valid');
    at.set(c[0] + ',' + c[1], c[2]);
  }
  const used = [...at.values()].sort(), mine = hand.slice().sort();
  assert(used.length >= 2, 'Place your tiles on the board first');
  if (!same(used, mine)) {
    const left = mine.slice();
    const extra = used.filter(l => { const i = left.indexOf(l); if (i < 0) return true; left.splice(i, 1); return false; });
    assert(!extra.length, 'You’re using a tile you don’t hold');
    assert(false, left.length === 1 ? 'You still have 1 tile to place' : `You still have ${left.length} tiles to place`);
  }
  // all one connected piece
  const [first] = at.keys(), seen = new Set([first]), todo = [first];
  while (todo.length) {
    const [r, c] = todo.pop().split(',').map(Number);
    for (const k of [`${r - 1},${c}`, `${r + 1},${c}`, `${r},${c - 1}`, `${r},${c + 1}`]) if (at.has(k) && !seen.has(k)) { seen.add(k); todo.push(k); }
  }
  assert(seen.size === at.size, 'Your tiles must all join up in one piece');
  // every run of two or more letters, across and down, must be a word
  const words = new Set();
  for (const [key] of at) {
    const [r, c] = key.split(',').map(Number);
    for (const [dr, dc] of [[0, 1], [1, 0]]) {
      if (at.has(`${r - dr},${c - dc}`)) continue; // not the start of a run
      let w = '', i = 0;
      while (at.has(`${r + dr * i},${c + dc * i}`)) w += at.get(`${r + dr * i},${c + dc * i}`), i++;
      if (w.length > 1) words.add(w);
    }
  }
  assert(words.size > 0, 'Make some words first');
  const bad = [...words].filter(w => !isWord(w));
  assert(!bad.length, `Not a word: ${bad.slice(0, 4).join(', ')}${bad.length > 4 ? '…' : ''}`);
  return [...words];
}

module.exports = {
  id: 'bananagrams', order: 8,
  name: 'Bananagrams',
  minPlayers: 2, maxPlayers: 8,
  options: { label: 'Bag', choices: [
    { id: 'full', name: 'Full', note: '144 tiles, a long game' },
    { id: 'quick', name: 'Quick', note: '65 tiles, up to 4 players', maxPlayers: 4 },
  ] },
  blurb: 'A word race. Build your own crossword from letter tiles, and grab a new tile whenever someone finishes.',
  rules: `<p>Everyone builds their <b>own crossword</b> from the same bag of letter tiles. Nobody waits for a turn: it's a race.</p>
<ol><li>Everyone starts with the same number of tiles (21 for up to 4 players, 15 for 5–6, 11 for 7–8).</li>
<li>Place your tiles on your board so they <b>all join up</b> and every run of letters, across and down, is a real word.</li>
<li>When all your tiles are used, tap <b>Peel</b>. If your board is right, <b>everyone takes one more tile</b> from the bag, and you all keep building. If a word isn't valid, you're told which one.</li>
<li>Stuck with a hard letter? <b>Dump</b> it: put one tile back and take three. Rearranging your board is always allowed.</li></ol>
<p><b>Winning:</b> once the bag has fewer tiles than there are players, nobody can peel any more. The first player to use <b>every tile</b> in a valid board wins.</p>
<p class="muted">Words are checked against the ENABLE word list (public domain). Proper names and abbreviations aren't words.</p>`,
  create(players, api = {}) { return new Bananagrams(players, api.option === 'quick'); },
  _data: { COUNTS },
  _check: checkLayout,
};

class Bananagrams {
  constructor(players, quick) {
    this.quick = quick;
    this.order = players.map(p => p.id);
    this.pool = shuffle(bag(quick));
    this.start = startTiles(this.order.length, quick);
    assert(this.pool.length - this.start * this.order.length >= this.order.length, 'Too many players for this bag');
    this.hand = Object.fromEntries(this.order.map(id => [id, this.pool.splice(0, this.start).sort()]));
    this.phase = 'play'; this.winners = []; this.layout = null; this.peels = 0; this.last = null; this.dumps = 0;
  }
  action(id, d) {
    assert(this.phase === 'play', 'The game is over');
    assert(this.hand[id], 'You are not in this game');
    if (d.type === 'dump') {
      const letter = String(d.letter || '').toUpperCase();
      assert(this.hand[id].includes(letter), 'You don’t hold that tile');
      assert(this.pool.length >= 3, 'Fewer than 3 tiles are left in the bag');
      const got = this.pool.splice(0, 3);
      this.hand[id].splice(this.hand[id].indexOf(letter), 1);
      this.hand[id].push(...got); this.hand[id].sort();
      this.pool.splice(Math.floor(Math.random() * (this.pool.length + 1)), 0, letter); // back into the bag, not straight back to you
      this.dumps++; this.last = { by: id, kind: 'dump', n: this.dumps };
      return;
    }
    assert(d.type === 'peel', 'Not now');
    checkLayout(this.hand[id], d.grid);
    if (this.pool.length < this.order.length) { // nobody can peel: this is the finish
      this.phase = 'over'; this.winners = [id]; this.layout = d.grid.map(c => [c[0], c[1], c[2]]);
      this.last = { by: id, kind: 'bananas' };
      return;
    }
    for (const p of this.order) this.hand[p] = [...this.hand[p], this.pool.pop()].sort();
    this.peels++; this.last = { by: id, kind: 'peel', n: this.peels };
  }
  view(me) {
    return {
      phase: this.phase, quick: this.quick,
      pool: this.pool.length, finale: this.pool.length < this.order.length,
      hand: this.hand[me] || null,
      tiles: this.order.map(id => ({ id, n: this.hand[id].length })),
      last: this.last, peels: this.peels,
      winners: this.winners, layout: this.phase === 'over' ? this.layout : null,
    };
  }
}

module.exports.Class = Bananagrams;
