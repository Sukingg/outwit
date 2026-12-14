// The shared engine for the "ten things flash by, twice, then pick the five that were in a grid of thirty" games
// (Flag Memory, Pattern Memory). A game supplies how a round is dealt and what its things are called; this does the rest:
// the clocks, the picks, who has submitted, scoring, the reveal and what each phone is allowed to see.
// Things are plain strings (a flag code, a pattern code), so picks and saved games are plain data.
const { assert } = require('./_util');

const SHOWN = 10, KEPT = 5, GRID = 30;
const LEAD_MS = 5000, FLAG_MS = 1000, SEQ_MS = 2 * SHOWN * FLAG_MS; // a short "get ready", then 20 things (10, twice)
const PICK_MS = 30000, REVEAL_MS = 30000;

class MemoryGame {
  // `rounds` is 3 or 5. Subclasses define dealRound(used) -> { shown, kept, seq, grid, seen }, get noun() -> 'flag',
  // and may add to the reveal view with revealExtra().
  constructor(players, rounds) {
    this.order = players.map(p => p.id);
    this.rounds = rounds;
    this.score = Object.fromEntries(this.order.map(id => [id, 0]));
    this.history = []; // what each player got, round by round
    this.round = 0; this.used = []; this.winners = [];
    this.nextRound(Date.now());
  }
  revealExtra() { return {}; }
  get penalty() { return false; } // a game can make each wrong pick cost a point
  get board() { return null; } // the high-score board this game counts for (5-round games only)
  highKey() { return this.rounds === 5 ? this.board : null; }
  nextRound(now) {
    if (this.round >= this.rounds) return this.finish();
    this.round++;
    const d = this.dealRound(this.used);
    this.used = [...new Set([...this.used, ...d.seen])];
    Object.assign(this, { shown: d.shown, kept: d.kept, seq: d.seq, grid: d.grid });
    this.picks = {}; this.submitted = {}; this.got = null; this.ready = [];
    this.phase = 'memorize'; this.deadline = now + LEAD_MS + SEQ_MS;
  }
  finish() {
    const top = Math.max(...Object.values(this.score));
    this.phase = 'over'; this.deadline = null; this.winners = this.order.filter(id => this.score[id] === top);
  }
  reveal(now) { // scores what everyone has picked, submitted or not
    this.got = {}; this.right = {}; this.perfect = {}; // got: the points this round (right minus wrong when wrong picks cost, plus 1 for all five); right: how many were correct
    for (const id of this.order) {
      const picks = this.picks[id] || [];
      this.right[id] = picks.filter(c => this.kept.includes(c)).length;
      this.perfect[id] = this.right[id] === KEPT; // all five: one extra point
      this.got[id] = this.right[id] - (this.penalty ? picks.length - this.right[id] : 0) + (this.perfect[id] ? 1 : 0);
      this.score[id] += this.got[id];
    }
    this.history.push({ ...this.got });
    this.phase = 'reveal'; this.deadline = now + REVEAL_MS; this.ready = [];
  }
  tick(now) {
    if (!this.deadline || now < this.deadline) return false;
    if (this.phase === 'memorize') { this.phase = 'select'; this.deadline = now + PICK_MS; } // the clock starts when the grid appears
    else if (this.phase === 'select') this.reveal(now);
    else if (this.phase === 'reveal') this.nextRound(now);
    else return false;
    return true;
  }
  nextDeadline() { return this.deadline; }
  clean(list) { // a list of up to five different things from the grid
    assert(Array.isArray(list) && list.length <= KEPT, `Pick up to ${KEPT} ${this.noun}s`);
    assert(list.every(c => this.grid.includes(c)) && new Set(list).size === list.length, `Pick ${this.noun}s from the grid`);
    return list.slice();
  }
  action(id, d) {
    const now = Date.now();
    assert(this.order.includes(id), 'You are not in this game');
    if (d.type === 'next') {
      assert(this.phase === 'reveal', 'Not yet');
      if (!this.ready.includes(id)) this.ready.push(id);
      if (this.order.every(p => this.ready.includes(p))) this.nextRound(now);
      return;
    }
    assert(this.phase === 'select', 'Not now');
    assert(!this.submitted[id], 'You have already submitted');
    if (d.type === 'picks') { this.picks[id] = this.clean(d.flags); return; }
    if (d.type === 'submit') {
      if (d.flags) this.picks[id] = this.clean(d.flags);
      assert((this.picks[id] || []).length === KEPT, `Pick ${KEPT} ${this.noun}s first`);
      this.submitted[id] = true;
      if (this.order.every(p => this.submitted[p])) this.reveal(now);
      return;
    }
    throw new Error('Not now');
  }
  view(pid) {
    const v = {
      phase: this.phase, round: this.round, rounds: this.rounds, need: KEPT, leadMs: LEAD_MS, flagMs: FLAG_MS,
      deadlineIn: this.deadline ? Math.max(0, this.deadline - Date.now()) : null,
      scores: this.order.map(id => ({ id, score: this.score[id] })), history: this.history, winners: this.winners,
    };
    // Only what each phase allows: the ten go out while they are being shown, and never with the grid.
    if (this.phase === 'memorize') v.seq = this.seq;
    if (this.phase === 'select') Object.assign(v, { grid: this.grid, picks: this.picks[pid] || [], submitted: this.order.filter(id => this.submitted[id]) });
    if (this.phase === 'reveal') {
      Object.assign(v, { grid: this.grid, shown: this.seq.slice(0, SHOWN), kept: this.kept, picks: this.picks, got: this.got, right: this.right, perfect: this.perfect, penalty: this.penalty, ready: this.ready }, this.revealExtra());
    }
    return v;
  }
}

module.exports = { MemoryGame, SHOWN, KEPT, GRID, LEAD_MS, FLAG_MS, SEQ_MS, PICK_MS, REVEAL_MS };
