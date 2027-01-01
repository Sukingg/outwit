// Each player's final score in a finished game, where the game has one: { playerId: number }, or null when it only has winners
// (hidden-role and team games). Used to rate how well people played, not just who won.
const num = x => (Number.isFinite(x) ? x : null);
const FROM = {
  'lowest-unique': g => Object.fromEntries(g.standings().map(s => [s.id, s.score])),
  'memory-poker': g => g.score,
  'sniper-holdem': g => g.chips,
  'hit-stay': g => g.chips,
  'wall-go': g => { const s = g.scores(g.regions()); return Object.fromEntries(g.order.map(id => [id, s[id].total * 100 + s[id].biggest])); },
  'word-clue': g => g.score,
  'color-link': g => g.wins,
  'sushi-go': g => g.score,
  poker: g => g.chips,
  bridge: g => Object.fromEntries(g.order.map((id, i) => [id, g.total[i]])),
  splendor: g => Object.fromEntries(g.order.map(id => [id, g.points(id)])),
  dixit: g => g.scores,
  'tower-of-equations': g => g.score,
  'flag-memory': g => g.score,
  'pattern-memory': g => g.score,
};
// Games where everyone plays their own game and the score means the same thing at any table, so it can be measured against
// everyone else's scores ever, not only against the people at the table.
const INDIVIDUAL = new Set(['flag-memory', 'pattern-memory']);

function finalScores(gameId, inst) {
  try {
    const raw = FROM[gameId] && FROM[gameId](inst);
    if (!raw) return null;
    const out = {};
    for (const [id, v] of Object.entries(raw)) { if (num(v) === null) return null; out[id] = v; }
    return out;
  } catch { return null; }
}
module.exports = { finalScores, INDIVIDUAL };
