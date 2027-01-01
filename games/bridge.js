// Bridge: two partnerships (partners sit opposite) bid for a contract, then play 13 tricks. A fixed number of deals, scored per hand.
const { assert, deck52, RANKS } = require('./_util');

const DEALS = 4;
const STRAINS = ['C', 'D', 'H', 'S', 'N']; // lowest to highest
const SYMBOL = { C: '♣', D: '♦', H: '♥', S: '♠' };
const SUIT_ORDER = ['♠', '♥', '♦', '♣'];
const NAME = { C: 'clubs', D: 'diamonds', H: 'hearts', S: 'spades', N: 'no trump' };
const team = seat => seat % 2; // seats 0 and 2 are partners, seats 1 and 3 are partners
const rankOf = c => RANKS.indexOf(c.r);
const bidValue = b => (b.level - 1) * 5 + STRAINS.indexOf(b.strain);
const callText = c => (c === 'P' ? 'Pass' : c === 'X' ? 'Double' : c === 'XX' ? 'Redouble' : c[0] + ' ' + (c[1] === 'N' ? 'NT' : SYMBOL[c[1]]));
const parse = c => ({ level: Number(c[0]), strain: c[1] });
const sortHand = cards => cards.slice().sort((a, b) => SUIT_ORDER.indexOf(a.s) - SUIT_ORDER.indexOf(b.s) || rankOf(b) - rankOf(a));

// The call that is legal now, or an error message. `auction` is a list of { seat, call } where call is 'P', 'X', 'XX' or '1C'..'7N'.
function highBid(auction) {
  for (let i = auction.length - 1; i >= 0; i--) if (/^[1-7][CDHSN]$/.test(auction[i].call)) return { ...parse(auction[i].call), seat: auction[i].seat, at: i };
  return null;
}
function dblState(auction, high) { // 0 none, 1 doubled, 2 redoubled: only calls after the last bid count
  let d = 0;
  for (const a of auction.slice(high.at + 1)) if (a.call === 'X') d = 1; else if (a.call === 'XX') d = 2;
  return d;
}
function legalError(auction, seat, call) {
  const high = highBid(auction);
  if (call === 'P') return null;
  if (call === 'X') return high && team(high.seat) !== team(seat) && dblState(auction, high) === 0 ? null : 'You can only double an opposing bid that isn’t already doubled';
  if (call === 'XX') return high && team(high.seat) === team(seat) && dblState(auction, high) === 1 ? null : 'You can only redouble when your side’s bid has been doubled';
  if (!/^[1-7][CDHSN]$/.test(call)) return 'That isn’t a bid';
  return !high || bidValue(parse(call)) > bidValue(high) ? null : 'Your bid must be higher than the last bid';
}
function auctionOver(auction) {
  const n = auction.length;
  if (n >= 4 && auction.slice(-3).every(a => a.call === 'P') && highBid(auction)) return true;
  return n === 4 && auction.every(a => a.call === 'P');
}
// Declarer is the first of the winning side to name the winning strain
function declarerOf(auction, high) {
  const first = auction.find(a => a.call !== 'P' && a.call !== 'X' && a.call !== 'XX' && a.call[1] === high.strain && team(a.seat) === team(high.seat));
  return first.seat;
}
// Who wins a trick: the highest trump, else the highest card of the suit led. `plays` is [{seat, card}] in order.
function trickWinner(plays, trump) {
  const led = plays[0].card.s, t = trump && trump !== 'N' ? SYMBOL[trump] : null;
  const strength = c => (c.s === t ? 100 : c.s === led ? 0 : -100) + rankOf(c);
  return plays.reduce((best, p) => (strength(p.card) > strength(best.card) ? p : best)).seat;
}

// Score for the declaring side: positive if the contract makes, negative (the defenders' gain) if it fails. Nobody is vulnerable.
function score(contract, tricks) {
  const { level, strain, dbl } = contract, need = level + 6, mult = [1, 2, 4][dbl];
  if (tricks < need) {
    const down = need - tricks; let pts = 0;
    for (let i = 1; i <= down; i++) pts += dbl === 0 ? 50 : (i === 1 ? 100 : i <= 3 ? 200 : 300) * (dbl === 2 ? 2 : 1);
    return -pts;
  }
  const per = strain === 'C' || strain === 'D' ? 20 : 30;
  const base = (strain === 'N' ? 40 + 30 * (level - 1) : per * level) * mult;
  const over = tricks - need;
  let pts = base + over * (dbl === 0 ? per : dbl === 1 ? 100 : 200);
  pts += base >= 100 ? 300 : 50; // game or part-score bonus
  if (level === 6) pts += 500; else if (level === 7) pts += 1000;
  if (dbl) pts += dbl === 1 ? 50 : 100;
  return pts;
}

