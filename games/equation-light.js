// Equation Traffic Light: guess your opponent's secret equation with green/yellow/red feedback.
const { assert } = require('./_util');

const LEN = 8, HARD_LEN = 9, MAX_ROUNDS = 12;
const OPS = '+-*/^';

function tokenize(side) {
  const t = side.match(/\d+|[+\-*/^]/g);
  if (!t || t.join('') !== side) return null;
  return t;
}
function evaluate(tokens) {
  // alternate number, op, number...
  if (tokens.length % 2 === 0) throw new Error('Equation must start and end with a number');
  tokens.forEach((t, i) => { if ((i % 2 === 0) !== /^\d+$/.test(t)) throw new Error('Numbers and symbols must alternate'); });
  tokens.forEach((t, i) => { if (i % 2 === 0 && t.length > 1 && t[0] === '0') throw new Error('No leading zeros'); });
  let nums = [], ops = [];
  // exponent (right-assoc)
  const vals = tokens.filter((_, i) => i % 2 === 0).map(Number), os = tokens.filter((_, i) => i % 2 === 1);
  // pass 1: ^
  let v2 = [vals[vals.length - 1]], o2 = [];
  for (let i = os.length - 1; i >= 0; i--) {
    if (os[i] === '^') v2[0] = Math.pow(vals[i], v2[0]);
    else { o2.unshift(os[i]); v2.unshift(vals[i]); }
  }
  // pass 2: * /
  nums = [v2[0]]; ops = [];
  for (let i = 0; i < o2.length; i++) {
    if (o2[i] === '*') nums[nums.length - 1] *= v2[i + 1];
    else if (o2[i] === '/') { if (v2[i + 1] === 0) throw new Error('No dividing by zero'); nums[nums.length - 1] /= v2[i + 1]; }
    else { ops.push(o2[i]); nums.push(v2[i + 1]); }
  }
  let r = nums[0];
  for (let i = 0; i < ops.length; i++) r = ops[i] === '+' ? r + nums[i + 1] : r - nums[i + 1];
  return r;
}
// A guess only needs the right length and characters; it doesn't have to be a true equation.
function clean(eq, what = 'guess', len = LEN) {
  eq = String(eq || '').replace(/\s/g, '').replace(/[x×]/g, '*').replace(/÷/g, '/');
  assert(eq.length === len, `The ${what} must be exactly ${len} characters`);
  assert(/^[0-9+\-*/^=]+$/.test(eq), 'Use only digits and + - * / ^ =');
  return eq;
}
// A secret must be a true equation.
function validate(eq, len = LEN) {
  eq = clean(eq, 'equation', len);
  const parts = eq.split('=');
  assert(parts.length === 2, 'Use exactly one =');
  const [L, R] = parts;
  assert(/^\d+$/.test(R) && (R.length === 1 || R[0] !== '0'), 'The right side must be a single whole number');
  const lt = tokenize(L);
  assert(lt && lt.some(t => OPS.includes(t)), 'The left side needs at least one operation');
  const val = evaluate(lt);
  assert(Number.isFinite(val) && Math.abs(val - Number(R)) < 1e-9, `That doesn't add up: the left side is ${Number.isFinite(val) ? +val.toFixed(4) : 'too big'}`);
  return eq;
}
function feedback(guess, secret) {
  const LEN = secret.length;
  const res = Array(LEN).fill('r'); const left = {};
  for (let i = 0; i < LEN; i++) { if (guess[i] === secret[i]) res[i] = 'g'; else left[secret[i]] = (left[secret[i]] || 0) + 1; }
  for (let i = 0; i < LEN; i++) if (res[i] !== 'g' && left[guess[i]]) { res[i] = 'y'; left[guess[i]]--; }
  return res.join('');
}

