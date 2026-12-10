// Blind Grid Poker: memorize a 4x4 grid, then build poker hands from 3 shared cards + 2 hidden grid cards.
const { assert, deck52, bestHand, cmp } = require('./_util');

const MEMO_MS = 20000, PICK_MS = 60000, ROUNDS = 5, LETTERS = 'ABCDEFGHIJKLMNOP';

module.exports = {
  id: 'grid-poker', order: 2,
  name: 'Blind Grid Poker',
  minPlayers: 2, maxPlayers: 4,
  blurb: 'Memorize 16 new cards every round in 20 seconds. Then build the best poker hand from cards you can no longer see.',
  rules: `<p>Every round, a new <b>4×4 grid</b> of playing cards is shown face up for <b>20 seconds</b>. Then the cards are flipped and labelled <b>A–P</b>.</p>
<p>Then <b>three shared cards</b> are dealt face up and everyone secretly picks <b>two letters</b> from the grid. Your five-card hand is the three shared cards plus the two grid cards you picked.</p>
<p>You have <b>60 seconds</b> to pick. Players may pick the same letters. Miss the timer and you lose the round; if nobody picks, it's a draw.</p>
<p>Best poker hand wins the round and scores 1 point. Equal hands draw (suits never break ties). Picked cards are shown at the end of the round, then the next round starts with a new grid.</p>
<p>Most points after <b>${ROUNDS} rounds</b> wins. If the lead is tied, extra rounds are played until one player wins a round. Built for 1-on-1, but up to 4 can play.</p>
<p class="muted">Hand ranks: straight flush, four of a kind, full house, flush, straight, three of a kind, two pair, pair, high card.</p>`,
  create(players) { return new MemoryPoker(players); },
};

class MemoryPoker {
  constructor(players) {
    this.order = players.map(p => p.id);
    this.score = Object.fromEntries(this.order.map(id => [id, 0]));
    this.round = 0;
    this.deal();
  }
  deal() { // every round: a fresh deck, a new grid and a new memorize phase
    this.round++;
    this.deck = deck52();
    this.grid = this.deck.splice(0, 16);
    this.community = this.deck.splice(0, 3);
    this.picks = {}; this.result = null; this.ready = new Set();
    this.phase = 'memorize';
    this.deadline = Date.now() + MEMO_MS;
  }
  tick(now) { // called by the host before reads/actions; returns true if state changed
    if (this.phase === 'memorize' && now >= this.deadline) { this.startPick(); return true; }
    if (this.phase === 'pick' && now >= this.deadline) { this.showdown(); return true; }
    return false;
  }
  nextDeadline() { return this.phase === 'memorize' || this.phase === 'pick' ? this.deadline : null; }
  startPick() { this.phase = 'pick'; this.deadline = Date.now() + PICK_MS; }
  action(id, d) {
    if (d.type === 'skipMemo') { // everyone can say "I'm ready" to start early
      assert(this.phase === 'memorize', 'Too late');
      this.ready.add(id);
      if ((this.contenders || this.order).every(i => this.ready.has(i))) this.startPick();
      return;
    }
    if (d.type === 'pick') {
      assert(this.phase === 'pick', 'Not picking now');
      assert(!this.picks[id], 'Already locked in');
      assert(!this.contenders || this.contenders.includes(id), 'Only the tied leaders play the extra round');
      const ls = (d.letters || []).map(x => String(x).toUpperCase());
      assert(ls.length === 2 && ls[0] !== ls[1] && ls.every(l => LETTERS.includes(l) && l.length === 1), 'Pick two different letters');
      this.picks[id] = ls;
      if ((this.contenders || this.order).every(i => this.picks[i])) this.showdown();
      return;
    }
    if (d.type === 'next') {
      assert(this.phase === 'result', 'Round not over');
      this.deal();
      return;
    }
    throw new Error('Unknown action');
  }
  showdown() {
    const hands = {};
    // after round 5, extra rounds are sudden death between the tied leaders only
    const inPlay = this.contenders || this.order;
    for (const id of inPlay) {
      if (!this.picks[id]) { hands[id] = { letters: [], cards: [], name: 'No pick (timed out)', score: null }; continue; }
      const cards = [...this.community, ...this.picks[id].map(l => this.grid[LETTERS.indexOf(l)])];
      const b = bestHand(cards);
      hands[id] = { letters: this.picks[id], cards: this.picks[id].map(l => this.grid[LETTERS.indexOf(l)]), name: b.name, score: b.score };
    }
    let best = null;
    for (const id of inPlay) if (hands[id].score && (!best || cmp(hands[id].score, best) > 0)) best = hands[id].score;
    const winners = best ? inPlay.filter(id => hands[id].score && cmp(hands[id].score, best) === 0) : [];
    const winner = winners.length === 1 ? winners[0] : null;
    if (winner) this.score[winner]++;
    this.result = { hands, winner, tied: winners.length > 1 ? winners : null };
    this.phase = 'result';
    if (this.round >= ROUNDS) {
      const top = Math.max(...this.order.map(id => this.score[id]));
      const leaders = this.order.filter(id => this.score[id] === top);
      if (leaders.length === 1) this.phase = 'over'; else this.contenders = leaders;
    }
  }
  view(me) {
    const showGrid = this.phase === 'memorize' || this.phase === 'over';
    return {
      phase: this.phase, round: this.round, rounds: ROUNDS, extra: this.round > ROUNDS || (this.round === ROUNDS && this.phase === 'result'),
      contenders: this.contenders || null,
      deadlineIn: this.phase === 'memorize' || this.phase === 'pick' ? Math.max(0, this.deadline - Date.now()) : null,
      grid: this.grid.map((c, i) => ({ letter: LETTERS[i], card: showGrid ? c : null })),
      community: this.phase === 'memorize' ? null : this.community,
      myPick: this.picks ? this.picks[me] || null : null,
      locked: this.order.filter(i => this.picks && this.picks[i]),
      ready: [...this.ready],
      result: this.result,
      scores: this.order.map(id => ({ id, score: this.score[id] })),
    };
  }
}

module.exports.Class = MemoryPoker;
