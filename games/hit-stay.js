// Hit or Stay: a betting card game. Get your total as close to a dice-rolled limit as you can without going over.
const { assert, shuffle } = require('./_util');

const START = 30, TURN_MS = 30000;
// 35 cards: one 7, two 6s ... seven 1s, plus seven -1s
const DECK = [[7, 1], [6, 2], [5, 3], [4, 4], [3, 5], [2, 6], [1, 7], [-1, 7]];
const anteFor = r => (r <= 16 ? Math.ceil(r / 2) : 13 + 5 * Math.floor((r - 17) / 2));
const sum = cs => cs.reduce((a, b) => a + b, 0);

module.exports = {
  id: 'hit-stay', order: 3.5,
  name: 'Hit or Stay',
  minPlayers: 2, maxPlayers: 8,
  blurb: 'A dice roll sets the limit. Bet, draw, and get your total closest to it without going over. Last player with chips wins.',
  rules: `<p>Everyone starts with <b>${START} chips</b>. The deck has 35 cards: one 7, two 6s, three 5s, four 4s, five 3s, six 2s, seven 1s and <b>seven −1s</b>.</p>
<ol><li><b>Ante.</b> Everyone pays the ante: 1 in rounds 1–2, 2 in rounds 3–4, and so on up to 8 in rounds 15–16, then 13, 18, 23… (+5 every two rounds). It never exceeds the smallest stack.</li>
<li><b>Limit.</b> An eight-sided die sets this round's limit: <b>5 to 12</b>.</li>
<li><b>Deal.</b> Everyone gets 3 cards and <b>shows one</b> of them. The other two stay hidden.</li>
<li><b>Betting.</b> Check, call, raise or fold, in turn. Nobody can bet more than the smallest stack still in, so there are no side pots.</li>
<li><b>Hit or stay.</b> In turn, take one more face-up card (<i>hit</i>) or stop (<i>stay</i>). Keep going round until everyone stays. You may hit even when over.</li>
<li><b>Betting</b> again, then the <b>showdown</b>.</li></ol>
<p><b>Showdown:</b> the total closest to the limit <b>without going over</b> takes the pot. Any hand over the limit loses to every hand at or under it; if everyone is over, the smallest overshoot wins. Equal totals: <b>more cards wins</b>. Still equal: split the pot.</p>
<p>At 0 chips you're out. <b>Last player standing wins.</b> Each turn has ${TURN_MS / 1000} seconds; run out and you check (or fold if you owe) or stay.</p>`,
  create(players) { return new HitStay(players); },
};

class HitStay {
  constructor(players) {
    this.order = players.map(p => p.id);
    this.chips = Object.fromEntries(this.order.map(id => [id, START]));
    this.first = Math.floor(Math.random() * this.order.length) - 1;
    this.round = 0; this.outAt = {};
    this.newRound();
  }
  alive() { return this.order.filter(id => this.chips[id] > 0); }
  newRound() {
    const alive = this.alive();
    if (alive.length <= 1) { this.phase = 'over'; this.turn = null; return; }
    this.round++;
    do { this.first = (this.first + 1) % this.order.length; } while (this.chips[this.order[this.first]] <= 0);
    this.deck = []; for (const [n, k] of DECK) for (let i = 0; i < k; i++) this.deck.push(n); shuffle(this.deck);
    this.limit = 5 + Math.floor(Math.random() * 8);
    this.in = alive.slice();
    this.ante = Math.min(anteFor(this.round), ...alive.map(id => this.chips[id]));
    this.pot = 0; this.result = null;
    for (const id of this.in) { this.chips[id] -= this.ante; this.pot += this.ante; }
    this.hand = {}; this.hits = {}; this.showIdx = {}; this.stayed = new Set();
    for (const id of this.in) { this.hand[id] = [this.deck.pop(), this.deck.pop(), this.deck.pop()]; this.hits[id] = []; }
    this.phase = 'show'; this.turn = null; this.deadline = Date.now() + TURN_MS;
  }
  seatAfter(idx, pool = this.in) {
    for (let k = 1; k <= this.order.length; k++) { const id = this.order[(idx + k) % this.order.length]; if (pool.includes(id)) return id; }
    return null;
  }
  firstOf(pool) { return this.seatAfter(this.first - 1, pool); }
  setTurn(id) { this.turn = id; this.deadline = Date.now() + TURN_MS; }
  canAct(id) { return this.in.includes(id) && this.chips[id] > 0; }

