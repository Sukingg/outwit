// Tower of Equations: everyone studies the same nine blocks, bids the fewest moves they need to build a tower worth the
// target number at the target height, and the lowest bidder has to do it. Adapted from the Devil's Plan 3 prison match
// as described at mindverse.games/games/tower-of-equations (rules written out again here, in our own words).
const { assert, shuffle } = require('./_util');

const SLOTS = 5, ROUNDS = 12, GOAL = 3, MAX_BID = 9;
const THINK_MS = 120000, UNDERCUT_MS = 30000, BUILD_MS = 60000, RESULT_MS = 20000;
const rand = n => Math.floor(Math.random() * n);
const isNum = b => /^\d+$/.test(b), isOp = b => /^[-+*/]\d+$/.test(b);

// What a tower is worth, or null if it isn't a tower. A stack is listed bottom to top; the top block is the only number,
// every block below it is an operator, and the tower reads from the top down: 5, +3, ×2 is 5 + 3 × 2 = 11.
// × and ÷ come before + and −, and a division has to come out whole.
function value(stack) {
  const top = stack[stack.length - 1];
  if (stack.length < 2 || !isNum(top)) return null;
  const terms = [{ s: 1, v: Number(top) }];
  for (let i = stack.length - 2; i >= 0; i--) {
    if (!isOp(stack[i])) return null;
    const op = stack[i][0], n = Number(stack[i].slice(1)), last = terms[terms.length - 1];
    if (op === '+') terms.push({ s: 1, v: n });
    else if (op === '-') terms.push({ s: -1, v: n });
    else if (op === '*') last.v *= n;
    else { if (n === 0 || last.v % n) return null; last.v /= n; }
  }
  return terms.reduce((sum, t) => sum + t.s * t.v, 0);
}

// ---- the moves. A move lifts a block and everything above it onto another stack or an empty space; a flip turns
// a bundle of two or more upside down, which reverses its order. Each is one move.
const clone = slots => slots.map(s => s.slice());
function lift(slots, from, index, to) { // returns the new slots, or null if the move isn't allowed
  if (!(slots[from] && slots[from][index] != null) || !slots[to] || from === to) return null;
  if (!slots[to].length && index === 0) return null; // a whole stack onto an empty space changes nothing
  const next = clone(slots), bundle = next[from].splice(index);
  next[to].push(...bundle);
  return next;
}
function flip(slots, slot, index) {
  if (!(slots[slot] && slots[slot].length - index >= 2 && index >= 0)) return null;
  const next = clone(slots); next[slot].push(...next[slot].splice(index).reverse());
  return next;
}
function* moves(slots) { // every legal move as [action, resulting slots]
  for (let from = 0; from < SLOTS; from++) for (let index = 0; index < slots[from].length; index++) {
    const f = flip(slots, from, index); if (f) yield [{ type: 'flip', slot: from, index }, f];
    let emptyDone = false;
    for (let to = 0; to < SLOTS; to++) {
      if (!slots[to].length) { if (emptyDone) continue; emptyDone = true; } // one empty space is as good as another
      const next = lift(slots, from, index, to); if (next) yield [{ type: 'move', from, index, to }, next];
    }
  }
}
const canon = slots => slots.filter(s => s.length).map(s => s.join(',')).sort().join('|');
const towersOf = slots => slots.filter(s => s.length > 1).map(s => [value(s), s.length]).filter(([v]) => v != null && Math.abs(v) <= 99);

// Every target reachable in up to `depth` moves, with the shortest way to get there.
function search(slots, depth = 3) {
  const found = new Map(); // "value/height" -> { moves, path }
  const note = (state, moves, path) => { for (const [v, h] of towersOf(state)) { const k = v + '/' + h; if (!found.has(k)) found.set(k, { value: v, height: h, moves, path: path() }); } };
  note(slots, 0, () => []);
  let level = [[slots, []]]; const seen = new Set([canon(slots)]);
  for (let d = 1; d <= depth; d++) {
    const nextLevel = [];
    for (const [state, path] of level) for (const [act, next] of moves(state)) {
      note(next, d, () => [...path, act]);
      if (d < depth) { const key = canon(next); if (!seen.has(key)) { seen.add(key); nextLevel.push([next, [...path, act]]); } }
    }
    level = nextLevel;
  }
  return [...found.values()];
}