module.exports = {
  id: 'bridge', order: 20,
  name: 'Bridge',
  minPlayers: 4, maxPlayers: 4,
  blurb: 'Classic trick-taking in two partnerships. Bid for a contract, then win enough tricks to make it.',
  rules: `<p>Four players in two <b>partnerships</b>: partners sit opposite, so seats 1 and 3 play seats 2 and 4. A standard 52-card deck, 13 cards each. The game is ${DEALS} deals, and the dealer moves on each time.</p>
<p><b>Bidding.</b> Starting with the dealer, each player in turn passes or bids. A bid is a number of tricks above six (1 to 7) and a trump suit or no trump, and must beat the last bid: a higher number, or the same number in a higher strain (clubs, diamonds, hearts, spades, no trump). You may <b>double</b> an opposing bid, and they may <b>redouble</b>. The auction ends after three passes following a bid. If all four pass, the hand is thrown in and dealt again.</p>
<p><b>Play.</b> The <b>declarer</b> is the player on the winning side who first named the trump suit. The player to the declarer's left leads. The declarer's partner is the <b>dummy</b>: their hand is laid face up after the first lead and the declarer plays both hands. You must <b>follow suit</b> if you can. The highest trump wins a trick, or the highest card of the suit led if no trump was played.</p>
<p><b>Scoring</b> (nobody is vulnerable). Contract tricks: 20 each in clubs or diamonds, 30 in hearts or spades, 40 then 30 each in no trump; doubled x2, redoubled x4. Making a contract also scores 300 for game (100 or more contract points) or 50 for a part-score, 500 for a small slam (6), 1000 for a grand slam (7), and 50 or 100 for making it doubled or redoubled. Overtricks score the trick value (100 each doubled, 200 redoubled). Each undertrick gives the defenders 50, or doubled 100, then 200, 200, then 300 each (redoubled is twice that). Highest total after ${DEALS} deals wins.</p>`,
  create(players) { return new Bridge(players); },
  _bidValue: bidValue, _legalError: legalError, _auctionOver: auctionOver, _trickWinner: trickWinner, _score: score, _declarerOf: declarerOf, _highBid: highBid, _dblState: dblState,
};

