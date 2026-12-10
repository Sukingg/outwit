// Lowest Unique Number: reveal two cards, secretly play one; the lowest number nobody else played wins it.
const { assert } = require('./_util');

const ROUNDS = 12, DECK_EVERY = 6;

module.exports = {
  id: 'lowest-unique', order: 1,
  name: 'Lowest Unique',
  minPlayers: 2, maxPlayers: 8,
  blurb: 'Show two number cards, then secretly play one. The lowest number nobody else played scores.',
  rules: `<p>Everyone has cards <b>1–8</b>. Each round:</p>
<ol><li><b>Reveal:</b> pick two cards from your hand. Everyone's pair is shown at once.</li>
<li><b>Play:</b> secretly play one of your two revealed cards.</li>
<li>The <b>lowest number played by exactly one player</b> wins. That player scores the card's value and a victory token. If no number is unique, nobody scores.</li></ol>
<p>Played cards are gone. The card you revealed but didn't play is <b>locked</b> next round. Every ${DECK_EVERY} rounds everyone gets a fresh 1–8 hand.</p>
<p>After ${ROUNDS} rounds the most points wins. Ties go to more victory tokens, then whoever won a round most recently.</p>`,
  create(players, opts) { return new LowestUnique(players, opts); },
};

class LowestUnique {
  constructor(players, api) {
    this.order = players.map(p => p.id);
    this.p = {};
    for (const pl of players) this.p[pl.id] = { hand: [], locked: null, pair: null, play: null, score: 0, tokens: 0, lastWin: -1 };
    this.round = 0; this.history = []; this.phase = 'reveal'; this.last = null;
    this.newRound();
  }
  get playerIds() { return this.order; }
  newRound() {
    this.round++;
    if ((this.round - 1) % DECK_EVERY === 0) for (const id of this.order) { this.p[id].hand = [1, 2, 3, 4, 5, 6, 7, 8]; this.p[id].locked = null; }
    for (const id of this.order) { this.p[id].pair = null; this.p[id].play = null; }
    this.phase = 'reveal';
  }
  available(id) { const s = this.p[id]; return s.hand.filter(c => c !== s.locked); }
  action(id, d) {
    const s = this.p[id];
    if (d.type === 'reveal') {
      assert(this.phase === 'reveal', 'Not the reveal step');
      assert(!s.pair, 'Already revealed');
      const pair = (d.cards || []).map(Number);
      const av = this.available(id);
      if (av.length < 2) { assert(pair.length === 1 && av.includes(pair[0]), 'Pick your last card'); }
      else assert(pair.length === 2 && pair[0] !== pair[1] && pair.every(c => av.includes(c)), 'Pick two different cards you can use');
      s.pair = pair.sort((a, b) => a - b);
      if (this.order.every(i => this.p[i].pair)) this.phase = 'play';
    } else if (d.type === 'play') {
      assert(this.phase === 'play', 'Not the play step');
      assert(s.play == null, 'Already played');
      const c = Number(d.card);
      assert(s.pair.includes(c), 'Play one of your revealed cards');
      s.play = c;
      if (this.order.every(i => this.p[i].play != null)) this.resolve();
    } else if (d.type === 'next') {
      assert(this.phase === 'result', 'Round not over');
      if (this.round >= ROUNDS) this.phase = 'over'; else this.newRound();
    } else throw new Error('Unknown action');
  }
  resolve() {
    const counts = {};
    for (const id of this.order) counts[this.p[id].play] = (counts[this.p[id].play] || 0) + 1;
    const uniques = Object.keys(counts).map(Number).filter(n => counts[n] === 1).sort((a, b) => a - b);
    let winner = null;
    if (uniques.length) {
      winner = this.order.find(id => this.p[id].play === uniques[0]);
      const w = this.p[winner]; w.score += uniques[0]; w.tokens++; w.lastWin = this.round;
    }
    const plays = {};
    for (const id of this.order) {
      const s = this.p[id];
      plays[id] = { pair: s.pair, play: s.play };
      s.hand = s.hand.filter(c => c !== s.play);
      s.locked = s.pair.find(c => c !== s.play) ?? null;
    }
    this.last = { round: this.round, plays, winner, value: winner ? uniques[0] : null };
    this.history.push(this.last);
    this.phase = 'result';
  }
  standings() {
    return this.order.map(id => ({ id, score: this.p[id].score, tokens: this.p[id].tokens, lastWin: this.p[id].lastWin }))
      .sort((a, b) => b.score - a.score || b.tokens - a.tokens || b.lastWin - a.lastWin);
  }
  view(me) {
    const s = this.p[me];
    return {
      round: this.round, rounds: ROUNDS, phase: this.phase, deckEvery: DECK_EVERY,
      me: s ? { hand: s.hand, locked: s.locked, pair: s.pair, play: s.play, available: this.available(me) } : null,
      players: this.order.map(id => ({
        id, score: this.p[id].score, tokens: this.p[id].tokens,
        revealed: !!this.p[id].pair, played: this.p[id].play != null,
        pair: this.phase !== 'reveal' ? this.p[id].pair : null,
        cardsLeft: this.p[id].hand.length,
      })),
      last: this.phase === 'result' || this.phase === 'over' ? this.last : null,
      standings: this.standings(),
    };
  }
}

module.exports.Class = LowestUnique;
