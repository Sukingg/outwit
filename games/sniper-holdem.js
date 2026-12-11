// Sniper Hold'em: Hold'em with number cards 1-10, where players can "snipe" (disqualify) a hand before showdown.
const { assert, shuffle, combos, cmp } = require('./_util');

const START = 30, ANTE = 1, MAX_HANDS = 12;
const CATS = ['High card', 'Pair', 'Two pair', 'Three of a kind', 'Straight', 'Full house', 'Four of a kind'];

function eval5(v) {
  v = v.slice().sort((a, b) => b - a);
  const counts = {}; v.forEach(x => counts[x] = (counts[x] || 0) + 1);
  const g = Object.entries(counts).map(([r, c]) => [c, +r]).sort((a, b) => b[0] - a[0] || b[1] - a[1]);
  const kick = g.map(x => x[1]);
  if (g[0][0] === 4) return [6, ...kick];
  if (g[0][0] === 3 && g[1][0] === 2) return [5, ...kick];
  if (g.length === 5 && v[0] - v[4] === 4) return [4, v[0]];
  if (g[0][0] === 3) return [3, ...kick];
  if (g[0][0] === 2 && g[1][0] === 2) return [2, ...kick];
  if (g[0][0] === 2) return [1, ...kick];
  return [0, ...v];
}
function best(cards) {
  let b = null;
  for (const c of combos(cards, 5)) { const s = eval5(c); if (!b || cmp(s, b) > 0) b = s; }
  return { score: b, cat: b[0], rank: b[1], label: describe(b[0], b[1]) };
}
function describe(cat, rank) {
  return ['High card ' + rank, 'Pair of ' + rank + 's', 'Two pair, ' + rank + 's high', 'Three ' + rank + 's', 'Straight to ' + rank, 'Full house, ' + rank + 's full', 'Four ' + rank + 's'][cat];
}

module.exports = {
  id: 'sniper-holdem', order: 3,
  name: "Sniper Hold'em",
  minPlayers: 2, maxPlayers: 8,
  blurb: "Hold'em with a twist: before the showdown, call out a hand to snipe it. A sniped hand is disqualified.",
  rules: `<p>Cards are numbers <b>1–10</b>, four of each (no suits, so no flushes). You get <b>2 private cards</b>; there are <b>4 shared cards</b>. Your hand is the best 5 of those 6.</p>
<p>Hand ranks, best first: <b>Four of a kind, Full house, Straight, Three of a kind, Two pair, Pair, High card</b>.</p>
<ol><li>Everyone antes ${ANTE} chip. Two shared cards are shown. <b>Betting round.</b></li>
<li>The other two shared cards are shown. <b>Betting round.</b></li>
<li><b>Sniping:</b> in turn, each player still in may name one exact hand, like <i>"Straight to 8"</i> or <i>"Pair of 9s"</i>, or pass. Snipes are public.</li>
<li><b>Showdown:</b> any hand that matches <b>someone else’s</b> snipe is <b>disqualified</b>; your own snipe never hits you. The best remaining hand takes the pot. If every hand is sniped, the pot carries over.</li></ol>
<p>A hand is named by its type and its key number: the four/three/pair number, the top of a straight, the higher pair, or the top card.</p>
<p>Betting is kept simple: you can never bet more than the shortest stack still in the hand, so there are no side pots. You start with ${START} chips. The game ends after ${MAX_HANDS} hands or when one player has all the chips. Most chips wins.</p>`,
  create(players, opts) { return new Sniper(players, opts); },
  _eval: best,
};

