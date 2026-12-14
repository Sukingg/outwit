// Pattern Memory: the same game as Flag Memory with made-up patterns instead of flags. Ten patterns flash past, one second
// each, twice over. Then a grid of 25 appears with only five of them in it, and everyone taps the five they remember.
// A pattern is just a short code, "p" + a colour set + 16 tiles ("p3" + "0120…"), and every phone draws it the same way
// (public/pattern-art.js), so there are no pictures to license and no end of new ones. Patterns have no names.
const { shuffle } = require('./_util');
const { MemoryGame, SHOWN, KEPT, LEAD_MS, FLAG_MS, PICK_MS, REVEAL_MS } = require('./_memory');

const GRID = 25; // a 5 × 5 grid to pick from
const CELLS = 16, TILES = 8, PALETTES = 6; // a 4 × 4 board; 8 kinds of tile; 6 colour sets
const SHOWN_APART = 8, OTHERS_APART = 6;   // how many of the 16 tiles two patterns must differ in (colours don't count)
const LOOKALIKES = 6;                      // wrong answers made by changing a few tiles of a pattern that was shown
const rand = n => Math.floor(Math.random() * n);
const pick = list => list[rand(list.length)];

const key = (pal, tiles) => 'p' + pal + tiles.join('');
const parse = k => ({ pal: Number(k[1]), tiles: k.slice(2).split('').map(Number) });
const diff = (a, b) => a.reduce((n, t, i) => n + (t !== b[i]), 0);

// A fresh pattern: three kinds of tile mixed over the board, none of them rare and none of them taking over.
function fresh() {
  for (;;) {
    const kinds = shuffle([...Array(TILES).keys()]).slice(0, 3);
    const tiles = Array.from({ length: CELLS }, () => pick(kinds));
    const counts = kinds.map(k => tiles.filter(t => t === k).length);
    if (Math.min(...counts) >= 3 && Math.max(...counts) <= 8) return { pal: rand(PALETTES), tiles };
  }
}
// A look-alike: the same colours and most of the same board, with `n` tiles changed.
function mutate(p, n) {
  const tiles = p.tiles.slice(), kinds = [...new Set(tiles)];
  for (const i of shuffle([...Array(CELLS).keys()]).slice(0, n)) {
    const options = [...kinds, ...shuffle([...Array(TILES).keys()]).slice(0, 2)].filter(t => t !== tiles[i]);
    tiles[i] = pick(options);
  }
  return { pal: p.pal, tiles };
}
const fine = p => { const c = new Set(p.tiles); return c.size >= 3 && Math.max(...[...c].map(k => p.tiles.filter(t => t === k).length)) <= 9; };

// Deal one round. `used` holds the patterns already seen in this game (as codes); none comes back.
function deal(used) {
  const old = used.map(k => parse(k).tiles);
  const fresher = (p, others, apart) => !old.some(t => diff(t, p.tiles) === 0) && others.every(o => diff(o.tiles, p.tiles) >= apart);
  const make = (make1, others, apart) => { // tries hard, and only then settles for patterns that are a little closer
    for (let relax = 0; relax <= 3; relax++) for (let t = 0; t < 400; t++) { const p = make1(); if (fine(p) && fresher(p, others, apart - relax)) return p; }
    throw new Error('Could not make a pattern');
  };
  const shown = [];
  while (shown.length < SHOWN) shown.push(make(fresh, shown, SHOWN_APART));
  const kept = shuffle(shown.slice()).slice(0, KEPT);
  const decoys = [];
  while (decoys.length < LOOKALIKES) decoys.push(make(() => mutate(pick(shown), 6 + rand(3)), [...shown, ...decoys], OTHERS_APART));
  // the rest are new boards; half of them in a colour set that was shown, so colour alone never gives the answer away
  while (decoys.length < GRID - KEPT) decoys.push(make(() => { const p = fresh(); if (rand(2)) p.pal = pick(shown).pal; return p; }, [...shown, ...decoys], OTHERS_APART));
  const code = p => key(p.pal, p.tiles), S = shown.map(code), K = kept.map(code), D = decoys.map(code);
  // Two passes, the second in a different order (and never starting on the pattern the first pass ended on).
  const first = shuffle(S.slice());
  let second; do second = shuffle(S.slice()); while (second[0] === first[SHOWN - 1] || second.every((c, i) => c === first[i]));
  return { shown: S, kept: K, seq: [...first, ...second], grid: shuffle([...K, ...D]), seen: [...S, ...D] };
}