function dealBlocks() {
  const numbers = Array.from({ length: 3 }, () => String(1 + rand(9)));
  const ops = [...shuffle(['+', '-', '*', '/']), ...shuffle(['+', '-', '*', '/']).slice(0, 2)].map(o => o + (o === '*' || o === '/' ? 2 + rand(4) : 1 + rand(9)));
  const all = shuffle([...numbers, ...ops]), sizes = [3, 2, 2, 2], slots = [];
  for (const n of sizes) slots.push(all.splice(0, n));
  slots.push([]);
  return slots;
}

module.exports = {
  id: 'tower-of-equations', order: 6.5,
  name: 'Tower of Equations',
  minPlayers: 2, maxPlayers: 4,
  options: { label: 'Helper', choices: [
    { id: 'plain', name: 'As on the show', note: 'Work out every tower in your head' },
    { id: 'aid', name: 'Show values', note: 'Each stack shows what it adds up to' },
  ] },
  blurb: 'Shuffle number and operator blocks into a tower worth the target. Bid the fewest moves, then prove it.',
  rules: `<p>The table holds <b>9 blocks</b> in a few stacks: 3 <b>number</b> blocks (gold) and 6 <b>operator</b> blocks like +3, −2, ×5, ÷2. Everyone sees the same blocks, and the stacks carry over from round to round.</p>
<p>Each round shows a <b>target number</b> and a <b>tower height</b>. A tower has exactly that many blocks, a <b>number on top</b> and operators below it. It reads <b>from the top down</b>, with × and ÷ before + and −: a tower of 5, +3, ×2 is 5 + 3 × 2 = <b>11</b>. A division must come out whole.</p>
<p><b>A move</b> lifts a block, with everything above it, onto another stack or an empty space. <b>Flipping</b> turns a bundle of 2 or more blocks upside down, which reverses its order. Each counts as one move.</p>
<ol><li><b>Think</b> (2 minutes): play with the blocks on your own copy. When you've found a way, <b>call</b> how many moves it takes.</li>
<li><b>Undercut</b> (30 seconds after the first call): anyone can call a lower number.</li>
<li><b>Build</b> (60 seconds): the lowest caller must make the tower using no more moves than they called.</li></ol>
<p><b>Scoring:</b> the first caller scores <b>+1</b> for building it and <b>−1</b> if they can't. Someone who undercut scores <b>+2</b> or <b>−2</b>. A failed build is put back as it was. If nobody calls, nobody scores.</p>
<p>First to <b>3 points</b> wins, or the highest score after ${ROUNDS} rounds.</p>`,
  create(players, opts = {}) { return new Tower(players, opts.option === 'aid'); },
  _value: value, _lift: lift, _flip: flip, _search: search,
};

