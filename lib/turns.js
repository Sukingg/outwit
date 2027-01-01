// Who a game is waiting on right now, for the "Your turn" bar. Empty between rounds and once it's over.
// `secret` names the person without saying who they are, so a hidden role isn't given away.
// `of` remembers everyone who had to move at once, so the page can tick those who have.
const missing = (ids, done) => Object.assign(ids.filter(id => !done(id)), { of: ids });

const RULES = {
  'lowest-unique': g => g.phase === 'reveal' ? missing(g.order, id => g.p[id].pair) : g.phase === 'play' ? missing(g.order, id => g.p[id].play != null) : [],
  'memory-poker': g => g.phase === 'pick' ? missing(g.contenders || g.order, id => g.picks[id]) : [],
  'sniper-holdem': g => ['bet', 'snipe'].includes(g.phase) ? [g.turn] : [],
  'hit-stay': g => g.phase === 'show' ? missing(g.in, id => g.showIdx[id] != null) : ['bet', 'draw'].includes(g.phase) ? [g.turn] : [],
  'wall-go': g => ['setup', 'play'].includes(g.phase) ? [g.turn] : [],
  'word-clue': g => g.phase === 'pick' ? missing(g.order, id => g.picks[id]) : g.phase === 'clue' ? [g.giver] : g.phase === 'guess' ? missing(g.guessers(), id => id in g.guesses) : [],
  'equation-light': g => g.phase === 'setup' ? missing(g.order, id => g.secret[id]) : g.phase === 'guess' ? missing(g.order, id => g.pending[id]) : [],
  'color-link': g => g.phase === 'place' ? [g.turn] : g.phase === 'proof' ? [g.challenge.target] : [],
  'secret-hitler': g => g.phase === 'over' ? [] : g.phase === 'vote' ? missing(g.alive(), id => id in g.votes) : g.phase === 'chanEnact' ? [g.chancellor] : [g.president],
  avalon: g => g.phase === 'propose' ? [g.leader] : g.phase === 'vote' ? missing(g.order, id => id in g.votes) : g.phase === 'quest' ? missing(g.team, id => id in g.cards)
    : g.phase === 'assassinate' ? g.order.filter(id => g.role[id] === 'assassin') : [],
  'code-names': g => g.phase === 'clue' ? [g.spy[g.turn]] : g.phase === 'guess' ? g.operatives(g.turn) : [],
  'sushi-go': g => g.phase === 'pick' ? missing(g.order, id => g.picks[id]) : [],
  poker: g => g.phase === 'bet' ? [g.turn] : [],
  bridge: g => ['bidding', 'call', 'play'].includes(g.phase) ? [g.turn] : [],
  splendor: g => g.phase === 'over' ? [] : [g.turn],
  scout: g => g.phase === 'ready' ? missing(g.order, id => g.ready.includes(id)) : g.phase === 'play' ? [g.turn] : [],
  'tower-of-equations': g => g.phase === 'build' ? [g.builder] : [], // thinking and calling is open to everyone at once
  bananagrams: () => [], // everyone plays at once, all the time
  'pattern-memory': g => g.phase === 'select' ? missing(g.order, id => g.submitted[id]) : [],
  'flag-memory': g => g.phase === 'select' ? missing(g.order, id => g.submitted[id]) : [], // watching and reading the answers is nobody's move
  dixit: g => g.phase === 'clue' ? [g.storyteller] : g.phase === 'submit' ? missing(g.order, id => g.played[id])
    : g.phase === 'vote' ? missing(g.order.filter(id => id !== g.storyteller), id => g.votes[id] != null) : [],
};

function turns(gameId, inst) { return RULES[gameId] ? RULES[gameId](inst) : []; }

// What one player is told: is it me, and who else.
function turnFor(gameId, inst, pid) {
  const ids = turns(gameId, inst);
  if (!ids.length) return null;
  const secret = gameId === 'avalon' && inst.phase === 'assassinate' ? 'the Assassin' : null;
  return { you: ids.includes(pid), others: secret ? [] : ids.filter(id => id !== pid), done: (ids.of || []).filter(id => !ids.includes(id)), secret };
}
module.exports = { turns, turnFor };