class Sniper {
  constructor(players, api) {
    this.order = players.map(p => p.id);
    this.chips = Object.fromEntries(this.order.map(id => [id, START]));
    this.dealer = -1; this.handNo = 0; this.carry = 0; this.log = [];
    this.newHand();
  }
  alive() { return this.order.filter(id => this.chips[id] > 0); }
  newHand() {
    const alive = this.alive();
    if (alive.length <= 1 || this.handNo >= MAX_HANDS) { this.phase = 'over'; return; }
    this.handNo++;
    do { this.dealer = (this.dealer + 1) % this.order.length; } while (this.chips[this.order[this.dealer]] <= 0);
    const deck = []; for (let n = 1; n <= 10; n++) for (let k = 0; k < 4; k++) deck.push(n); shuffle(deck);
    this.in = alive.slice(); // not folded
    this.hole = {}; for (const id of this.in) this.hole[id] = [deck.pop(), deck.pop()];
    this.board = [deck.pop(), deck.pop(), deck.pop(), deck.pop()];
    this.shown = 2;
    this.pot = this.carry; this.carry = 0;
    this.committed = {}; // total this hand
    for (const id of this.in) { const a = Math.min(ANTE, this.chips[id]); this.chips[id] -= a; this.pot += a; this.committed[id] = a; }
    this.snipes = []; this.result = null;
    this.street = 1; this.startBetting();
  }
  seatAfter(idx) { // order index after idx among players still in
    for (let k = 1; k <= this.order.length; k++) { const id = this.order[(idx + k) % this.order.length]; if (this.in.includes(id)) return id; }
  }
  canAct(id) { return this.in.includes(id) && this.chips[id] > 0; }
  startBetting() {
    this.phase = 'bet';
    this.bet = { current: 0, contrib: Object.fromEntries(this.in.map(id => [id, 0])), acted: new Set() };
    if (this.in.filter(id => this.canAct(id)).length < 2) return this.endBetting();
    this.turn = this.seatAfter(this.dealer);
    while (!this.canAct(this.turn)) this.turn = this.seatAfter(this.order.indexOf(this.turn));
  }
  maxTotal() { // highest total contribution this round anyone may bet to
    return Math.min(...this.in.map(id => this.chips[id] + this.bet.contrib[id]));
  }
  endBetting() {
    this.turn = null;
    if (this.street === 1) { this.street = 2; this.shown = 4; this.startBetting(); }
    else { this.phase = 'snipe'; this.snipeTurnIdx = 0; this.snipeOrder = this.snipeSeq(); this.turn = this.snipeOrder[0]; }
  }
  snipeSeq() { const out = []; let id = this.seatAfter(this.dealer); for (let k = 0; k < this.in.length; k++) { out.push(id); id = this.seatAfter(this.order.indexOf(id)); } return out; }
  put(id, n) { n = Math.min(n, this.chips[id]); this.chips[id] -= n; this.bet.contrib[id] += n; this.committed[id] += n; this.pot += n; }
  action(id, d) {
    if (d.type === 'next') { assert(this.phase === 'result', 'Hand not over'); this.newHand(); return; }
    if (this.phase === 'bet') {
      assert(this.turn === id, 'Not your turn');
      const b = this.bet; const owe = b.current - b.contrib[id];
      if (d.type === 'fold') {
        this.in = this.in.filter(x => x !== id);
        if (this.in.length === 1) return this.award([this.in[0]], 'Everyone else folded');
      } else if (d.type === 'check') { assert(owe === 0, 'You need to call or fold'); }
      else if (d.type === 'call') { assert(owe > 0, 'Nothing to call'); this.put(id, owe); }
      else if (d.type === 'raise') {
        const to = Math.floor(Number(d.to));
        assert(to > b.current, 'Raise must be above the current bet');
        assert(to <= this.maxTotal(), `Max bet is ${this.maxTotal()} (the shortest stack)`);
        this.put(id, to - b.contrib[id]); b.current = to; b.acted = new Set();
      } else throw new Error('Unknown action');
      b.acted.add(id);
      const actors = this.in.filter(x => this.canAct(x));
      if (actors.every(x => b.acted.has(x) && b.contrib[x] === b.current) || actors.length === 0 ||
          (actors.length === 1 && b.contrib[actors[0]] >= b.current)) return this.endBetting();
      let nxt = this.seatAfter(this.order.indexOf(id)), guard = 0;
      while (!this.canAct(nxt) && guard++ < 20) nxt = this.seatAfter(this.order.indexOf(nxt));
      this.turn = nxt;
      return;
    }
    if (this.phase === 'snipe') {
      assert(this.turn === id, 'Not your turn to snipe');
      if (d.type === 'snipe') {
        const cat = Number(d.cat), rank = Number(d.rank);
        assert(cat >= 0 && cat <= 6 && rank >= 1 && rank <= 10, 'Pick a hand and a number');
        this.snipes.push({ by: id, cat, rank, label: describe(cat, rank) });
      } else if (d.type === 'pass') { this.snipes.push({ by: id, pass: true }); }
      else throw new Error('Unknown action');
      this.snipeTurnIdx++;
      if (this.snipeTurnIdx >= this.snipeOrder.length) return this.showdown();
      this.turn = this.snipeOrder[this.snipeTurnIdx];
      return;
    }
    throw new Error('Not now');
  }
  showdown() {
    const hands = {};
    for (const id of this.in) {
      const b = best([...this.hole[id], ...this.board]);
      b.sniped = this.snipes.some(s => !s.pass && s.by !== id && s.cat === b.cat && s.rank === b.rank); // your own snipe never hits you
      hands[id] = b;
    }
    const live = this.in.filter(id => !hands[id].sniped);
    if (!live.length) { this.carry = this.pot; this.pot = 0; return this.finish(hands, [], 'Every hand was sniped. The pot carries over.'); }
    let top = null; for (const id of live) if (!top || cmp(hands[id].score, top) > 0) top = hands[id].score;
    const winners = live.filter(id => cmp(hands[id].score, top) === 0);
    this.award(winners, null, hands);
  }
  award(winners, note, hands = null) {
    const share = Math.floor(this.pot / winners.length); let rem = this.pot - share * winners.length;
    for (const w of winners) { this.chips[w] += share + (rem-- > 0 ? 1 : 0); }
    const won = this.pot; this.pot = 0;
    this.finish(hands, winners, note, won);
  }
  finish(hands, winners, note, won = 0) {
    this.turn = null;
    this.result = { hands, winners, note, won, hole: hands ? Object.fromEntries(this.in.map(id => [id, this.hole[id]])) : null };
    this.phase = 'result';
    if (this.alive().length <= 1 || this.handNo >= MAX_HANDS) this.result.final = true;
  }
  view(me) {
    const final = this.phase === 'over' || (this.result && this.result.final);
    return {
      phase: this.phase, hand: this.handNo, maxHands: MAX_HANDS, cats: CATS,
      dealer: this.order[this.dealer], turn: this.turn, pot: this.pot, carry: this.carry,
      board: this.board ? this.board.slice(0, this.shown) : [],
      myHole: this.hole && this.hole[me] ? this.hole[me] : null,
      myBest: this.hole && this.hole[me] && this.shown === 4 ? best([...this.hole[me], ...this.board]).label : null,
      players: this.order.map(id => ({ id, chips: this.chips[id], in: this.in ? this.in.includes(id) : false, contrib: this.bet && this.bet.contrib[id] || 0 })),
      bet: this.phase === 'bet' ? { current: this.bet.current, mine: this.bet.contrib[me] || 0, max: this.maxTotal() } : null,
      snipes: this.snipes || [],
      result: this.result,
      final,
      standings: final ? this.order.slice().sort((a, b) => this.chips[b] - this.chips[a]).map(id => ({ id, chips: this.chips[id] })) : null,
    };
  }
}

module.exports.Class = Sniper;
