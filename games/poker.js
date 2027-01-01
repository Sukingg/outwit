// Poker (no-limit Texas Hold'em): two private cards, five shared cards, real chips, side pots. A fixed number of hands, blinds that rise, most chips wins.
const { assert, deck52, bestHand } = require('./_util');

const START = 1000, MAX_HANDS = 12;
const BLINDS = [[10, 20], [20, 40], [50, 100], [100, 200]]; // small and big blind, rising every 3 hands
const STREETS = ['Pre-flop', 'Flop', 'Turn', 'River'];
const blindsFor = hand => BLINDS[Math.min(BLINDS.length - 1, Math.floor((hand - 1) / 3))];

module.exports = {
  id: 'poker', order: 3.7,
  name: 'Poker',
  minPlayers: 2, maxPlayers: 8,
  blurb: "No-limit Texas Hold'em with real chips. Bluff, raise and go all in. Most chips after 12 hands wins.",
  rules: `<p>Everyone starts with <b>${START} chips</b>. You get <b>2 private cards</b>, and <b>5 shared cards</b> are turned over in stages. Your hand is the best 5 cards out of your 2 and the 5 shared ones.</p>
<p>Hand ranks, best first: <b>Straight flush, Four of a kind, Full house, Flush, Straight, Three of a kind, Two pair, One pair, High card</b>.</p>
<ol><li>The dealer button moves round. The two players after it post the <b>small and big blind</b> (forced bets). The blinds go up every 3 hands.</li>
<li><b>Pre-flop:</b> each player gets 2 cards, then betting starts with the player after the big blind.</li>
<li><b>Flop</b> (3 shared cards), <b>turn</b> (1 more) and <b>river</b> (the last one), each followed by a round of betting, starting left of the dealer.</li>
<li>On your turn you can <b>fold</b> (give up the hand), <b>check</b> (bet nothing, if nobody has bet), <b>call</b> (match the bet), or <b>raise</b> (bet more). You can raise as much as you like, up to <b>all in</b>. A raise must be at least as big as the last raise.</li>
<li><b>Showdown:</b> if more than one player is left after the river, the best hand takes the pot. If everyone else folds, you win without showing your cards.</li></ol>
<p>If you can't cover a bet you can go all in, and you can only win the part of the pot you matched. The rest forms a <b>side pot</b> for the others. Split pots share evenly.</p>
<p>The game is ${MAX_HANDS} hands, or until one player has all the chips. Most chips at the end wins. Out of chips means you're out.</p>`,
  create(players) { return new Poker(players); },
  _blindsFor: blindsFor, _START: START, _MAX_HANDS: MAX_HANDS,
};