class Tower {
  constructor(players, aid) {
    this.aid = aid;
    this.order = players.map(p => p.id);
    this.score = Object.fromEntries(this.order.map(id => [id, 0]));
    this.round = 0; this.winners = []; this.stacks = dealBlocks();
    this.nextRound();
  }
  pickTarget() {
    for (let tries = 0; tries < 8; tries++) {
      const here = new Set(towersOf(this.stacks).map(([v, h]) => v + '/' + h));
      const all = search(this.stacks).filter(t => t.moves > 0 && !here.has(t.value + '/' + t.height) && !(this.target && t.value === this.target.value && t.height === this.target.height));
      const hard = all.filter(t => t.moves >= 2), pool = hard.length ? hard : all;
      if (pool.length) { const t = pool[rand(pool.length)]; this.target = { value: t.value, height: t.height }; this.min = t.moves; this.solution = t.path; return; }
      this.stacks = dealBlocks(); // nothing worth asking for from here: shuffle the blocks afresh
    }
    throw new Error('Could not set a target');
  }
  nextRound() {
    if (this.round >= ROUNDS || Math.max(...Object.values(this.score)) >= GOAL) return this.finish();
    this.round++; this.pickTarget();
    this.bids = {}; this.first = null; this.best = null; this.builder = null; this.used = 0; this.outcome = null; this.backup = null;
    this.phase = 'think'; this.deadline = Date.now() + THINK_MS;
  }
  finish() {
    const top = Math.max(...Object.values(this.score));
    this.phase = 'over'; this.deadline = null; this.winners = this.order.filter(id => this.score[id] === top);
  }
  startBuild(now) {
    this.builder = this.best.id; this.used = 0; this.backup = clone(this.stacks);
    this.phase = 'build'; this.deadline = now + BUILD_MS;
  }
  end(outcome, now) {
    this.outcome = outcome; this.phase = 'result'; this.deadline = now + RESULT_MS;
    if (outcome.by) this.score[outcome.by] += outcome.points;
  }
  built() { return towersOf(this.stacks).some(([v, h]) => v === this.target.value && h === this.target.height); }
  judge(now) { // after every move
    const points = this.builder === this.first ? 1 : 2, base = { by: this.builder, bid: this.best.n, used: this.used };
    if (this.built()) return this.end({ ...base, kind: 'success', points }, now);
    if (this.used >= this.best.n) this.fail('moves', now);
  }
  fail(why, now) {
    const points = this.builder === this.first ? -1 : -2;
    this.stacks = this.backup; // a failed build is put back as it was
    this.end({ kind: 'fail', why, by: this.builder, bid: this.best.n, used: this.used, points }, now);
  }
  tick(now) {
    if (!this.deadline || now < this.deadline) return false;
    if (this.phase === 'think') this.end({ kind: 'nobid', points: 0 }, now);
    else if (this.phase === 'undercut') this.startBuild(now);
    else if (this.phase === 'build') this.fail('time', now);
    else if (this.phase === 'result') this.nextRound();
    else return false;
    return true;
  }
  nextDeadline() { return this.deadline; }
  action(id, d) {
    const now = Date.now();
    if (d.type === 'next') { assert(this.phase === 'result', 'Not yet'); return this.nextRound(); }
    if (d.type === 'bid') {
      assert(this.phase === 'think' || this.phase === 'undercut', 'Not now');
      assert(Number.isInteger(d.n) && d.n >= 1 && d.n <= MAX_BID, `Call a number from 1 to ${MAX_BID}`);
      assert(!this.best || d.n < this.best.n, `Call fewer than ${this.best && this.best.n} moves to undercut`);
      this.bids[id] = d.n; this.best = { id, n: d.n };
      if (!this.first) { this.first = id; this.phase = 'undercut'; this.deadline = now + UNDERCUT_MS; }
      if (d.n === 1) this.startBuild(now); // nobody can go lower
      return;
    }
    assert(this.phase === 'build', 'Not now');
    assert(id === this.builder, 'Only the lowest caller builds');
    if (d.type === 'giveup') return this.fail('gave up', now);
    let next;
    if (d.type === 'move') {
      assert([d.from, d.index, d.to].every(Number.isInteger), 'Pick a block and where it goes');
      next = lift(this.stacks, d.from, d.index, d.to);
      assert(next, d.from === d.to ? 'Put it on a different stack' : 'That move isn’t possible');
    } else if (d.type === 'flip') {
      assert([d.slot, d.index].every(Number.isInteger), 'Pick a bundle to flip');
      next = flip(this.stacks, d.slot, d.index);
      assert(next, 'Pick two or more blocks to flip');
    } else throw new Error('Not now');
    this.stacks = next; this.used++;
    this.judge(now);
  }
  view() {
    const done = this.phase === 'result' || this.phase === 'over';
    return {
      phase: this.phase, round: this.round, rounds: ROUNDS, goal: GOAL, aid: this.aid, maxBid: MAX_BID, slots: SLOTS,
      stacks: this.stacks, target: this.target, deadlineIn: this.deadline ? Math.max(0, this.deadline - Date.now()) : null,
      bids: Object.entries(this.bids || {}).map(([id, n]) => ({ id, n })).sort((a, b) => a.n - b.n),
      first: this.first, best: this.best, builder: this.builder, used: this.used,
      outcome: this.outcome, minMoves: done ? this.min : null,
      scores: this.order.map(id => ({ id, score: this.score[id] })), winners: this.winners,
    };
  }
}

module.exports.Class = Tower;