  // ---- betting (same no-side-pot scheme as Sniper Hold'em)
  startBetting(street) {
    this.phase = 'bet'; this.street = street;
    this.bet = { current: 0, contrib: Object.fromEntries(this.in.map(id => [id, 0])), acted: new Set() };
    const actors = this.in.filter(id => this.canAct(id));
    if (actors.length < 2) return this.endBetting();
    this.setTurn(this.firstOf(actors));
  }
  maxTotal() { return Math.min(...this.in.map(id => this.chips[id] + this.bet.contrib[id])); }
  put(id, n) { n = Math.min(n, this.chips[id]); this.chips[id] -= n; this.bet.contrib[id] += n; this.pot += n; }
  endBetting() {
    if (this.street === 1) this.startDraw();
    else this.showdown();
  }
  startDraw() {
    this.phase = 'draw';
    if (!this.deck.length) return this.startBetting(2);
    this.setTurn(this.firstOf(this.in));
  }
  nextDrawer(after) {
    const pool = this.in.filter(id => !this.stayed.has(id));
    if (!pool.length || !this.deck.length) { this.turn = null; return this.startBetting(2); }
    this.setTurn(this.seatAfter(this.order.indexOf(after), pool));
  }

  tick(now) {
    if (this.deadline == null || now < this.deadline) return false;
    if (this.phase === 'show') {
      for (const id of this.in) if (this.showIdx[id] == null) this.showIdx[id] = 0;
      this.startBetting(1); return true;
    }
    if (this.phase === 'bet' && this.turn) {
      const owe = this.bet.current - this.bet.contrib[this.turn];
      this.action(this.turn, { type: owe > 0 ? 'fold' : 'check' }); return true;
    }
    if (this.phase === 'draw' && this.turn) { this.action(this.turn, { type: 'stay' }); return true; }
    return false;
  }
  waitingOn() { return this.phase === 'show' ? this.in.filter(id => this.showIdx[id] == null) : []; }
  nextDeadline() { return ['show', 'bet', 'draw'].includes(this.phase) ? this.deadline : null; }

  action(id, d) {
    if (d.type === 'next') { assert(this.phase === 'result', 'Round not over'); this.newRound(); return; }
    if (this.phase === 'show') {
      assert(d.type === 'show', 'Pick a card to show');
      assert(this.in.includes(id), "You're not in this round");
      assert(this.showIdx[id] == null, 'Already shown');
      const i = Number(d.index); assert([0, 1, 2].includes(i), 'Pick one of your three cards');
      this.showIdx[id] = i;
      if (this.in.every(x => this.showIdx[x] != null)) this.startBetting(1);
      return;
    }
    assert(this.turn === id, 'Not your turn');
    if (this.phase === 'bet') {
      const b = this.bet; const owe = b.current - b.contrib[id];
      if (d.type === 'fold') {
        this.in = this.in.filter(x => x !== id);
        if (this.in.length === 1) return this.award([this.in[0]], 'everyone else folded');
      } else if (d.type === 'check') assert(owe === 0, 'You need to call or fold');
      else if (d.type === 'call') { assert(owe > 0, 'Nothing to call'); this.put(id, owe); }
      else if (d.type === 'raise') {
        const to = Math.floor(Number(d.to));
        assert(to > b.current, 'Raise must be above the current bet');
        assert(to <= this.maxTotal(), `Max bet is ${this.maxTotal()} (the smallest stack)`);
        this.put(id, to - b.contrib[id]); b.current = to; b.acted = new Set();
      } else throw new Error('Unknown action');
      b.acted.add(id);
      const actors = this.in.filter(x => this.canAct(x));
      if (!actors.length || actors.every(x => b.acted.has(x) && b.contrib[x] === b.current) ||
          (actors.length === 1 && b.contrib[actors[0]] >= b.current)) return this.endBetting();
      let nxt = this.seatAfter(this.order.indexOf(id)), guard = 0;
      while (!this.canAct(nxt) && guard++ < 20) nxt = this.seatAfter(this.order.indexOf(nxt));
      this.setTurn(nxt);
      return;
    }
    if (this.phase === 'draw') {
      if (d.type === 'hit') this.hits[id].push(this.deck.pop());
      else if (d.type === 'stay') this.stayed.add(id);
      else throw new Error('Hit or stay');
      return this.nextDrawer(id);
    }
    throw new Error('Not now');
  }

