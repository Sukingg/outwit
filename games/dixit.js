// Dixit: give a clue for one of your pictures; not so obvious that everyone finds it, not so obscure that no one does.
// The pictures are public domain artworks and our own drawings (see docs/dixit-art.md), not the published game's cards.
const { shuffle, assert } = require('./_util');

const GOAL = 30;
// public/dixit/1-84 are public domain paintings; 85-126 and 127-150 are drawings made for Outwit (tools/draw-dixit.py);
// 151 onwards are public domain plates, engravings, photographs and labels in themed packs (see docs/dixit-art.md)
const range = (from, n) => Array.from({ length: n }, (_, i) => from + i);
const PAINTINGS = range(1, 84), DREAMS = [...range(85, 42), ...range(127, 24)];
const THEMED = { // [first card, how many]
  science: [151, 43], engravings: [194, 44], alchemy: [238, 43], places: [281, 44], labels: [325, 42], mosaics: [367, 41],
};
const PACKS = { both: [...PAINTINGS, ...DREAMS], dreams: DREAMS, paintings: PAINTINGS };
for (const [id, [from, n]] of Object.entries(THEMED)) PACKS[id] = range(from, n);
PACKS.all = range(1, THEMED.mosaics[0] + THEMED.mosaics[1] - 1);
// a deck smaller than this can't deal eight hands of six and still have cards to draw
const SMALL = 54;
const pack = (id, name, noun) => ({ id, name, note: `${PACKS[id].length} ${noun}` + (PACKS[id].length < SMALL ? ', up to 6 players' : ''), ...(PACKS[id].length < SMALL ? { maxPlayers: 6 } : {}) });

module.exports = {
  id: 'dixit', order: 15,
  name: 'Dixit',
  minPlayers: 3, maxPlayers: 8,
  // picked by the host in the lobby; the first is the default
  options: { label: 'Card pack', choices: [
    pack('both', 'Both', 'cards'),
    pack('dreams', 'Dreams', 'drawings'),
    pack('paintings', 'Paintings', 'artworks'),
    pack('science', 'Science plates', 'plates'),
    pack('engravings', 'Engravings', 'engravings'),
    pack('alchemy', 'Alchemy & stars', 'manuscripts and charts'),
    pack('labels', 'Labels', 'labels'),
    pack('places', 'Strange places', 'photographs'),
    pack('mosaics', 'Mosaics & frescoes', 'pictures'),
    pack('all', 'Everything', 'cards'),
  ] },
  blurb: 'Give a dreamy clue for your picture. Be understood by some of your friends, but not all of them.',
  rules: `<p>Everyone holds picture cards. Players take turns as the <b>storyteller</b>.</p>
<ul><li>The storyteller secretly picks a card and gives a <b>clue</b>: a word, a phrase, a song line, anything.</li>
<li>Everyone else adds the card from their hand that fits the clue best (<b>two</b> cards each with 3 players).</li>
<li>The cards are shuffled and shown. Everyone but the storyteller <b>votes</b> for the storyteller's card, never their own.</li></ul>
<p><b>Scoring:</b> if everyone or no one finds the storyteller's card, the storyteller gets nothing and everyone else gets 2. Otherwise the storyteller and each correct voter get 3. Each vote your own card attracts is worth 1 more (up to 3).</p>
<p>The first to <b>${GOAL} points</b> wins.</p>
<p class="muted">The host picks a card pack: <b>Dreams</b> (drawings made for Outwit), <b>Paintings</b> (public domain art from the Art Institute of Chicago and the Cleveland Museum of Art) or both, or a themed pack of public domain pictures: <b>Science plates</b>, <b>Engravings</b>, <b>Alchemy &amp; stars</b>, <b>Labels</b>, <b>Strange places</b> and <b>Mosaics &amp; frescoes</b>. <b>Everything</b> mixes them all.</p>`,
  create(players, api) { return new Dixit(players, api && api.option); },
  _packs: PACKS,
};