module.exports = {
  id: 'equation-light', order: 6,
  name: 'Equation Traffic Light',
  minPlayers: 2, maxPlayers: 2,
  options: { label: 'Guesses', choices: [
    { id: 'simple', name: 'Simple', note: 'A guess can be any 8 characters' },
    { id: 'easy', name: 'Easy', note: 'A guess must be a true equation, like a secret (8 characters)' },
    { id: 'hard', name: 'Hard', note: 'True equations only, and 9 characters instead of 8' },
  ] },
  blurb: 'Write a secret equation. Crack your opponent’s first using green, yellow and red lights.',
  rules: `<p>Each player writes a secret <b>${LEN}-character equation</b>, like <code>12+35=47</code> or <code>2^0+9=10</code>.</p>
<ul><li>Digits and <b>+ − × ÷ ^</b> on the left, exactly one <b>=</b>, and a single whole number on the right.</li>
<li>Normal math order: ^ first, then × ÷, then + −. No leading zeros.</li></ul>
<p>Then both players guess the other's equation <b>at the same time</b> each round. On <b>Simple</b> a guess can be any ${LEN} characters and doesn't have to add up; on <b>Easy</b> every guess must be a true equation too; on <b>Hard</b> it's true equations of <b>${HARD_LEN} characters</b> instead of ${LEN}. The host chooses before starting. Each character lights up:</p>
<p>🟩 <b>green</b>: right character, right spot · 🟨 <b>yellow</b>: in the equation, wrong spot · 🟥 <b>red</b>: not in the equation (or no more copies of it).</p>
<p>First to crack the other's equation wins. Both in the same round is a draw. After ${MAX_ROUNDS} rounds with no winner, it's a draw.</p>`,
  create(players, opts = {}) { return new EqLight(players, opts.option); },
  _validate: validate, _feedback: feedback,
};

class EqLight {
  constructor(players, mode = 'simple') {
    this.mode = mode === 'hard' || mode === 'easy' ? mode : 'simple';
    this.strict = this.mode !== 'simple'; // guesses must be true equations
    this.len = this.mode === 'hard' ? HARD_LEN : LEN;
    this.order = players.map(p => p.id);
    this.secret = {}; this.guesses = Object.fromEntries(this.order.map(id => [id, []]));
    this.pending = {}; this.phase = 'setup'; this.round = 0; this.result = null;
  }
  opp(id) { return this.order.find(x => x !== id); }
  action(id, d) {
    if (this.phase === 'setup') {
      assert(d.type === 'secret', 'Write your equation');
      assert(!this.secret[id], 'Already set');
      this.secret[id] = validate(d.eq, this.len);
      if (this.order.every(x => this.secret[x])) { this.phase = 'guess'; this.round = 1; }
      return;
    }
    if (this.phase === 'guess') {
      assert(d.type === 'guess', 'Make a guess');
      assert(!this.pending[id], 'Already guessed this round');
      this.pending[id] = this.strict ? validate(d.eq, this.len) : clean(d.eq, 'guess', this.len); // on Easy and Hard a guess has to make sense, like a secret
      if (this.order.every(x => this.pending[x])) {
        const solved = [];
        for (const x of this.order) {
          const fb = feedback(this.pending[x], this.secret[this.opp(x)]);
          this.guesses[x].push({ eq: this.pending[x], fb });
          if (fb === 'g'.repeat(this.len)) solved.push(x);
        }
        this.pending = {};
        if (solved.length || this.round >= MAX_ROUNDS) { this.phase = 'over'; this.result = { winners: solved.length === 1 ? solved : [], draw: solved.length !== 1 }; }
        else this.round++;
      }
      return;
    }
    throw new Error('Game over');
  }
  view(me) {
    const opp = this.opp(me);
    return {
      phase: this.phase, hard: this.strict, mode: this.mode, round: this.round, len: this.len, maxRounds: MAX_ROUNDS,
      mySecret: this.secret[me] || null, oppReady: !!this.secret[opp],
      oppSecret: this.phase === 'over' ? this.secret[opp] : null,
      opp, myGuesses: this.guesses[me] || [], oppGuesses: this.guesses[opp] || [],
      myPending: this.pending[me] || null, oppPending: !!this.pending[opp],
      result: this.result,
    };
  }
}

module.exports.Class = EqLight;
