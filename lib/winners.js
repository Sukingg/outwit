// Who won a finished game, as a list of player ids (empty for a draw). Used for the winner screen.
const best = (ids, score) => { const top = Math.max(...ids.map(score)); return ids.filter(id => score(id) === top); };

const RULES = {
  'lowest-unique': g => [g.standings()[0].id],
  'memory-poker': g => best(g.order, id => g.score[id]),
  'sniper-holdem': g => best(g.order, id => g.chips[id]),
  poker: g => best(g.order, id => g.chips[id]),
  'hit-stay': g => best(g.order, id => g.chips[id]),
  'wall-go': g => { const s = g.scores(g.regions()); return best(g.order, id => s[id].total * 100 + s[id].biggest); },
  'word-clue': g => best(g.order, id => g.score[id]),
  'equation-light': g => (g.result && g.result.winners) || [],
  'color-link': g => best(g.order, id => g.wins[id]),
  'secret-hitler': g => g.order.filter(id => (g.role[id] === 'liberal') === (g.winner === 'liberal')),
  avalon: g => g.order.filter(id => ['merlin', 'percival', 'servant'].includes(g.role[id]) === (g.winner === 'good')),
  bananagrams: g => g.winners,
  'tower-of-equations': g => g.winners,
  'flag-memory': g => g.winners,
  'pattern-memory': g => g.winners,
  'code-names': g => g.order.filter(id => g.team[id] === g.winner),
};

function winners(gameId, inst) {
  const out = RULES[gameId] ? RULES[gameId](inst) : inst.winners;
  return Array.isArray(out) ? out : [];
}
module.exports = { winners };
