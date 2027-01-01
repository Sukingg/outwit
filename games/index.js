// Static list so bundlers (e.g. Vercel's file tracing) include every game.
const list = [
  require('./lowest-unique'),
  require('./memory-poker'),
  require('./sniper-holdem'),
  require('./hit-stay'),
  require('./wall-go'),
  require('./word-clue'),
  require('./equation-light'),
  require('./color-link'),
  require('./secret-hitler'),
  require('./avalon'),
  require('./code-names'),
  require('./sushi-go'),
  require('./splendor'),
  require('./scout'),
  require('./bridge'),
  require('./poker'),
  require('./dixit'),
  require('./bananagrams'),
  require('./tower-of-equations'),
  require('./flag-memory'),
  require('./pattern-memory'),
];
const GAMES = Object.fromEntries(list.map(g => [g.id, g]));
module.exports = { GAMES, list: list.slice().sort((a, b) => a.order - b.order) };