class Dixit {
  constructor(players, pack) {
    this.order = players.map(p => p.id);
    this.deck = shuffle((PACKS[pack] || PACKS.both).slice());
    this.discard = [];
    this.handSize = this.order.length === 3 ? 7 : 6;
    this.each = this.order.length === 3 ? 2 : 1; // cards each non-storyteller adds
    this.hands = Object.fromEntries(this.order.map(id => [id, []]));
    this.scores = Object.fromEntries(this.order.map(id => [id, 0]));
    this.turn = 0; this.round = 0; this.winners = [];
    this.newRound();
  }
  get playerIds() { return this.order; }
  get storyteller() { return this.order[this.turn]; }
  newRound() {
    this.round++;
    for (const id of this.order) {
      while (this.hands[id].length < this.handSize) {
        if (!this.deck.length) { this.deck = shuffle(this.discard); this.discard = []; }
        this.hands[id].push(this.deck.pop());
      }
    }
    this.phase = 'clue'; this.clue = ''; this.played = {}; this.votes = {}; this.table = []; this.gained = null;
  }
  action(id, d) {
    assert(this.hands[id], 'You are not in this game');
    const teller = id === this.storyteller;
    if (d.type === 'clue') {
      assert(this.phase === 'clue' && teller, 'Only the storyteller gives the clue');
      const text = String(d.text || '').trim().slice(0, 100), card = Number(d.card);
      assert(this.hands[id].includes(card), 'Pick one of your cards');
      assert(text, 'Type a clue');
      this.clue = text; this.play(id, [card]); this.phase = 'submit';
    } else if (d.type === 'submit') {
      assert(this.phase === 'submit' && !teller, 'Not your turn to add a card');
      assert(!this.played[id], 'You already added your card');
      const cards = [...new Set((Array.isArray(d.cards) ? d.cards : []).map(Number))];
      assert(cards.length === this.each && cards.every(c => this.hands[id].includes(c)), this.each === 1 ? 'Pick one of your cards' : 'Pick two of your cards');
      this.play(id, cards);
      if (this.order.every(p => this.played[p])) { this.table = shuffle(Object.values(this.played).flat()); this.phase = 'vote'; }
    } else if (d.type === 'vote') {
      assert(this.phase === 'vote' && !teller, 'You don’t vote this round');
      assert(this.votes[id] == null, 'You already voted');
      const card = Number(d.card);
      assert(this.table.includes(card), 'Pick a card on the table');
      assert(!this.played[id].includes(card), 'You can’t vote for your own card');
      this.votes[id] = card;
      if (this.order.every(p => p === this.storyteller || this.votes[p] != null)) this.score();
    } else if (d.type === 'next') {
      assert(this.phase === 'reveal', 'The round isn’t over');
      this.discard.push(...this.table);
      this.turn = (this.turn + 1) % this.order.length;
      this.newRound();
    } else assert(false, 'Unknown move');
  }
  play(id, cards) {
    this.played[id] = cards;
    this.hands[id] = this.hands[id].filter(c => !cards.includes(c));
  }
  score() {
    const teller = this.storyteller, answer = this.played[teller][0];
    const voters = this.order.filter(p => p !== teller);
    const right = voters.filter(p => this.votes[p] === answer);
    const gained = Object.fromEntries(this.order.map(p => [p, 0]));
    if (right.length === 0 || right.length === voters.length) for (const p of voters) gained[p] += 2;
    else { gained[teller] += 3; for (const p of right) gained[p] += 3; }
    for (const p of voters) gained[p] += Math.min(3, voters.filter(v => this.played[p].includes(this.votes[v])).length);
    for (const p of this.order) this.scores[p] += gained[p];
    this.gained = gained;
    const best = Math.max(...Object.values(this.scores));
    if (best >= GOAL) { this.winners = this.order.filter(p => this.scores[p] === best); this.phase = 'over'; }
    else this.phase = 'reveal';
  }
  view(id) {
    const done = this.phase === 'reveal' || this.phase === 'over';
    const mine = this.played[id] || [];
    return {
      phase: this.phase, round: this.round, goal: GOAL, order: this.order, storyteller: this.storyteller, clue: this.clue, each: this.each,
      scores: this.scores, hand: (this.hands[id] || []).slice(), mine, myVote: this.votes[id] ?? null,
      waiting: this.phase === 'submit' ? this.order.filter(p => !this.played[p]) : this.phase === 'vote' ? this.order.filter(p => p !== this.storyteller && this.votes[p] == null) : [],
      // owners and votes only appear once everyone has voted
      table: this.table.map(card => done
        ? { card, owner: this.order.find(p => this.played[p].includes(card)), voters: this.order.filter(p => this.votes[p] === card) }
        : { card }),
      gained: this.gained, winners: this.winners,
    };
  }
}
module.exports.Class = Dixit;
