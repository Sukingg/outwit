// Sushi Go: pick a card, pass the rest. Three rounds of drafting.
const { assert, shuffle } = require('./_util');

const ROUNDS = 3;
const HAND = { 2: 10, 3: 9, 4: 8, 5: 7 };
const COUNTS = { tempura: 14, sashimi: 14, dumpling: 14, maki1: 6, maki2: 12, maki3: 8, egg: 5, salmon: 10, squid: 5, pudding: 10, wasabi: 6, chopsticks: 4 };
const NIGIRI = { egg: 1, salmon: 2, squid: 3 };

// Points from one player's table, not counting maki (compared across players).
function tableScore(cards) {
  const n = {}; let pts = 0, wasabi = 0;
  for (const c of cards) { // order matters: wasabi triples the next nigiri
    n[c] = (n[c] || 0) + 1;
    if (c === 'wasabi') wasabi++;
    else if (NIGIRI[c]) { pts += NIGIRI[c] * (wasabi ? 3 : 1); if (wasabi) wasabi--; }
  }
  pts += Math.floor((n.tempura || 0) / 2) * 5 + Math.floor((n.sashimi || 0) / 3) * 10;
  pts += [0, 1, 3, 6, 10, 15][Math.min(5, n.dumpling || 0)];
  return pts;
}
const makiCount = cards => cards.reduce((a, c) => a + (c.startsWith('maki') ? Number(c[4]) : 0), 0);
// Share `points` between the players holding the value `best`
function share(out, values, best, points) {
  const ids = Object.keys(values).filter(id => values[id] === best);
  for (const id of ids) out[id] += Math.sign(points) * Math.floor(Math.abs(points) / ids.length);
}
function makiScores(tables) {
  const values = Object.fromEntries(Object.entries(tables).map(([id, t]) => [id, makiCount(t)]));
  const out = Object.fromEntries(Object.keys(tables).map(id => [id, 0]));
  const ranked = Object.values(values).sort((a, b) => b - a);
  if (ranked[0] > 0) {
    share(out, values, ranked[0], 6);
    const second = ranked.find(v => v < ranked[0]);
    if (second > 0 && ranked[1] !== ranked[0]) share(out, values, second, 3);
  }
  return out;
}

module.exports = {
  id: 'sushi-go', order: 12,
  name: 'Sushi Go',
  minPlayers: 2, maxPlayers: 5,
  blurb: 'Pick one dish, pass the rest. Build the tastiest plate over three quick rounds.',
  rules: `<p>Each turn everyone secretly picks <b>one card</b>, all are revealed together, and hands pass to the next player. Three rounds; the most points wins.</p>
<ul><li><b>Tempura:</b> each pair 5. <b>Sashimi:</b> each set of three 10.</li>
<li><b>Dumplings:</b> 1, 3, 6, 10, 15 for one to five.</li>
<li><b>Maki rolls:</b> most scores 6, second 3 (ties split).</li>
<li><b>Nigiri:</b> egg 1, salmon 2, squid 3. <b>Wasabi</b> triples the next nigiri you take.</li>
<li><b>Chopsticks:</b> on a later turn take two cards, and the chopsticks go back into the hand.</li>
<li><b>Pudding</b> is kept to the end: most gets 6, fewest loses 6 (no penalty with 2 players).</li></ul>`,
  create(players) { return new SushiGo(players); },
  _tableScore: tableScore, _makiScores: makiScores,
};

class SushiGo {
  constructor(players) {
    this.order = players.map(p => p.id);
    this.score = Object.fromEntries(this.order.map(id => [id, 0]));
    this.pudding = Object.fromEntries(this.order.map(id => [id, 0]));
    this.deck = shuffle(Object.entries(COUNTS).flatMap(([c, n]) => Array(n).fill(c)));
    this.round = 0; this.last = null; this.winners = null;
    this.deal();
  }
  deal() {
    this.round++;
    this.hands = Object.fromEntries(this.order.map(id => [id, this.deck.splice(0, HAND[this.order.length])]));
    this.table = Object.fromEntries(this.order.map(id => [id, []]));
    this.picks = {}; this.phase = 'pick';
  }
  action(id, d) {
    if (d.type === 'next') { assert(this.phase === 'roundEnd', 'Not yet'); return this.deal(); }
    assert(this.phase === 'pick' && d.type === 'pick', 'Not picking now');
    assert(this.hands[id], 'You are not in this game');
    assert(!this.picks[id], 'Already picked');
    const cards = (d.cards || []).map(Number), hand = this.hands[id];
    assert((cards.length === 1 || cards.length === 2) && new Set(cards).size === cards.length && cards.every(i => Number.isInteger(i) && i >= 0 && i < hand.length), 'Pick a card');
    assert(cards.length === 1 || this.table[id].includes('chopsticks'), 'You need chopsticks on your table to take two');
    this.picks[id] = cards;
    if (this.order.every(x => this.picks[x])) this.reveal();
  }
  reveal() {
    for (const id of this.order) {
      const idx = this.picks[id], hand = this.hands[id];
      const taken = idx.map(i => hand[i]);
      if (idx.length === 2) { this.table[id].splice(this.table[id].indexOf('chopsticks'), 1); hand.push('chopsticks'); }
      this.hands[id] = hand.filter((_, i) => !idx.includes(i));
      this.table[id].push(...taken);
    }
    this.picks = {};
    if (this.order.every(id => !this.hands[id].length)) return this.scoreRound();
    const hands = this.order.map(id => this.hands[id]);
    this.order.forEach((id, i) => { this.hands[id] = hands[(i - 1 + hands.length) % hands.length]; });
  }
  scoreRound() {
    const maki = makiScores(this.table), points = {};
    for (const id of this.order) {
      points[id] = tableScore(this.table[id]) + maki[id];
      this.score[id] += points[id];
      this.pudding[id] += this.table[id].filter(c => c === 'pudding').length;
    }
    this.last = { round: this.round, points, maki };
    if (this.round < ROUNDS) { this.phase = 'roundEnd'; return; }
    const out = Object.fromEntries(this.order.map(id => [id, 0]));
    const counts = Object.values(this.pudding), most = Math.max(...counts), fewest = Math.min(...counts);
    if (most !== fewest) {
      share(out, this.pudding, most, 6);
      if (this.order.length > 2) share(out, this.pudding, fewest, -6);
    }
    for (const id of this.order) this.score[id] += out[id];
    this.last.pudding = out;
    const top = Math.max(...this.order.map(id => this.score[id]));
    const lead = this.order.filter(id => this.score[id] === top);
    const sweet = Math.max(...lead.map(id => this.pudding[id]));
    this.winners = lead.filter(id => this.pudding[id] === sweet);
    this.phase = 'over';
  }
  view(me) {
    return {
      phase: this.phase, round: this.round, rounds: ROUNDS, order: this.order,
      hand: this.hands[me] || null, myPick: this.picks[me] || null, picked: Object.keys(this.picks),
      table: this.table, score: this.score, pudding: this.pudding, last: this.last, winners: this.winners,
    };
  }
}

module.exports.Class = SushiGo;
module.exports._data = { COUNTS };
