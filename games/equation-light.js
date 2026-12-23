// Equation Traffic Light: guess your opponent's secret equation with green/yellow/red feedback.
const { assert } = require('./_util');

const LEN = 8, HARD_LEN = 9, MAX_ROUNDS = 12, SOLO_TRIES = 8;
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

// The computer's equation for a solo game: a true equation of exactly `len` characters, never one that is too plain.
function generate(len, rand = Math.random) { // `rand` can be a seeded generator, which is how the daily puzzle is the same for everyone
  const rnd = n => Math.floor(rand() * n), pickOf = list => list[rnd(list.length)];
  const digit = () => 1 + rnd(9), num = () => (rnd(3) ? 1 + rnd(9) : 10 + rnd(90)), ops = ['+', '-', '*', '/', '^'];
  const divisor = n => { const ds = []; for (let d = 2; d <= Math.min(n, 12); d++) if (n % d === 0) ds.push(d); return ds.length ? pickOf(ds) : 1; };
  const term = () => { // a number, or a product, a quotient that comes out whole, or a small power
    const k = rnd(10), d = 2 + rnd(8);
    if (k < 3) return String(1 + rnd(99));
    if (k < 6) return (1 + rnd(30)) + '*' + (2 + rnd(12));
    if (k < 8) return d * (1 + rnd(20)) + '/' + d;
    return (2 + rnd(8)) + '^' + rnd(4);
  };
  // A different "shape" each time, so the puzzles mix every operator and the answer can be 1 to 5 digits long.
  const flavours = [
    () => { let l = String(num()); for (let i = 1 + rnd(2); i > 0; i--) { const o = pickOf(ops); l += o + (o === '^' ? 2 + rnd(4) : o === '/' ? 1 + rnd(9) : num()); } return l; }, // a mix of any operators
    () => { let l = String(digit()); for (let i = 3; i > 0; i--) l += pickOf(['+', '-', '*', '/', '^']) + digit(); return l; }, // four single digits, three operators
    () => `${2 + rnd(8)}^${2 + rnd(4)}${pickOf(['+', '-', '*', '/'])}${num()}`, // a power and something else
    () => { const a = 2 + rnd(30), b = 2 + rnd(12); return `${a}*${b}/${divisor(a * b)}${pickOf(['', '+' + digit(), '-' + digit()])}`; }, // times then divide, whole
    () => `${num()}${pickOf(['*', '*', '^'])}${2 + rnd(9)}`, // a big answer, up to 5 digits
    () => `${digit()}${pickOf(ops)}${digit()}${pickOf(ops)}${digit()}`, // three small numbers
    () => { const d = 2 + rnd(8); return `${d * (2 + rnd(30))}/${d}${pickOf(['+', '-', '*'])}${num()}`; }, // divide first, then something else
    () => `${10 + rnd(990)}-${num()}${pickOf(['', '*' + digit(), '/' + (2 + rnd(8))])}`, // a bigger number take away
    () => { let l = term(); for (let i = rnd(3); i > 0; i--) l += pickOf(['+', '-']) + term(); return l; }, // the classic: a few sums of products, quotients and powers
  ];
  for (let t = 0; t < 200000; t++) {
    const left = pickOf(flavours)();
    if (!/[-+*/^]/.test(left) || left.length > len - 2 || /\^\d*0*\d{2,}/.test(left) || /\/0/.test(left) || /(^|\D)1[*^]|[*/]1(\D|$)|\^[01](\D|$)/.test(left)) continue;
    let val; try { val = evaluate(tokenize(left)); } catch { continue; }
    if (!Number.isInteger(val) || val < 0 || val > 99999) continue;
    const eq = left + '=' + val;
    if (eq.length !== len) continue;
    try { return validate(eq, len); } catch { /* try another */ }
  }
  return len === HARD_LEN ? '1+345=346' : '12+35=47';
}

module.exports = {
  id: 'equation-light', order: 6,
  name: 'Equation Traffic Light',
  minPlayers: 1, maxPlayers: 2,
  options: { label: 'Guesses', choices: [
    { id: 'simple', name: 'Simple', note: 'A guess can be any 8 characters' },
    { id: 'easy', name: 'Easy', note: 'A guess must be a true equation, like a secret (8 characters)' },
    { id: 'hard', name: 'Hard', note: 'True equations only, and 9 characters instead of 8' },
  ] },
  blurb: 'Crack a secret equation with green, yellow and red lights. Race a friend, or play alone against the computer.',
  rules: `<p>Each player writes a secret <b>${LEN}-character equation</b>, like <code>12+35=47</code> or <code>2^0+9=10</code>.</p>
<ul><li>Digits and <b>+ − × ÷ ^</b> on the left, exactly one <b>=</b>, and a single whole number on the right.</li>
<li>Normal math order: ^ first, then × ÷, then + −. No leading zeros.</li></ul>
<p>Then both players guess the other's equation <b>at the same time</b> each round. On <b>Simple</b> a guess can be any ${LEN} characters and doesn't have to add up; on <b>Easy</b> every guess must be a true equation too; on <b>Hard</b> it's true equations of <b>${HARD_LEN} characters</b> instead of ${LEN}. The host chooses before starting. Each character lights up:</p>
<p>🟩 <b>green</b>: right character, right spot · 🟨 <b>yellow</b>: in the equation, wrong spot · 🟥 <b>red</b>: not in the equation (or no more copies of it).</p>
<p><b>On your own</b> it's like Wordle: the computer picks a true equation, and you have ${SOLO_TRIES} guesses to find it. The same lights, and the same Simple, Easy and Hard settings.</p>\n<p>With two players, the first to crack the other's equation wins. Both in the same round is a draw. After ${MAX_ROUNDS} rounds with no winner, it's a draw.</p>`,
  create(players, opts = {}) { return new EqLight(players, opts.option); },
  _validate: validate, _feedback: feedback, _generate: generate, _data: { LEN, HARD_LEN, SOLO_TRIES },
};

class EqLight {
  constructor(players, mode = 'simple') {
    this.mode = mode === 'hard' || mode === 'easy' ? mode : 'simple';
    this.strict = this.mode !== 'simple'; // guesses must be true equations
    this.len = this.mode === 'hard' ? HARD_LEN : LEN;
    this.order = players.map(p => p.id);
    this.solo = this.order.length === 1; // one player: the computer's equation, and a limited number of guesses
    this.secret = {}; this.guesses = Object.fromEntries(this.order.map(id => [id, []]));
    this.pending = {}; this.phase = 'setup'; this.round = 0; this.result = null;
    if (this.solo) { this.cpu = generate(this.len); this.phase = 'guess'; this.round = 1; }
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
    if (this.phase === 'guess' && this.solo) {
      assert(d.type === 'guess', 'Make a guess');
      const eq = this.strict ? validate(d.eq, this.len) : clean(d.eq, 'guess', this.len);
      const fb = feedback(eq, this.cpu); this.guesses[id].push({ eq, fb });
      if (fb === 'g'.repeat(this.len)) { this.phase = 'over'; this.result = { winners: [id], draw: false, solo: true }; }
      else if (this.round >= SOLO_TRIES) { this.phase = 'over'; this.result = { winners: [], draw: false, solo: true }; }
      else this.round++;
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
    if (this.solo) return {
      phase: this.phase, solo: true, hard: this.strict, mode: this.mode, round: this.round, len: this.len, maxRounds: SOLO_TRIES,
      myGuesses: this.guesses[me] || [], oppGuesses: [], oppSecret: this.phase === 'over' ? this.cpu : null, result: this.result,
    };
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