class Poker {
  constructor(players) {
    this.order = players.map(p => p.id);
    this.chips = Object.fromEntries(this.order.map(id => [id, START]));
    this.hand = 0; this.dealer = -1; this.final = false; this.result = null; this.phase = 'bet';
    this.deal();
  }
  at(i) { return this.order[(i % this.order.length + this.order.length) % this.order.length]; }
  live() { return this.order.filter(id => this.dealt[id] && !this.folded[id]); }
  canAct() { return this.live().filter(id => !this.allIn[id]); }
  deal() {
    this.hand++;
    const n = this.order.length;
    const has = i => this.chips[this.order[i % n]] > 0;
    let d = this.dealer; do { d++; } while (!has(d));
    this.dealer = d % n;
    const deck = deck52();
    this.dealt = {}; this.hole = {}; this.folded = {}; this.allIn = {}; this.bet = {}; this.total = {};
    for (const id of this.order) {
      this.dealt[id] = this.chips[id] > 0; this.folded[id] = false; this.allIn[id] = false; this.bet[id] = 0; this.total[id] = 0;
      if (this.dealt[id]) this.hole[id] = [deck.pop(), deck.pop()];
    }
    this.deck = deck; this.board = []; this.street = 0; this.result = null; this.phase = 'bet'; this.acted = [];
    const [sb, bb] = blindsFor(this.hand), seats = this.order.map((_, i) => i).filter(i => this.dealt[this.order[i]]);
    const after = (from, k = 1) => { let i = from, left = k; while (left) { i = (i + 1) % n; if (this.dealt[this.order[i]]) left--; } return i; };
    const small = seats.length === 2 ? this.dealer : after(this.dealer), big = after(small);
    this.post(this.order[small], sb); this.post(this.order[big], bb);
    this.current = Math.max(this.bet[this.order[small]], this.bet[this.order[big]]); this.minRaise = bb; this.bb = bb;
    this.blinds = { small: this.order[small], big: this.order[big], sb, bb };
    this.turnSeat = big; this.advance(big); // blinds can leave nobody to act (everyone all in)
  }
  post(id, amt) { const a = Math.min(amt, this.chips[id]); this.chips[id] -= a; this.bet[id] += a; this.total[id] += a; if (!this.chips[id]) this.allIn[id] = true; }
  get pot() { return this.order.reduce((n, id) => n + this.total[id], 0); }
  get turn() { return this.phase === 'bet' ? this.order[this.turnSeat] : null; }
  needs(id, others) { return this.dealt[id] && !this.folded[id] && !this.allIn[id] && (this.bet[id] < this.current || (!this.acted.includes(id) && others)); }
  nextActor(from) {
    const others = this.canAct().length > 1, n = this.order.length;
    for (let k = 1; k <= n; k++) { const i = (from + k) % n; if (this.needs(this.order[i], others)) return i; }
    return null;
  }
  toCall(id) { return Math.min(this.chips[id], this.current - this.bet[id]); }
  minTo(id) { return Math.min(this.bet[id] + this.chips[id], this.current + this.minRaise); }
  action(id, d) {
    assert(this.order.includes(id), 'You are not in this game');
    if (d.type === 'next') {
      assert(this.phase === 'result', 'Not yet');
      if (this.final) { this.phase = 'over'; return; }
      return this.deal();
    }
    assert(this.phase === 'bet', 'Not now');
    assert(this.turn === id, 'Not your turn');
    if (d.type === 'fold') this.folded[id] = true;
    else if (d.type === 'check') assert(this.bet[id] === this.current, 'You can’t check: there is a bet to match');
    else if (d.type === 'call') {
      assert(this.bet[id] < this.current, 'Nothing to call: check instead');
      this.post(id, this.current - this.bet[id]);
    } else if (d.type === 'raise') {
      const to = Number(d.to), max = this.bet[id] + this.chips[id];
      assert(Number.isInteger(to), 'Enter a whole number of chips');
      assert(to <= max, `You only have ${this.chips[id]} chips`);
      assert(to > this.current, `A raise must be more than ${this.current}`);
      assert(!this.acted.includes(id), 'Nobody raised a full amount, so you can only call or fold');
      assert(to >= this.current + this.minRaise || to === max, `The smallest raise is to ${this.current + this.minRaise}, or go all in`);
      const size = to - this.current;
      this.post(id, to - this.bet[id]);
      this.current = to;
      if (size >= this.minRaise) { this.minRaise = size; this.acted = []; } // a full raise lets everyone act again
    } else throw new Error('Fold, check, call or raise');
    if (!this.acted.includes(id)) this.acted.push(id);
    this.advance(this.turnSeat);
  }
  // Move on after a move: next player, next street, or the end of the hand.
  advance(from) {
    for (;;) {
      const live = this.live();
      if (live.length === 1) return this.award(live[0]);
      const nxt = this.nextActor(from);
      if (nxt != null) { this.turnSeat = nxt; return; }
      if (this.street === 3) return this.showdown();
      this.street++;
      const cards = this.street === 1 ? 3 : 1;
      for (let i = 0; i < cards; i++) this.board.push(this.deck.pop());
      for (const id of this.order) this.bet[id] = 0;
      this.current = 0; this.minRaise = this.bb; this.acted = [];
      from = this.dealer; // first to act is the next live player after the dealer
    }
  }
  finish(won, shown, note) {
    for (const id of Object.keys(won)) this.chips[id] += won[id];
    const standing = this.order.filter(id => this.chips[id] > 0);
    this.final = this.hand >= MAX_HANDS || standing.length <= 1;
    this.phase = 'result';
    this.result = { hand: this.hand, won, shown, note, pot: this.pot, board: this.board.slice() };
  }
  award(id) { this.finish({ [id]: this.pot }, null, 'Everyone else folded'); }
  showdown() {
    const live = this.live(), score = {};
    for (const id of live) score[id] = bestHand(this.hole[id].concat(this.board));
    const cmpS = (a, b) => { for (let i = 0; i < Math.max(a.length, b.length); i++) { const x = (a[i] || 0) - (b[i] || 0); if (x) return x; } return 0; };
    const levels = [...new Set(this.order.map(id => this.total[id]).filter(t => t > 0))].sort((a, b) => a - b);
    const won = {}; let prev = 0;
    const seatOrder = k => this.order.map((_, i) => this.at(this.dealer + 1 + i)).filter(id => k.includes(id)); // the odd chip goes to the first winner left of the dealer
    levels.forEach(level => {
      const pot = this.order.reduce((n, id) => n + Math.max(0, Math.min(this.total[id], level) - prev), 0);
      let eligible = live.filter(id => this.total[id] >= level);
      if (!eligible.length) eligible = live;
      const top = eligible.reduce((b, id) => (!b || cmpS(score[id].score, score[b].score) > 0 ? id : b), null);
      const winners = seatOrder(eligible.filter(id => cmpS(score[id].score, score[top].score) === 0));
      const share = Math.floor(pot / winners.length); let odd = pot - share * winners.length;
      winners.forEach(id => { won[id] = (won[id] || 0) + share + (odd-- > 0 ? 1 : 0); });
      prev = level;
    });
    const shown = Object.fromEntries(live.map(id => [id, { hole: this.hole[id], label: score[id].name, best: score[id].cards }]));
    this.finish(won, shown, null);
  }
  view(me) {
    const playing = this.phase === 'bet', mine = this.hole[me], myTurn = playing && this.turn === me;
    const inHand = id => !!this.dealt[id] && !this.folded[id];
    const can = myTurn ? {
      toCall: this.toCall(me), current: this.current, mine: this.bet[me], chips: this.chips[me],
      min: this.minTo(me), max: this.bet[me] + this.chips[me],
      canRaise: this.bet[me] + this.chips[me] > this.current && !this.acted.includes(me),
    } : null;
    return {
      phase: this.phase, hand: this.hand, maxHands: MAX_HANDS, order: this.order, dealer: this.order[this.dealer], street: this.street, streetName: STREETS[this.street],
      board: this.board, pot: this.pot, blinds: this.blinds, turn: this.turn, final: this.final, start: START,
      players: this.order.map(id => ({ id, chips: this.chips[id], bet: this.bet[id], in: inHand(id), folded: !!this.folded[id] && !!this.dealt[id], allIn: !!this.allIn[id] && inHand(id), dealt: !!this.dealt[id] })),
      myHole: mine || null,
      myBest: mine && this.board.length >= 3 && inHand(me) ? bestHand(mine.concat(this.board)).name : null,
      can, result: this.result,
      standings: this.order.slice().sort((a, b) => this.chips[b] - this.chips[a]).map(id => ({ id, chips: this.chips[id] })),
    };
  }
}

module.exports.Class = Poker;