module.exports = {
  id: 'pattern-memory', order: 8.6,
  name: 'Pattern Memory',
  minPlayers: 1, maxPlayers: 50,
  options: { label: 'Rounds', choices: [
    { id: '5', name: '5 rounds', note: 'About 7 minutes' },
    { id: '3', name: '3 rounds', note: 'About 4 minutes' },
  ] },
  options2: { label: 'Scoring', choices: [
    { id: 'standard', name: 'Standard', note: '+1 for each correct pick, wrong picks cost nothing' },
    { id: 'hard', name: 'Hard', note: '+1 for each correct pick, −1 for each wrong pick' },
  ] },
  blurb: 'Ten patterns flash by, twice. Then spot the five that were among them in a grid of 25.',
  rules: `<p>Each round, <b>10 patterns</b> flash by on everyone’s phone, <b>one second each</b>. Then it all happens <b>again</b> with the same ten in a different order.</p>
<p>Next, a <b>5 × 5 grid</b> of 25 patterns appears. Only <b>5</b> of the ten you saw are in it; the other 20 are new. Tap the <b>5 you remember</b> and press Submit. You have 30 seconds, and everyone plays at once.</p>
<p><b>Scoring</b> has two settings, chosen by the host:<br><b>Standard:</b> +1 for each correct pattern, up to 5 a round. Wrong taps cost nothing, but you only have 5 taps.<br><b>Hard:</b> +1 for each correct pattern and <b>−1</b> for each wrong one, so a round is worth anywhere from −5 to +5.<br>Patterns you picked but didn’t submit still count when time runs out.</p>
<p><b>Perfect round bonus:</b> find <b>all 5</b> and you earn <b>1 extra point</b>, so a perfect round is worth 6 on either setting. A sparkling ring appears around you, and there’s confetti for everyone.</p>
<p>After the last round, the highest total wins. Every pattern is made up on the spot, so you can’t have seen it before, and some of the wrong answers are near copies of ones you saw. Look at the shapes, not just the colours.</p>
<p><b>On your own?</b> You can play solo too: your goal is a high score out of 30 (5 rounds) or 18 (3 rounds), and the best one on your phone is kept. On Hard, every wrong pick loses a point.</p>
<p><b>High scores:</b> every finished <b>5-round</b> game can get on the shared top-ten list (tap <b>High scores</b> in the rules, or look at the end of a game). Only scores are shown, never names; your own entries say “You”. Standard and Hard have their own lists.</p>`,
  create(players, opts = {}) { const g = new PatternMemory(players, Number(opts.option) === 3 ? 3 : 5); g.hard = opts.option2 === 'hard'; return g; },
  _data: { SHOWN, KEPT, GRID, LEAD_MS, FLAG_MS, PICK_MS, REVEAL_MS, CELLS, TILES, PALETTES, SHOWN_APART, OTHERS_APART }, _deal: deal, _parse: parse, _diff: diff,
};

class PatternMemory extends MemoryGame {
  get noun() { return 'pattern'; }
  get board() { return 'pattern-memory:5:' + (this.hard ? 'hard' : 'standard'); }
  get penalty() { return !!this.hard; } // only on Hard
  dealRound(used) { return deal(used); }
}

module.exports.Class = PatternMemory;