  cardsOf(id) { return [...this.hand[id], ...this.hits[id]]; }
  rank(id) { // higher is better: [within?, closeness, cards]
    const cs = this.cardsOf(id), t = sum(cs);
    return t <= this.limit ? [1, t, cs.length] : [0, -t, cs.length];
  }
  showdown() {
    const hands = {};
    for (const id of this.in) { const cs = this.cardsOf(id), t = sum(cs); hands[id] = { cards: cs, total: t, over: t > this.limit }; }
    const better = (a, b) => { for (let i = 0; i < 3; i++) if (a[i] !== b[i]) return a[i] - b[i]; return 0; };
    let top = null; for (const id of this.in) { const r = this.rank(id); if (!top || better(r, top) > 0) top = r; }
    const winners = this.in.filter(id => better(this.rank(id), top) === 0);
    this.award(winners, null, hands);
  }
  award(winners, note, hands = null) {
    this.turn = null;
    const share = Math.floor(this.pot / winners.length); let rem = this.pot - share * winners.length;
    // odd chips go first in turn order from this round's first player
    const ordered = winners.slice().sort((a, b) => ((this.order.indexOf(a) - this.first + this.order.length) % this.order.length) - ((this.order.indexOf(b) - this.first + this.order.length) % this.order.length));
    for (const w of ordered) this.chips[w] += share + (rem-- > 0 ? 1 : 0);
    const won = this.pot; this.pot = 0;
    const out = this.order.filter(id => this.chips[id] <= 0 && this.outAt[id] == null);
    out.forEach(id => { this.outAt[id] = this.round; });
    this.result = { winners, won, note, hands, out };
    this.phase = this.alive().length <= 1 ? 'over' : 'result';
  }

  view(me) {
    const live = this.phase === 'show' || this.phase === 'bet' || this.phase === 'draw';
    const reveal = this.result && this.result.hands;
    const shownFor = id => {
      if (!this.hand || !this.hand[id]) return null;
      if (reveal && reveal[id]) return { cards: this.cardsOf(id), hidden: 0, total: reveal[id].total, over: reveal[id].over };
      const i = this.showIdx[id];
      return { cards: [...(i == null ? [] : [this.hand[id][i]]), ...this.hits[id]], hidden: i == null ? 3 : 2 };
    };
    const mine = this.hand && this.hand[me] && this.in.includes(me) ? this.cardsOf(me) : null;
    const standings = this.order.slice().sort((a, b) => this.chips[b] - this.chips[a] || (this.outAt[b] || 1e9) - (this.outAt[a] || 1e9));
    return {
      phase: this.phase, round: this.round, limit: this.limit, ante: this.ante, pot: this.pot,
      first: this.order[this.first], turn: this.turn,
      deadlineIn: live ? Math.max(0, this.deadline - Date.now()) : null,
      deckLeft: this.deck ? this.deck.length : 0,
      myCards: mine, myBase: this.hand && this.hand[me] ? this.hand[me] : null, myShow: this.showIdx ? this.showIdx[me] ?? null : null,
      myTotal: mine ? sum(mine) : null,
      players: this.order.map(id => ({
        id, chips: this.chips[id], in: this.in.includes(id), out: this.chips[id] <= 0 && this.outAt[id] != null,
        stayed: this.stayed.has(id), shown: this.showIdx[id] != null, contrib: this.bet && this.phase === 'bet' ? this.bet.contrib[id] || 0 : 0,
        view: shownFor(id),
      })),
      bet: this.phase === 'bet' ? { current: this.bet.current, mine: this.bet.contrib[me] || 0, max: this.maxTotal(), street: this.street } : null,
      result: this.result,
      standings: this.phase === 'over' ? standings.map(id => ({ id, chips: this.chips[id] })) : null,
    };
  }
}

module.exports.Class = HitStay;
module.exports._data = { DECK };
module.exports._anteFor = anteFor;
