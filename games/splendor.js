// Splendor: collect gem tokens, buy cards that make later cards cheaper, race to 15 points.
const { assert, shuffle } = require('./_util');

const GEMS = ['w', 'u', 'g', 'r', 'k']; // diamond, sapphire, emerald, ruby, onyx
const TARGET = 15, MAX_TOKENS = 10, MAX_RESERVED = 3;
const TOKENS = { 2: 4, 3: 5, 4: 7 };
// [cost, points] per tier. cost[i] is for the colour i steps along from the card's own, so every colour is balanced.
const PATTERNS = [
  [['01111', 0], ['01211', 0], ['02201', 0], ['10013', 0], ['00210', 0], ['02020', 0], ['03000', 0], ['00400', 1]],
  [['00322', 1], ['23030', 1], ['00142', 2], ['00053', 2], ['50000', 2], ['60000', 3]],
  [['03353', 3], ['00007', 4], ['30036', 4], ['30007', 5]],
];
function makeDeck(tier) {
  return shuffle(GEMS.flatMap((gem, g) => PATTERNS[tier].map(([cost, points], i) => ({
    id: `${tier}${gem}${i}`, tier, gem, points,
    cost: Object.fromEntries([...cost].map((n, k) => [GEMS[(g + k) % 5], Number(n)]).filter(([, n]) => n)),
  }))));
}
const NOBLES = GEMS.flatMap((_, i) => [
  { [GEMS[i]]: 4, [GEMS[(i + 1) % 5]]: 4 },
  { [GEMS[i]]: 3, [GEMS[(i + 1) % 5]]: 3, [GEMS[(i + 2) % 5]]: 3 },
]);
const total = tokens => Object.values(tokens).reduce((a, b) => a + b, 0);

module.exports = {
  id: 'splendor', order: 13,
  name: 'Splendor',
  minPlayers: 2, maxPlayers: 4,
  blurb: 'Collect gems, buy cards that discount your next ones, and win over the nobles. First to 15.',
  rules: `<p>On your turn do <b>one</b> of these:</p>
<ul><li>Take <b>3 gems of different colours</b>.</li>
<li>Take <b>2 of one colour</b>, if that pile has at least 4.</li>
<li><b>Reserve</b> a card (up to ${MAX_RESERVED}) and take 1 gold, which stands in for any colour.</li>
<li><b>Buy</b> a card from the table or your reserve.</li></ul>
<p>Each card you own gives a permanent <b>discount</b> of one gem of its colour. You may hold at most ${MAX_TOKENS} tokens.</p>
<p>A <b>noble</b> (3 points) visits automatically once your cards meet its requirement, one per turn.</p>
<p>When someone reaches <b>${TARGET} points</b>, the round is finished. Most points wins; a tie goes to fewer cards.</p>`,
  create(players) { return new Splendor(players); },
};

