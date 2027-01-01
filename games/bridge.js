// Bridge (hidden partner): players bid for a contract, the declarer names a card, and whoever holds it is the declarer's secret partner.
// Everyone plays their own hand (no dummy). A fixed number of deals, scored per player.
const { assert, deck52, RANKS } = require('./_util');

const DEALS = 4;
const STRAINS = ['C', 'D', 'H', 'S', 'N']; // lowest to highest
const SYMBOL = { C: '♣', D: '♦', H: '♥', S: '♠' };
const SUIT_ORDER = ['♠', '♥', '♦', '♣'];
const NAME = { C: 'clubs', D: 'diamonds', H: 'hearts', S: 'spades', N: 'no trump' };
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
  // partners are hidden, so every other player is a possible opponent: double anyone else's bid, redouble only your own
  if (call === 'X') return high && high.seat !== seat && dblState(auction, high) === 0 ? null : 'You can only double another player’s bid that isn’t already doubled';
  if (call === 'XX') return high && high.seat === seat && dblState(auction, high) === 1 ? null : 'You can only redouble when your own bid has been doubled';
  if (!/^[1-7][CDHSN]$/.test(call)) return 'That isn’t a bid';
  return !high || bidValue(parse(call)) > bidValue(high) ? null : 'Your bid must be higher than the last bid';
}
function auctionOver(auction) {
  const n = auction.length;
  if (n >= 4 && auction.slice(-3).every(a => a.call === 'P') && highBid(auction)) return true;
  return n === 4 && auction.every(a => a.call === 'P');
}
// Who wins a trick: the highest trump, else the highest card of the suit led. `plays` is [{seat, card}] in order.
function trickWinner(plays, trump) {
  const led = plays[0].card.s, t = trump && trump !== 'N' ? SYMBOL[trump] : null;
  const strength = c => (c.s === t ? 100 : c.s === led ? 0 : -100) + rankOf(c);
  return plays.reduce((best, p) => (strength(p.card) > strength(best.card) ? p : best)).seat;
}

// Score for the declarer side: positive if the contract makes, negative (the defenders' gain) if it fails. Nobody is vulnerable.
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
  blurb: 'Classic trick-taking with a hidden partner. Win the bid, call a card, and find out who holds it as you play.',
  rules: `<p>Four players, each for themselves at first. A standard 52-card deck, 13 cards each. The game is ${DEALS} deals, and the dealer moves on each time.</p>
<p><b>Bidding.</b> Starting with the dealer, each player in turn passes or bids. A bid is a number of tricks above six (1 to 7) and a trump suit or no trump, and must beat the last bid: a higher number, or the same number in a higher strain (clubs, diamonds, hearts, spades, no trump). You may <b>double</b> anyone else's bid, and the bidder may <b>redouble</b>. The auction ends after three passes following a bid. If all four pass, the hand is thrown in and dealt again.</p>
<p><b>Calling a partner.</b> The player who made the winning bid is the <b>declarer</b>. They name any one card of the 52, for example the ace of spades. Everyone is told the card, but not who holds it. Whoever holds it is the declarer's secret partner and privately sees "you are the partner". The other two players don't know. The declarer can't call a card from their own hand, so the partner is always one of the other three players.</p>
<p><b>Play.</b> There is no dummy: everyone plays their own hand, and the declarer leads the first trick. You must <b>follow suit</b> if you can. The highest trump wins a trick, or the highest card of the suit led if no trump was played. The partner is revealed to everyone when the called card is played.</p>
<p><b>Scoring</b> (nobody is vulnerable). The declarer and partner need the bid number plus six tricks between them. Contract tricks: 20 each in clubs or diamonds, 30 in hearts or spades, 40 then 30 each in no trump; doubled x2, redoubled x4. Making a contract also scores 300 for game (100 or more contract points) or 50 for a part-score, 500 for a small slam (6), 1000 for a grand slam (7), and 50 or 100 for making it doubled or redoubled. Overtricks score the trick value (100 each doubled, 200 redoubled). Each undertrick costs the declarer side 50, or doubled 100, then 200, 200, then 300 each (redoubled is twice that). The hand's points go to <b>each</b> player on the declarer side, and the defenders each score the same amount the other way, so a failed contract pays the defenders. Highest personal total after ${DEALS} deals wins; a tie is shared.</p>`,
  create(players) { return new Bridge(players); },
  _bidValue: bidValue, _legalError: legalError, _auctionOver: auctionOver, _trickWinner: trickWinner, _score: score, _highBid: highBid, _dblState: dblState,
};

