// Static list so bundlers (e.g. Vercel's file tracing) include every game.
const list = [
  require('./lowest-unique'),
  require('./grid-poker'),
  require('./call-the-shot'),
  require('./dice-limit'),
  require('./fence-off'),
  require('./word-clue'),
  require('./sum-signals'),
  require('./dot-tangle'),
  require('./secret-tyrant'),
  require('./round-table'),
  require('./word-spies'),
  require('./sushi-pass'),
  require('./jewel-market'),
  require('./circus-lineup'),
];
const GAMES = Object.fromEntries(list.map(g => [g.id, g]));
module.exports = { GAMES, list: list.slice().sort((a, b) => a.order - b.order) };