class Splendor {
  constructor(players) {
    this.order = players.map(p => p.id);
    const n = this.order.length;
    this.bank = { ...Object.fromEntries(GEMS.map(g => [g, TOKENS[n]])), o: 5 };
    this.decks = [0, 1, 2].map(makeDeck);
    this.market = this.decks.map(d => d.splice(0, 4));
    this.nobles = shuffle(NOBLES.slice()).slice(0, n + 1);
    this.p = Object.fromEntries(this.order.map(id => [id, { tokens: { w: 0, u: 0, g: 0, r: 0, k: 0, o: 0 }, cards: [], reserved: [], nobles: [] }]));
    this.turnIdx = 0; this.phase = 'turn'; this.finalRound = false; this.winners = null; this.log = [];
  }
  get turn() { return this.order[this.turnIdx]; }
  bonus(id) { const b = { w: 0, u: 0, g: 0, r: 0, k: 0 }; for (const c of this.p[id].cards) b[c.gem]++; return b; }
  points(id) { return this.p[id].cards.reduce((a, c) => a + c.points, 0) + this.p[id].nobles.length * 3; }
  // Tokens needed to buy a card, or null if the player can't afford it
  price(id, card) {
    const bonus = this.bonus(id), have = this.p[id].tokens, pay = {}; let gold = 0;
    for (const [g, n] of Object.entries(card.cost)) {
      const need = Math.max(0, n - bonus[g]), use = Math.min(need, have[g]);
      if (use) pay[g] = use;
      gold += need - use;
    }
    if (gold > have.o) return null;
    if (gold) pay.o = gold;
    return pay;
  }
  find(cardId, id) {
    for (let t = 0; t < 3; t++) { const i = this.market[t].findIndex(c => c && c.id === cardId); if (i >= 0) return { card: this.market[t][i], t, i }; }
    const i = this.p[id].reserved.findIndex(c => c.id === cardId);
    return i >= 0 ? { card: this.p[id].reserved[i], reserved: i } : null;
  }
  action(id, d) {
    assert(this.phase !== 'over', 'Game over');
    assert(this.turn === id, 'Not your turn');
    const me = this.p[id];
    if (this.phase === 'discard') {
      assert(d.type === 'discard' && me.tokens[d.gem] > 0, 'Return a token you hold');
      me.tokens[d.gem]--; this.bank[d.gem]++;
      if (total(me.tokens) <= MAX_TOKENS) this.endTurn();
      return;
    }
    if (d.type === 'take') {
      const gems = d.gems || [];
      assert(gems.length && gems.every(g => GEMS.includes(g)), 'Pick gems');
      if (gems.length === 2 && gems[0] === gems[1]) assert(this.bank[gems[0]] >= 4, 'Taking two needs a pile of at least 4');
      else {
        const available = GEMS.filter(g => this.bank[g] > 0).length;
        assert(new Set(gems).size === gems.length && gems.every(g => this.bank[g] > 0), 'Pick different colours');
        assert(gems.length === Math.min(3, available), `Take ${Math.min(3, available)} different gems`);
      }
      for (const g of gems) { this.bank[g]--; me.tokens[g]++; }
    } else if (d.type === 'reserve') {
      assert(me.reserved.length < MAX_RESERVED, `You can only reserve ${MAX_RESERVED} cards`);
      if (d.deck != null) {
        const deck = this.decks[Number(d.deck)];
        assert(deck && deck.length, 'That deck is empty');
        me.reserved.push({ ...deck.shift(), hidden: true });
      } else {
        const f = this.find(d.card, id);
        assert(f && f.reserved === undefined, 'That card isn’t on the table');
        me.reserved.push(f.card); this.market[f.t][f.i] = this.decks[f.t].shift() || null;
      }
      if (this.bank.o > 0) { this.bank.o--; me.tokens.o++; }
    } else if (d.type === 'buy') {
      const f = this.find(d.card, id);
      assert(f, 'That card isn’t available');
      const pay = this.price(id, f.card);
      assert(pay, 'You can’t afford that card yet');
      for (const [g, n] of Object.entries(pay)) { me.tokens[g] -= n; this.bank[g] += n; }
      if (f.reserved !== undefined) me.reserved.splice(f.reserved, 1);
      else this.market[f.t][f.i] = this.decks[f.t].shift() || null;
      const { hidden, ...card } = f.card;
      me.cards.push(card);
    } else if (d.type !== 'pass') throw new Error('Unknown action');
    if (total(me.tokens) > MAX_TOKENS) { this.phase = 'discard'; return; }
    this.endTurn();
  }
  endTurn() {
    const id = this.turn, bonus = this.bonus(id);
    const i = this.nobles.findIndex(n => Object.entries(n).every(([g, k]) => bonus[g] >= k));
    if (i >= 0) this.p[id].nobles.push(...this.nobles.splice(i, 1));
    if (this.points(id) >= TARGET) this.finalRound = true;
    this.turnIdx = (this.turnIdx + 1) % this.order.length;
    this.phase = 'turn';
    if (this.finalRound && this.turnIdx === 0) {
      const top = Math.max(...this.order.map(x => this.points(x)));
      const lead = this.order.filter(x => this.points(x) === top);
      const fewest = Math.min(...lead.map(x => this.p[x].cards.length));
      this.winners = lead.filter(x => this.p[x].cards.length === fewest);
      this.phase = 'over';
    }
  }
  view(me) {
    const mine = this.p[me];
    const affordable = mine ? [...this.market.flat(), ...mine.reserved].filter(c => c && this.price(me, c)).map(c => c.id) : [];
    return {
      phase: this.phase, turn: this.turn, order: this.order, bank: this.bank, nobles: this.nobles,
      market: this.market, left: this.decks.map(d => d.length), finalRound: this.finalRound, winners: this.winners, affordable,
      players: this.order.map(id => ({
        id, tokens: this.p[id].tokens, bonus: this.bonus(id), points: this.points(id), cards: this.p[id].cards.length, nobles: this.p[id].nobles.length,
        // cards reserved straight from a deck stay secret from everyone else
        reserved: this.p[id].reserved.map(c => (c.hidden && id !== me ? { tier: c.tier, secret: true } : c)),
      })),
    };
  }
}

module.exports.Class = Splendor;
module.exports._data = { makeDeck, NOBLES };
