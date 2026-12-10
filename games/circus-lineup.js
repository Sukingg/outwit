// Circus Lineup: your hand order is fixed. Perform a stronger run or set than the one on the table, or recruit a card from it.
const { assert, shuffle } = require('./_util');

// A card is [top, bottom]; only the top number counts. Flipping swaps them.
function deckFor(n) {
  const cards = [];
  for (let a = 1; a <= 10; a++) for (let b = a + 1; b <= 10; b++) {
    if (n === 3 && b === 10) continue;
    if (n === 4 && a === 9 && b === 10) continue;
    cards.push(Math.random() < 0.5 ? [a, b] : [b, a]);
  }
  return shuffle(cards);
}
const flip = c => [c[1], c[0]];
// 'set' (all equal) or 'run' (consecutive, either direction), else null
function kind(cards) {
  const v = cards.map(c => c[0]);
  if (!v.length) return null;
  if (v.every(x => x === v[0])) return { type: 'set', size: v.length, low: v[0] };
  const step = v[1] - v[0];
  if (Math.abs(step) === 1 && v.every((x, i) => !i || x - v[i - 1] === step)) return { type: 'run', size: v.length, low: Math.min(...v) };
  return null;
}
// More cards wins, then a set beats a run, then the higher lowest number
function beats(a, b) {
  if (!b) return true;
  if (a.size !== b.size) return a.size > b.size;
  if (a.type !== b.type && a.size > 1) return a.type === 'set';
  return a.low > b.low;
}

module.exports = {
  id: 'circus-lineup', order: 14,
  name: 'Circus Lineup',
  minPlayers: 3, maxPlayers: 5,
  blurb: 'Your hand order is fixed. Perform a stronger run or set, or recruit a card to build one.',
  rules: `<p>Each card has two numbers; the <b>big top one</b> counts. You <b>can't reorder</b> your hand. Before the round starts you may flip your whole hand once.</p>
<p>On your turn do one:</p>
<ul><li><b>Perform:</b> play <b>neighbouring</b> cards that make a set (same number) or a run (1-2-3 or 3-2-1) stronger than the one on the table. More cards wins, then a set beats a run, then the higher lowest number. You collect the beaten cards, 1 point each.</li>
<li><b>Recruit:</b> take a card from either end of the table set, flip it if you like, and put it anywhere in your hand. The set's owner gets 1 point.</li>
<li><b>Recruit & Perform</b> (once per round): recruit, then perform straight away.</li></ul>
<p>The round ends when someone empties their hand, or everyone else recruits and it's the set owner's turn again. Lose 1 point per card left in hand (the unbeaten owner doesn't). One round per player.</p>`,
  create(players) { return new CircusLineup(players); },
  _kind: kind, _beats: beats,
};

class CircusLineup {
  constructor(players) {
    this.order = players.map(p => p.id);
    this.total = Object.fromEntries(this.order.map(id => [id, 0]));
    this.round = 0; this.last = null; this.winners = null;
    this.deal();
  }
  deal() {
    this.round++;
    const deck = deckFor(this.order.length), size = Math.floor(deck.length / this.order.length);
    this.hands = Object.fromEntries(this.order.map(id => [id, deck.splice(0, size)]));
    this.taken = Object.fromEntries(this.order.map(id => [id, 0]));
    this.tokens = Object.fromEntries(this.order.map(id => [id, 0]));
    this.usedBoth = []; this.ready = []; this.active = null; this.owner = null;
    this.turnIdx = (this.round - 1) % this.order.length; this.phase = 'ready';
  }
  get turn() { return this.order[this.turnIdx]; }
  scout(hand, d) { // returns the new hand and what is left on the table
    assert(this.active && this.active.length, 'There is nothing to recruit');
    assert(d.end === 'left' || d.end === 'right', 'Take a card from one end');
    const rest = this.active.slice();
    let card = d.end === 'left' ? rest.shift() : rest.pop();
    if (d.flip) card = flip(card);
    const at = Number(d.at);
    assert(Number.isInteger(at) && at >= 0 && at <= hand.length, 'Choose where it goes');
    const next = hand.slice(); next.splice(at, 0, card);
    return { hand: next, rest };
  }
  show(hand, table, d) {
    const from = Number(d.from), count = Number(d.count);
    assert(Number.isInteger(from) && Number.isInteger(count) && from >= 0 && count >= 1 && from + count <= hand.length, 'Pick neighbouring cards');
    const cards = hand.slice(from, from + count), k = kind(cards);
    assert(k, 'Those cards aren’t a set or a run');
    assert(beats(k, table && table.length ? kind(table) : null), 'That doesn’t beat the set on the table');
    return { cards, rest: [...hand.slice(0, from), ...hand.slice(from + count)] };
  }
  action(id, d) {
    assert(this.hands[id], 'You are not in this game');
    if (d.type === 'next') { assert(this.phase === 'roundEnd', 'Not yet'); return this.deal(); }
    if (this.phase === 'ready') {
      assert(d.type === 'ready' && !this.ready.includes(id), 'Already ready');
      if (d.flip) this.hands[id] = this.hands[id].map(flip).reverse();
      this.ready.push(id);
      if (this.ready.length === this.order.length) this.phase = 'play';
      return;
    }
    assert(this.phase === 'play', 'Not now');
    assert(this.turn === id, 'Not your turn');
    // Work everything out first, so a refused move changes nothing
    let hand = this.hands[id], table = this.active, scouted = false, shown = null;
    if (d.type === 'scout' || d.type === 'scoutShow') {
      if (d.type === 'scoutShow') assert(!this.usedBoth.includes(id), 'Recruit & Perform is once per round');
      ({ hand, rest: table } = this.scout(hand, d)); scouted = true;
    }
    if (d.type === 'show' || d.type === 'scoutShow') shown = this.show(hand, table, d);
    assert(scouted || shown, 'Perform or recruit');
    if (scouted) { this.tokens[this.owner]++; this.active = table; this.hands[id] = hand; }
    if (d.type === 'scoutShow') this.usedBoth.push(id);
    if (shown) {
      this.taken[id] += table ? table.length : 0;
      this.hands[id] = shown.rest; this.active = shown.cards; this.owner = id;
      if (!shown.rest.length) return this.endRound(id);
    }
    this.turnIdx = (this.turnIdx + 1) % this.order.length;
    if (!shown && this.turn === this.owner) this.endRound(this.owner);
  }
  endRound(winner) {
    const points = {};
    for (const id of this.order) {
      points[id] = this.taken[id] + this.tokens[id] - (id === winner ? 0 : this.hands[id].length);
      this.total[id] += points[id];
    }
    this.last = { round: this.round, ender: winner, points };
    if (this.round < this.order.length) { this.phase = 'roundEnd'; return; }
    const top = Math.max(...this.order.map(id => this.total[id]));
    this.winners = this.order.filter(id => this.total[id] === top);
    this.phase = 'over';
  }
  view(me) {
    return {
      phase: this.phase, round: this.round, rounds: this.order.length, order: this.order, turn: this.turn,
      hand: this.hands[me] || null, ready: this.ready, active: this.active, owner: this.owner,
      players: this.order.map(id => ({ id, cards: this.hands[id].length, taken: this.taken[id], tokens: this.tokens[id], total: this.total[id], usedBoth: this.usedBoth.includes(id) })),
      last: this.last, winners: this.winners,
    };
  }
}

module.exports.Class = CircusLineup;