class Bridge {
  constructor(players) {
    this.order = players.map(p => p.id);
    this.total = [0, 0]; // [seats 1 and 3, seats 2 and 4]
    this.deals = DEALS; this.dealNo = 0; this.dealer = -1; this.history = []; this.winners = null; this.last = null;
    this.deal();
  }
  seatOf(id) { return this.order.indexOf(id); }
  deal() {
    this.dealNo = this.history.length + 1;
    this.dealer = (this.dealer + 1) % 4;
    const deck = deck52();
    this.hands = this.order.map((_, i) => deck.slice(i * 13, i * 13 + 13));
    this.auction = []; this.contract = null; this.trick = []; this.lastTrick = null; this.tricksWon = [0, 0];
    this.dummyShown = false; this.played = 0; this.result = null;
    this.turnSeat = this.dealer; this.phase = 'bidding';
  }
  get turn() { return this.order[this.turnSeat]; }
  // the seat whose fingers move: the declarer plays the dummy's cards as well as their own
  get actorSeat() { return this.phase === 'play' && this.turnSeat === this.contract.dummy ? this.contract.declarer : this.turnSeat; }
  get actor() { return this.order[this.actorSeat]; }
  legalCards(seat) {
    const hand = this.hands[seat];
    if (!this.trick.length) return hand.slice();
    const led = this.trick[0].card.s, follow = hand.filter(c => c.s === led);
    return follow.length ? follow : hand.slice();
  }
  action(id, d) {
    const seat = this.seatOf(id);
    assert(seat >= 0, 'You are not in this game');
    if (d.type === 'next') {
      assert(this.phase === 'handEnd', 'Not yet');
      return this.deal();
    }
    if (this.phase === 'bidding') return this.bid(seat, d);
    assert(this.phase === 'play', 'Not now');
    assert(d.type === 'play', 'Play a card');
    assert(this.actorSeat === seat, 'Not your turn');
    const c = d.card && this.hands[this.turnSeat].find(x => x.r === d.card.r && x.s === d.card.s);
    assert(c, 'That card isn’t in the hand you are playing');
    assert(this.legalCards(this.turnSeat).includes(c), `You must follow suit (${this.trick[0] ? this.trick[0].card.s : ''})`);
    this.hands[this.turnSeat] = this.hands[this.turnSeat].filter(x => x !== c);
    this.trick.push({ seat: this.turnSeat, card: c });
    if (this.played === 0 && this.trick.length === 1) this.dummyShown = true; // dummy goes down after the opening lead
    if (this.trick.length < 4) { this.turnSeat = (this.turnSeat + 1) % 4; return; }
    const winner = trickWinner(this.trick, this.contract.strain);
    this.tricksWon[team(winner)]++; this.played++;
    this.lastTrick = { plays: this.trick.map(p => ({ id: this.order[p.seat], card: p.card })), winner: this.order[winner] };
    this.trick = []; this.turnSeat = winner;
    if (this.played === 13) this.endHand();
  }
  bid(seat, d) {
    assert(this.turnSeat === seat, 'Not your turn');
    let call;
    if (d.type === 'pass') call = 'P';
    else if (d.type === 'double') call = 'X';
    else if (d.type === 'redouble') call = 'XX';
    else if (d.type === 'bid') call = String(Number(d.level)) + String(d.strain);
    else throw new Error('Bid, double or pass');
    const err = legalError(this.auction, seat, call); assert(!err, err);
    this.auction.push({ seat, call });
    if (!auctionOver(this.auction)) { this.turnSeat = (this.turnSeat + 1) % 4; return; }
    const high = highBid(this.auction);
    if (!high) { // everyone passed: nothing is scored and the same number of deals remain
      this.result = { passedOut: true, dealNo: this.dealNo };
      this.last = this.result; this.phase = 'handEnd'; return;
    }
    const declarer = declarerOf(this.auction, high);
    this.contract = { level: high.level, strain: high.strain, declarer, dummy: (declarer + 2) % 4, dbl: dblState(this.auction, high) };
    this.turnSeat = (declarer + 1) % 4; this.phase = 'play';
  }
  endHand() {
    const c = this.contract, dt = team(c.declarer), made = this.tricksWon[dt];
    const pts = score(c, made), gain = [0, 0];
    gain[pts >= 0 ? dt : 1 - dt] = Math.abs(pts);
    this.total[0] += gain[0]; this.total[1] += gain[1];
    this.result = { passedOut: false, dealNo: this.dealNo, level: c.level, strain: c.strain, dbl: c.dbl, declarer: this.order[c.declarer], tricks: made, need: c.level + 6, made: made >= c.level + 6, gain };
    this.last = this.result; this.history.push(this.result); this.phase = 'handEnd';
    if (this.history.length < DEALS) return;
    const [a, b] = this.total; // the last hand: the higher total wins, a tie is shared
    this.winners = [0, 1, 2, 3].filter(s => a === b || team(s) === (a > b ? 0 : 1)).map(s => this.order[s]);
    this.phase = 'over';
  }
  view(me) {
    const seat = this.seatOf(me), c = this.contract, playing = this.phase !== 'bidding';
    const dummyHand = c && this.dummyShown && this.phase === 'play' ? this.hands[c.dummy] : null;
    const mine = seat >= 0 ? this.hands[seat] : null;
    const actor = this.phase === 'play' && this.actorSeat === seat;
    const high = highBid(this.auction), myTurnBid = this.phase === 'bidding' && this.turnSeat === seat;
    return {
      phase: this.phase, deal: this.dealNo, deals: DEALS, order: this.order, seat, dealer: this.order[this.dealer],
      turn: this.phase === 'bidding' || this.phase === 'play' ? this.turn : null, actor: this.phase === 'play' ? this.actor : null,
      teams: [[this.order[0], this.order[2]], [this.order[1], this.order[3]]], total: this.total,
      auction: this.auction.map(a => ({ id: this.order[a.seat], call: a.call })),
      high: high ? { level: high.level, strain: high.strain, by: this.order[high.seat], dbl: dblState(this.auction, high) } : null,
      can: myTurnBid ? { double: !legalError(this.auction, seat, 'X'), redouble: !legalError(this.auction, seat, 'XX') } : null,
      contract: c && playing ? { level: c.level, strain: c.strain, dbl: c.dbl, declarer: this.order[c.declarer], dummy: this.order[c.dummy] } : null,
      hand: mine ? sortHand(mine) : null, counts: Object.fromEntries(this.order.map((id, i) => [id, this.hands[i].length])),
      dummy: dummyHand ? sortHand(dummyHand) : null,
      legal: actor ? this.legalCards(this.turnSeat).map(x => ({ r: x.r, s: x.s })) : null,
      trick: this.trick.map(p => ({ id: this.order[p.seat], card: p.card })), lastTrick: this.lastTrick,
      tricks: this.tricksWon, result: this.phase === 'handEnd' || this.phase === 'over' ? this.last : null, history: this.history, winners: this.winners,
    };
  }
}

module.exports.Class = Bridge;
module.exports._callText = callText;
