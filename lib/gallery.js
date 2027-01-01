// Everything each game is played with, for the admin's Cards & pieces page. Read from the games themselves, so it can't drift.
const { GAMES, list } = require('../games');
const { RANKS, SUITS } = require('../games/_util');

const range = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => from + i);
const group = (type, title, items, note) => ({ type, title, items, note });
const data = id => GAMES[id]._data;

const CONTENTS = {
  'lowest-unique': () => [group('ncard', 'Each player’s number cards', range(1, 8).map(n => ({ n })))],
  bridge: () => [group('suits', 'A standard deck: 52 cards', SUITS.map(s => RANKS.map(r => ({ r, s }))), 'Each player is dealt 13. Any one card can be called as the partner card, except one in the declarer’s own hand.')],
  poker: () => [group('suits', 'A standard deck: 52 cards', SUITS.map(s => RANKS.map(r => ({ r, s }))), 'Each player also gets 1000 chips: 10, 50, 100, 500 and 1000 chips.')],
  'memory-poker': () => [group('suits', 'A standard deck: 52 cards', SUITS.map(s => RANKS.map(r => ({ r, s }))))],
  'sniper-holdem': () => [group('pcard', 'Number cards 1–10, four of each (40 cards)', range(1, 10).map(n => ({ r: n, count: 4 })))],
  'hit-stay': () => {
    const deck = data('hit-stay').DECK;
    return [group('pcard', `The deck: ${deck.reduce((a, [, k]) => a + k, 0)} cards`, deck.map(([r, count]) => ({ r, count })))];
  },
  'word-clue': () => [group('words', `Secret words (${data('word-clue').WORDS.length})`, data('word-clue').WORDS)],
  'equation-light': () => [group('keys', 'Keys you build equations from', '0123456789+-*/^='.split(''))],
  'secret-hitler': () => {
    const { FASCISTS, POWERS } = data('secret-hitler');
    return [
      group('art', 'Role cards', [{ art: 'sh-liberal' }, { art: 'sh-fascist' }, { art: 'sh-hitler' }]),
      group('art', 'Party cards (shown after an investigation)', [{ art: 'sh-party-liberal' }, { art: 'sh-party-fascist' }]),
      group('roles', 'Policy cards (17)', [{ name: 'Liberal', side: 'good', count: 6 }, { name: 'Fascist', side: 'bad', count: 11 }]),
      group('table', 'Roles by number of players', [['Players', 'Liberals', 'Fascists', 'Hitler'], ...Object.entries(FASCISTS).map(([n, f]) => [n, n - f - 1, f, 1])]),
      group('table', 'Powers on the Fascist track', [['Players', '1st', '2nd', '3rd', '4th', '5th'],
        ...[['5–6', 'small'], ['7–8', 'medium'], ['9–10', 'large']].map(([n, size]) => [n, ...POWERS[size].map(p => p || '·')])]),
    ];
  },
  avalon: () => {
    const { EVIL, QUESTS } = data('avalon');
    return [
      group('art', 'Good', [['av-merlin', 'Sees Evil, except Mordred'], ['av-percival', 'Sees Merlin and Morgana'], ['av-servant', 'No special knowledge']].map(([art, text]) => ({ art, text }))),
      group('art', 'Evil', [['av-assassin', 'Gets one shot at naming Merlin'], ['av-morgana', 'Looks like Merlin to Percival'], ['av-mordred', 'Hidden from Merlin'], ['av-oberon', 'Evil, but alone'], ['av-minion', 'Plain Evil']].map(([art, text]) => ({ art, text }))),
      group('art', 'Loyalty cards', [{ art: 'av-good' }, { art: 'av-evil' }]),
      group('table', 'Quest team sizes', [['Players', 'Evil', 'Q1', 'Q2', 'Q3', 'Q4', 'Q5'], ...Object.entries(QUESTS).map(([n, q]) => [n, EVIL[n].length, ...q])]),
    ];
  },
  'code-names': () => [group('words', `Board words (${data('code-names').WORDS.length})`, data('code-names').WORDS)],
  'sushi-go': () => {
    const { COUNTS } = data('sushi-go');
    return [group('sushi', `The deck: ${Object.values(COUNTS).reduce((a, b) => a + b, 0)} cards`, Object.entries(COUNTS).map(([card, count]) => ({ card, count })))];
  },
  splendor: () => {
    const { makeDeck, NOBLES } = data('splendor');
    return [
      ...[0, 1, 2].map(t => { const deck = makeDeck(t).sort((a, b) => a.id.localeCompare(b.id)); return group('gems', `Level ${t + 1} cards (${deck.length})`, deck); }),
      group('nobles', `Nobles (${NOBLES.length}), 3 points each`, NOBLES),
    ];
  },
  scout: () => {
    const cards = data('scout').deckFor(5).map(([a, b]) => [Math.min(a, b), Math.max(a, b)]).sort((x, y) => x[0] - y[0] || x[1] - y[1]);
    return [group('scout', `The deck: ${cards.length} two-ended cards`, cards, 'With 3 or 4 players a few are left out.')];
  },
  'tower-of-equations': () => [
    group('blocks', 'Number blocks: three in every game, from 1 to 9', ['1', '2', '3', '4', '5', '6', '7', '8', '9']),
    group('blocks', 'Operator blocks: six in every game', ['+3', '-2', '*5', '/2', '+8', '-6'], 'Add and subtract take 1–9; multiply and divide take 2–5. Every game has at least one of each kind.'),
  ],
  'pattern-memory': () => {
    const { TILES, PALETTES } = data('pattern-memory'), board = pal => 'p' + pal + Array.from({ length: 16 }, (_, i) => i % TILES).join('');
    // fixed examples (so the gallery doesn't change on every visit): three kinds of tile mixed by a little counter
    const example = (pal, kinds, n) => { let x = n * 7919; return 'p' + pal + Array.from({ length: 16 }, () => { x = (x * 1103515245 + 12345) % 2147483648; return kinds[(x >> 8) % 3]; }).join(''); };
    return [
      group('patterns', `The tiles: ${TILES} shapes`, Array.from({ length: TILES }, (_, t) => 'p' + (t % PALETTES) + String(t).repeat(16)),
        'Every pattern is a 4 × 4 board of these. The first two are blank and solid; the diamond is drawn in a second accent colour.'),
      group('patterns', `The colour sets: ${PALETTES}`, Array.from({ length: PALETTES }, (_, p) => board(p)), 'Each pairs a dark with a light so the shapes stand out. Colours never give the answer away: wrong answers use the same colours.'),
      group('patterns', 'A few made-up examples', [[0, [3, 5, 6]], [1, [1, 2, 7]], [2, [0, 4, 3]], [3, [2, 6, 1]], [4, [7, 0, 5]], [5, [4, 3, 2]]].map(([pal, kinds], n) => example(pal, kinds, n + 1)),
        'A new set is made for every round and never reused in a game, so there is no end of them. Any two patterns in a round differ in at least 6 of the 16 tiles.'),
    ];
  },
  'flag-memory': () => {
    const { NAMES } = data('flag-memory');
    return [group('flags', `The flags: ${Object.keys(NAMES).length} countries`, Object.entries(NAMES).map(([code, name]) => ({ code, name })),
      'Every game uses these. Ten flash by in each round and five of them come back in a grid of thirty. A flag turns up again in the same game only once most of the others have been used.')];
  },
  bananagrams: () => {
    const { COUNTS } = data('bananagrams');
    return [group('tiles', `The bag: ${Object.values(COUNTS).reduce((a, b) => a + b, 0)} letter tiles`, Object.entries(COUNTS).map(([letter, count]) => ({ letter, count })), 'The quick bag has half of each letter, rounded down (65 tiles).')];
  },
  dixit: () => [
    ...[['dreams', 'Dreams pack: drawings'], ['paintings', 'Paintings pack: artworks'], ['science', 'Science plates pack'], ['engravings', 'Engravings pack'], ['alchemy', 'Alchemy & stars pack'],
      ['labels', 'Labels pack'], ['places', 'Strange places pack'], ['mosaics', 'Mosaics & frescoes pack']]
      .map(([id, name]) => group('images', `${name}: ${GAMES.dixit._packs[id].length} cards`, GAMES.dixit._packs[id])),
  ],
};

const gallery = () => list.map(g => ({ id: g.id, name: g.name, groups: CONTENTS[g.id] ? CONTENTS[g.id]() : [] }));
module.exports = { gallery };