class Bridge {
  constructor(players) {
    this.order = players.map(p => p.id);
    this.total = [0, 0, 0, 0]; // per player, in seat order
    this.deals = DEALS; this.dealNo = 0; this.dealer = -1; this.history = []; this.winners = null; this.last = null;
    this.deal();
  }
  seatOf(id) { return this.order.indexOf(id); }
  deal() {
    this.dealNo = this.history.length + 1;
    this.dealer = (this.dealer + 1) % 4;
    const deck = deck52();
    this.hands = this.order.map((_, i) => deck.slice(i * 13, i * 13 + 13));
    this.auction = []; this.contract = null; this.trick = []; this.lastTrick = null; this.tricksWon = [0, 0, 0, 0];
    this.called = null; this.partnerSeat = null; this.revealed = false; this.played = 0; this.result = null;
    this.turnSeat = this.dealer; this.phase = 'bidding';
  }
  get turn() { return this.phase === 'call' ? this.order[this.contract.declarer] : this.order[this.turnSeat]; }
  legalCards(seat) {
    const hand = this.hands[seat];
    if (!this.trick.length) return hand.slice();
    const led = this.trick[0].card.s, follow = hand.filter(c => c.s === led);
    return follow.length ? follow : hand.slice();
  }
  sideSeats() { return [this.contract.declarer, this.partnerSeat]; }
  action(id, d) {
    const seat = this.seatOf(id);
    assert(seat >= 0, 'You are not in this game');
    if (d.type === 'next') {
      assert(this.phase === 'handEnd', 'Not yet');
      return this.deal();
    }
    if (this.phase === 'bidding') return this.bid(seat, d);
    if (this.phase === 'call') return this.callCard(seat, d);
    assert(this.phase === 'play', 'Not now');
    assert(d.type === 'play', 'Play a card');
    assert(this.turnSeat === seat, 'Not your turn');
    const c = d.card && this.hands[seat].find(x => x.r === d.card.r && x.s === d.card.s);
    assert(c, 'That card isn’t in your hand');
    assert(this.legalCards(seat).includes(c), `You must follow suit (${this.trick[0] ? this.trick[0].card.s : ''})`);
    this.hands[seat] = this.hands[seat].filter(x => x !== c);
    this.trick.push({ seat, card: c });
    if (!this.revealed && c.r === this.called.r && c.s === this.called.s) this.revealed = true; // the partner shows themselves
    if (this.trick.length < 4) { this.turnSeat = (this.turnSeat + 1) % 4; return; }
    const winner = trickWinner(this.trick, this.contract.strain);
    this.tricksWon[winner]++; this.played++;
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
    // the declarer is whoever made the winning bid, and must now call a card
    this.contract = { level: high.level, strain: high.strain, declarer: high.seat, dbl: dblState(this.auction, high) };
    this.phase = 'call';
  }
  callCard(seat, d) {
    assert(seat === this.contract.declarer, 'Only the declarer calls a card');
    assert(d.type === 'call', 'Call a card for your partner');
    const card = d.card && deck52().find(x => x.r === d.card.r && x.s === d.card.s);
    assert(card, 'That isn’t a card');
    const holder = this.hands.findIndex(h => h.some(x => x.r === card.r && x.s === card.s));
    assert(holder !== seat, 'You can’t call a card from your own hand');
    this.called = { r: card.r, s: card.s }; this.partnerSeat = holder; this.revealed = false;
    this.turnSeat = seat; this.phase = 'play'; // the declarer leads
  }
  endHand() {
    const c = this.contract, side = this.sideSeats();
    const made = side.reduce((n, s) => n + this.tricksWon[s], 0), pts = score(c, made);
    const gain = this.order.map((_, s) => (side.includes(s) ? pts : -pts));
    gain.forEach((g, s) => { this.total[s] += g; });
    this.revealed = true;
    this.result = { passedOut: false, dealNo: this.dealNo, level: c.level, strain: c.strain, dbl: c.dbl, declarer: this.order[c.declarer],
      partner: this.order[this.partnerSeat], called: this.called, tricks: made, need: c.level + 6, made: made >= c.level + 6, points: pts, gain };
    this.last = this.result; this.history.push(this.result); this.phase = 'handEnd';
    if (this.history.length < DEALS) return;
    const top = Math.max(...this.total); // the last hand: the highest total wins, a tie is shared
    this.winners = this.order.filter((_, s) => this.total[s] === top);
    this.phase = 'over';
  }
  view(me) {
    const seat = this.seatOf(me), c = this.contract, playing = this.phase === 'play' || this.phase === 'handEnd' || this.phase === 'over';
    const mine = seat >= 0 ? this.hands[seat] : null;
    const myTurnBid = this.phase === 'bidding' && this.turnSeat === seat, high = highBid(this.auction);
    const showPartner = this.revealed && this.partnerSeat != null;
    return {
      phase: this.phase, deal: this.dealNo, deals: DEALS, order: this.order, seat, dealer: this.order[this.dealer],
      turn: ['bidding', 'play', 'call'].includes(this.phase) ? this.turn : null, total: this.total,
      auction: this.auction.map(a => ({ id: this.order[a.seat], call: a.call })),
      high: high ? { level: high.level, strain: high.strain, by: this.order[high.seat], dbl: dblState(this.auction, high) } : null,
      can: myTurnBid ? { double: !legalError(this.auction, seat, 'X'), redouble: !legalError(this.auction, seat, 'XX') } : null,
      contract: c ? { level: c.level, strain: c.strain, dbl: c.dbl, declarer: this.order[c.declarer] } : null,
      // the called card is public; who holds it is not until it is played
      called: this.called, partner: showPartner ? this.order[this.partnerSeat] : null, revealed: this.revealed,
      youPartner: !!c && this.called != null && seat >= 0 && seat === this.partnerSeat,
      hand: mine ? sortHand(mine) : null, counts: Object.fromEntries(this.order.map((id, i) => [id, this.hands[i].length])),
      legal: this.phase === 'play' && this.turnSeat === seat ? this.legalCards(seat).map(x => ({ r: x.r, s: x.s })) : null,
      trick: this.trick.map(p => ({ id: this.order[p.seat], card: p.card })), lastTrick: this.lastTrick,
      tricks: this.tricksWon, playing, result: this.phase === 'handEnd' || this.phase === 'over' ? this.last : null, history: this.history, winners: this.winners,
    };
  }
}

module.exports.Class = Bridge;
module.exports._callText = callText;
