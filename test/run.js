// Simulated-player tests: game logic with random bots, plus an end-to-end room test over WebSockets.
const assert = require('assert');
const path = require('path'); const fs = require('fs');
const G = n => require(path.join(__dirname, '..', 'games', n));
const fakeApi = { timer: () => 0, clear() {}, changed() {}, dispose() {} };
const pickR = a => a[Math.floor(Math.random() * a.length)];
const players = n => ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'].slice(0, n).map(id => ({ id, name: id }));
let passed = 0; const later = []; // tests that wait for something are collected and finished before the summary
function test(name, fn) {
  const ok = () => { passed++; console.log('✓', name); }, bad = e => { console.error('✗', name, '\n ', e.stack); process.exitCode = 1; };
  try { const r = fn(); if (r && typeof r.then === 'function') later.push(r.then(ok, bad)); else ok(); } catch (e) { bad(e); }
}

// Every successful move in every test below must come from someone the "Your turn" bar was pointing at,
// and a game that still needs a move must be waiting on someone.
const { turns, turnFor } = require('../lib/turns');
const BETWEEN = { 'lowest-unique': ['result'], 'memory-poker': ['memorize', 'result'], 'sniper-holdem': ['result'], 'hit-stay': ['result'], poker: ['result'], 'word-clue': ['turnEnd', 'aiClue'], 'color-link': ['roundEnd'], 'code-names': ['teams'], 'sushi-go': ['roundEnd'], bridge: ['handEnd'], bananagrams: ['play'], 'tower-of-equations': ['think', 'undercut', 'result'], scout: ['roundEnd'], dixit: ['reveal'], 'flag-memory': ['memorize', 'reveal'], 'pattern-memory': ['memorize', 'reveal'] };
const ANYONE = ['next', 'skipMemo', 'seat', 'begin', 'peel', 'dump', 'bid']; // Bananagrams and Tower of Equations is played by everyone at once, all the time
const seen = new Set();
for (const def of require('../games').list) {
  const real = def.Class.prototype.action;
  def.Class.prototype.action = function (id, data) {
    const waiting = turns(def.id, this);
    const out = real.call(this, id, data);
    if (!ANYONE.includes(data.type)) assert.ok(waiting.includes(id), `${def.id}: ${data.type} by someone not shown as up`);
    seen.add(def.id);
    if (this.phase !== 'over' && !(BETWEEN[def.id] || []).includes(this.phase)) assert.ok(turns(def.id, this).length, `${def.id}: nobody up in ${this.phase}`);
    return out;
  };
}

test('Lowest Unique: full games with random bots', () => {
  for (let t = 0; t < 100; t++) {
    const n = 2 + (t % 6); const g = G('lowest-unique').create(players(n), fakeApi);
    let s = 0;
    while (g.phase !== 'over' && s++ < 1000) {
      for (const { id } of players(n)) {
        const v = g.view(id);
        if (v.phase === 'reveal' && !v.me.pair) { const av = v.me.available.slice().sort(() => Math.random() - .5); g.action(id, { type: 'reveal', cards: av.slice(0, Math.min(2, av.length)) }); }
        else if (v.phase === 'play' && v.me.play == null) g.action(id, { type: 'play', card: pickR(v.me.pair) });
      }
      if (g.phase === 'result') g.action('a', { type: 'next' });
    }
    assert.equal(g.phase, 'over');
  }
});

test('Lowest Unique: scoring', () => {
  const g = G('lowest-unique').create(players(3), fakeApi);
  g.action('a', { type: 'reveal', cards: [1, 2] }); g.action('b', { type: 'reveal', cards: [1, 3] }); g.action('c', { type: 'reveal', cards: [2, 5] });
  g.action('a', { type: 'play', card: 1 }); g.action('b', { type: 'play', card: 1 }); g.action('c', { type: 'play', card: 5 });
  assert.equal(g.last.winner, 'c'); assert.equal(g.p.c.score, 5);
  g.action('a', { type: 'next' });
  assert.throws(() => g.action('a', { type: 'reveal', cards: [2, 3] }), /Pick two/); // 2 is locked
});

test('Memory Poker: plays to a winner', () => {
  for (let t = 0; t < 50; t++) {
    const n = 2 + (t % 3); const g = G('memory-poker').create(players(n), fakeApi);
    let s = 0;
    while (g.phase !== 'over' && s++ < 200) {
      if (g.phase === 'result') { const old = JSON.stringify(g.grid); g.action('a', { type: 'next' }); assert.equal(g.phase, 'memorize'); assert.notEqual(JSON.stringify(g.grid), old); continue; }
      if (g.phase === 'memorize') { (g.contenders || players(n).map(p => p.id)).forEach(id => { if (g.phase === 'memorize') g.action(id, { type: 'skipMemo' }); }); continue; }
      for (const p of players(n)) { if (g.phase !== 'pick') break; if (g.contenders && !g.contenders.includes(p.id)) { assert.throws(() => g.action(p.id, { type: 'pick', letters: ['A', 'B'] }), /tied leaders/); continue; } const ls = 'ABCDEFGHIJKLMNOP'.split('').sort(() => Math.random() - .5); g.action(p.id, { type: 'pick', letters: ls.slice(0, 2) }); }
    }
    assert.equal(g.phase, 'over');
    assert.ok(g.view('a').grid.every(c => c.card)); // grid revealed at end
  }
  // pick timer: a player who misses it loses the round; nobody picking is a draw
  const g = G('memory-poker').create(players(2), fakeApi);
  g.tick(g.deadline); assert.equal(g.phase, 'pick');
  g.action('a', { type: 'pick', letters: ['A', 'B'] });
  g.tick(g.deadline); assert.equal(g.result.winner, 'a'); assert.equal(g.score.a, 1);
  g.action('a', { type: 'next' }); g.tick(g.deadline); g.tick(g.deadline);
  assert.equal(g.result.winner, null); assert.equal(g.score.a + g.score.b, 1);
  // 5 rounds, then sudden death if tied
  for (let r = 3; r <= 5; r++) { g.action('a', { type: 'next' }); g.tick(g.deadline); g.tick(g.deadline); }
  assert.equal(g.round, 5); assert.equal(g.phase, 'over'); // a leads 1-0
});

test('Hit or Stay: random bots, chips conserved, rules', () => {
  const HS = G('hit-stay');
  assert.deepEqual([1, 2, 3, 4, 15, 16, 17, 18, 19, 21].map(HS._anteFor), [1, 1, 2, 2, 8, 8, 13, 13, 18, 23]);
  for (let t = 0; t < 150; t++) {
    const n = 2 + (t % 7); const ids = players(n).map(p => p.id); const g = HS.create(players(n));
    assert.equal(g.deck.length, 35 - 3 * n);
    let s = 0;
    while (g.phase !== 'over' && s++ < 20000) {
      const total = ids.reduce((a, id) => a + g.chips[id], 0) + g.pot;
      assert.equal(total, 30 * n, 'chips leaked');
      if (g.phase === 'result') { g.action('a', { type: 'next' }); continue; }
      if (g.phase === 'show') { for (const id of g.in) g.action(id, { type: 'show', index: Math.floor(Math.random() * 3) }); continue; }
      const id = g.turn;
      if (g.phase === 'draw') { g.action(id, { type: Math.random() < .5 ? 'hit' : 'stay' }); continue; }
      const b = g.bet, owe = b.current - b.contrib[id], r = Math.random();
      if (r < .1) g.action(id, { type: 'fold' });
      else if (r < .3 && g.maxTotal() > b.current) g.action(id, { type: 'raise', to: b.current + 1 + Math.floor(Math.random() * (g.maxTotal() - b.current)) });
      else g.action(id, { type: owe > 0 ? 'call' : 'check' });
    }
    assert.equal(g.phase, 'over'); assert.equal(g.alive().length, 1);
  }
  // showdown ranking: under beats over, closest wins, more cards breaks ties
  const g = HS.create(players(3));
  g.limit = 8; g.in = ['a', 'b', 'c']; g.pot = 9;
  g.hand = { a: [3, 3, 1], b: [4, 4, 1], c: [2, 2, 2] }; g.hits = { a: [], b: [], c: [1, -1, 1] };
  const before = { ...g.chips };
  g.showdown(); // a=7 (3 cards), b=9 over, c=7 (6 cards) -> c
  assert.deepEqual(g.result.winners, ['c']); assert.equal(g.chips.c, before.c + 9);
  const g2 = HS.create(players(2)); g2.limit = 5; g2.in = ['a', 'b']; g2.pot = 4;
  g2.hand = { a: [7, 1, 1], b: [6, 1, 1] }; g2.hits = { a: [], b: [] };
  g2.showdown(); assert.deepEqual(g2.result.winners, ['b']); // both over: smallest overshoot
  // timers: show auto-picks, bet auto-checks/folds, draw auto-stays
  const g3 = HS.create(players(2));
  g3.tick(g3.deadline); assert.equal(g3.phase, 'bet');
  g3.tick(g3.deadline); g3.tick(g3.deadline); assert.equal(g3.phase, 'draw');
  g3.tick(g3.deadline); g3.tick(g3.deadline); assert.equal(g3.phase, 'bet'); assert.equal(g3.street, 2);
  g3.tick(g3.deadline); g3.tick(g3.deadline); assert.equal(g3.phase, 'result');
  // other players see 1 shown card + 2 hidden
  const g4 = HS.create(players(2)); g4.action('a', { type: 'show', index: 1 });
  const pv = g4.view('b').players.find(p => p.id === 'a').view;
  assert.deepEqual(pv.cards, [g4.hand.a[1]]); assert.equal(pv.hidden, 2);
  assert.throws(() => g4.action('a', { type: 'show', index: 0 }), /Already/);
});

test("Sniper Hold'em: your own snipe never hits you", () => {
  const round = (snipes) => {
    const g = G('sniper-holdem').create(players(2), fakeApi);
    g.board = [2, 3, 7, 9]; g.shown = 4; g.hole = { a: [9, 1], b: [7, 1] }; g.in = ['a', 'b']; g.snipes = snipes; g.showdown();
    return g.result;
  };
  const nines = { cat: 1, rank: 9 };
  let r = round([{ by: 'a', ...nines }]); // sniping the hand you hold keeps it
  assert.equal(r.hands.a.sniped, false); assert.deepEqual(r.winners, ['a']);
  r = round([{ by: 'b', ...nines }]);
  assert.equal(r.hands.a.sniped, true); assert.deepEqual(r.winners, ['b']);
  r = round([{ by: 'a', ...nines }, { by: 'b', ...nines }]); // someone else's snipe still counts
  assert.equal(r.hands.a.sniped, true);
});

test("Sniper Hold'em: random bots, chips conserved", () => {
  const SH = G('sniper-holdem');
  assert.equal(SH._eval([3, 4, 5, 6, 7, 7]).label, 'Straight to 7');
  assert.equal(SH._eval([2, 2, 2, 9, 9, 1]).label, 'Full house, 2s full');
  for (let t = 0; t < 200; t++) {
    const n = 2 + (t % 5); const ids = players(n).map(p => p.id); const g = SH.create(players(n), fakeApi);
    let s = 0;
    while (g.phase !== 'over' && s++ < 5000) {
      if (g.phase === 'result') { g.action('a', { type: 'next' }); continue; }
      const id = g.turn, v = g.view(id);
      if (g.phase === 'bet') {
        const b = v.bet, owe = b.current - b.mine, r = Math.random();
        if (r < .1) g.action(id, { type: 'fold' });
        else if (r < .35 && b.max > b.current) g.action(id, { type: 'raise', to: Math.min(b.max, b.current + 1 + Math.floor(Math.random() * 5)) });
        else g.action(id, { type: owe > 0 ? 'call' : 'check' });
      } else if (Math.random() < .5) g.action(id, { type: 'snipe', cat: Math.floor(Math.random() * 7), rank: 1 + Math.floor(Math.random() * 10) });
      else g.action(id, { type: 'pass' });
      const total = ids.reduce((a, i) => a + g.chips[i], 0) + g.pot + g.carry;
      assert.equal(total, 30 * n);
    }
    assert.equal(g.phase, 'over');
  }
});

test('Wall Go: random games always finish', () => {
  for (let t = 0; t < 200; t++) {
    const n = 2 + (t % 3); const g = G('wall-go').create(players(n), fakeApi);
    let s = 0;
    while (g.phase !== 'over' && s++ < 3000) {
      const id = g.turn;
      if (g.phase === 'setup') { let r, c; do { r = Math.floor(Math.random() * 7); c = Math.floor(Math.random() * 7); } while (g.pieceAt(r, c)); g.action(id, { type: 'place', r, c }); continue; }
      const opts = [];
      for (const p of g.pieces.filter(p => p.owner === id)) for (const [r, c] of g.reachable(p)) for (const d of g.freeSides(r, c)) opts.push({ from: [p.r, p.c], to: [r, c], wall: d });
      assert.ok(opts.length, 'player on turn has a move');
      g.action(id, { type: 'move', ...pickR(opts) });
    }
    assert.equal(g.phase, 'over');
  }
});

test('Clue Me Not (plain): envelopes, picks, timers, 2 attempts, scoring', () => {
  const WC = G('word-clue');
  assert.ok(WC._same('Apples', 'apple')); assert.ok(WC._same('box', 'boxes')); assert.ok(WC._same('party', 'parties')); assert.ok(!WC._same('cat', 'dog'));
  for (let t = 0; t < 30; t++) {
    const ids = ['a', 'b', 'c', 'd'].slice(0, 2 + (t % 3)); const g = WC.create(players(ids.length));
    let s = 0;
    while (g.phase !== 'over' && s++ < 2000) {
      if (g.phase === 'pick') { ids.forEach(id => { if (!g.picks[id]) g.action(id, { type: 'pick', word: g.available(id)[t % 2] }); }); continue; }
      const G2 = g.giver;
      if (g.phase === 'clue') {
        if (g.attemptClues && Math.random() < .4) g.action(G2, { type: 'stop' });
        else { try { g.action(G2, { type: 'clue', clue: 'zq' + 'abcdefghijklmnopqrstuvwxyz'[s % 26] + 'abcdefghijklmnopqrstuvwxyz'[Math.floor(s / 26) % 26] }); } catch (e) { if (!/Refused/.test(e.message)) throw e; } }
      } else if (g.phase === 'guess') ids.filter(x => x !== G2).forEach(x => g.action(x, { type: 'guess', guess: Math.random() < .3 ? g.word : 'nope' }));
      else if (g.phase === 'turnEnd') g.action('a', { type: 'next' });
    }
    assert.equal(g.phase, 'over'); assert.equal(g.history.length, ids.length * 2);
  }
  // timers: pick timeout auto-picks, clue timeout moves on, guess timeout resolves
  const g = WC.create(players(3));
  assert.equal(g.tick(Date.now() + 46000), true); assert.equal(g.phase, 'clue');
  g.action(g.giver, { type: 'clue', clue: 'zzz' });
  assert.equal(g.tick(Date.now() + 121000), true); assert.equal(g.phase, 'guess');
  assert.equal(g.tick(Date.now() + 121000), true); assert.equal(g.phase, 'clue'); assert.equal(g.attempt, 2);
  assert.equal(g.score[g.giver], 1);
  assert.throws(() => g.action(g.giver, { type: 'clue', clue: g.word + 's' }), /Refused/);
});

test('Equation Traffic Light: validation, feedback, win', () => {
  const E = G('equation-light');
  for (const ok of ['12+35=47', '2^0+9=10', '10/4*2=5', '12-3*4=0', '9-15+8=2']) E._validate(ok);
  for (const bad of ['12+35=48', '6/0+1=11', '4*4-8=08', '2^3^2=64', '12345=12']) assert.throws(() => E._validate(bad));
  assert.equal(E._feedback('11+22=33', '12+21=33'), 'gyggyggg');
  assert.equal(E._feedback('11+11=22', '12+34=46'), 'grgrrgyr'); // duplicate 1s: only one copy left after green
  assert.equal(E._feedback('12+35=47', '12+35=47'), 'gggggggg');
  const g = E.create(players(2), fakeApi);
  g.action('a', { type: 'secret', eq: '12+35=47' }); g.action('b', { type: 'secret', eq: '2^0+9=10' });
  g.action('a', { type: 'guess', eq: '2*3+4=10' }); g.action('b', { type: 'guess', eq: '12+35=47' });
  assert.equal(g.phase, 'over'); assert.deepEqual(g.result.winners, ['b']);
  // guesses need not be true equations; secrets still must be
  const h = E.create(players(2), fakeApi);
  assert.throws(() => h.action('a', { type: 'secret', eq: '12+35=48' }), /add up/);
  h.action('a', { type: 'secret', eq: '12+35=47' }); h.action('b', { type: 'secret', eq: '2^0+9=10' });
  assert.throws(() => h.action('a', { type: 'guess', eq: '123' }), /exactly 8/);
  h.action('a', { type: 'guess', eq: '++==1234' }); h.action('b', { type: 'guess', eq: '12+35=48' });
  assert.equal(h.round, 2); assert.equal(h.guesses.a[0].eq, '++==1234');
  // Easy: guesses have to make sense too, and a refused guess changes nothing
  const hard = E.create(players(2), { option: 'easy' });
  hard.action('a', { type: 'secret', eq: '12+35=47' }); hard.action('b', { type: 'secret', eq: '2^0+9=10' });
  assert.equal(hard.view('a').hard, true); assert.equal(E.create(players(2), fakeApi).view('a').hard, false);
  assert.throws(() => hard.action('a', { type: 'guess', eq: '++==1234' }), /exactly one =|left side/);
  assert.throws(() => hard.action('a', { type: 'guess', eq: '12+35=48' }), /add up/);
  assert.equal(hard.pending.a, undefined);
  hard.action('a', { type: 'guess', eq: '3*4+5=17' }); hard.action('b', { type: 'guess', eq: '12+35=47' });
  assert.deepEqual(hard.result.winners, ['b']);
  // Hard: 9 characters, true equations only
  const h9 = E.create(players(2), { option: 'hard' });
  assert.equal(h9.view('a').len, 9);
  assert.throws(() => h9.action('a', { type: 'secret', eq: '12+35=47' }), /exactly 9/);
  h9.action('a', { type: 'secret', eq: '1+345=346' }); h9.action('b', { type: 'secret', eq: '2^0+98=99' });
  assert.throws(() => h9.action('a', { type: 'guess', eq: '12+35=47' }), /exactly 9/);
  assert.throws(() => h9.action('a', { type: 'guess', eq: '1+345=347' }), /add up/);
  h9.action('a', { type: 'guess', eq: '2^0+98=99' }); h9.action('b', { type: 'guess', eq: '1+345=346' });
  assert.equal(h9.guesses.a[0].fb, 'ggggggggg'); assert.equal(h9.phase, 'over');
});

test('High scores: Pattern Memory\'s old Hard list becomes its only list, once', async () => {
  const hsm = require('../lib/highscores'); let saved = JSON.stringify({ 'pattern-memory:5:hard': [{ name: 'A', dev: 'd1', score: 20, at: 1 }], 'pattern-memory:5:standard': [{ name: 'B', dev: 'd2', score: 25, at: 2 }], bests: { 'pattern-memory:5:hard': { d1: 20 }, 'pattern-memory:5:standard': { d2: 25 } } });
  const store = { highScores: async () => saved, saveHighScores: async j => { saved = j; }, lock: async (k, fn) => fn() };
  let b = await hsm.boards(store, 'pattern-memory', 'd1');
  assert.deepEqual(b.map(x => [x.key, x.top.map(e => e.score), x.best]), [['pattern-memory:5', [20], 20]]);
  await hsm.record(store, 'pattern-memory:5', [{ name: 'C', dev: 'd3', score: 9 }], 5);
  b = await hsm.boards(store, 'pattern-memory', 'd1');
  assert.deepEqual(b.map(x => x.top.map(e => e.score)), [[20, 9]], 'migrating twice must not touch the new scores');
  assert.ok(!JSON.parse(saved)['pattern-memory:5:hard'] && !JSON.parse(saved)['pattern-memory:5:standard']);
});

test('Equation Traffic Light: solo against the computer', () => {
  const E = G('equation-light');
  for (const len of [8, 9]) for (let i = 0; i < 200; i++) { const e = E._generate(len); assert.equal(e.length, len); E._validate(e, len); }
  const g = E.create(players(1), fakeApi);
  assert.equal(g.phase, 'guess'); assert.equal(g.round, 1);
  const v = g.view('a'); assert.equal(v.solo, true); assert.equal(v.maxRounds, 8); assert.equal(v.oppSecret, null);
  assert.ok(!JSON.stringify(v).includes(g.cpu), 'the answer is not sent while playing');
  g.action('a', { type: 'guess', eq: '++==1234' }); assert.equal(g.round, 2); assert.equal(g.guesses.a[0].eq, '++==1234');
  g.action('a', { type: 'guess', eq: g.cpu }); assert.equal(g.phase, 'over'); assert.deepEqual(g.result.winners, ['a']);
  assert.equal(g.view('a').oppSecret, g.cpu);
  // out of guesses: the game ends, the answer is shown, nobody wins
  const l = E.create(players(1), fakeApi);
  for (let i = 0; i < 8; i++) l.action('a', { type: 'guess', eq: '++==1234' });
  assert.equal(l.phase, 'over'); assert.deepEqual(l.result.winners, []); assert.equal(l.view('a').oppSecret, l.cpu);
  // Easy and Hard: guesses must be true equations, and Hard is 9 characters
  const e = E.create(players(1), { option: 'easy' }); assert.throws(() => e.action('a', { type: 'guess', eq: '++==1234' }), /exactly one =|left side/);
  const h9 = E.create(players(1), { option: 'hard' }); assert.equal(h9.cpu.length, 9); assert.equal(h9.view('a').len, 9);
  assert.equal(E.create(players(2), fakeApi).solo, false);
});

test('Daily equation: same puzzle per day, checked on the server, answer only at the end', async () => {
  const D = require('../lib/daily'), now = Date.parse('2026-12-18T10:00:00Z');
  assert.equal(D.puzzle('2026-12-18'), D.puzzle('2026-12-18')); assert.equal(D.puzzle('2026-12-18').length, 8);
  const days = new Set(Array.from({ length: 30 }, (_, i) => D.puzzle('2026-12-' + String(i + 1).padStart(2, '0')))); assert.ok(days.size >= 25, 'a different puzzle most days');
  const secret = D.puzzle('2026-12-18');
  let r = D.check('2026-12-18', ['12+35=47'], now); assert.equal(r.results.length, 1); assert.equal(r.over, secret === '12+35=47'); if (!r.over) assert.equal(r.answer, null);
  assert.throws(() => D.check('2026-12-18', ['12+35=48'], now), /add up/); assert.throws(() => D.check('2026-12-18', ['123'], now), /exactly 8/);
  assert.throws(() => D.check('2026-11-01', ['12+35=47'], now), /clock/); assert.throws(() => D.check('2026-12-18', [], now));
  r = D.check('2026-12-18', [secret], now); assert.equal(r.won, true); assert.equal(r.answer, secret);
  const six = Array(6).fill('1+1+1=3'.length === 7 ? '12+35=47' : '12+35=47'); if (secret !== '12+35=47') { r = D.check('2026-12-18', six, now); assert.equal(r.over, true); assert.equal(r.won, false); assert.equal(r.answer, secret); }
  const ans = D.answers(now); assert.deepEqual(ans.slice(0, 3).map(a => a.label), ['Yesterday', 'Today', 'Tomorrow']); assert.equal(ans.length, 7); assert.equal(ans[1].answer, secret); assert.equal(ans[1].day, '2026-12-18'); assert.ok(ans.every(a => !a.custom));
  assert.throws(() => D.check('2026-12-18', Array(7).fill('12+35=47'), now), /6 guesses/);
  // the admin can choose a day's equation, and clear it again
    let saved = null; const store = { dailySet: async () => saved, saveDailySet: async j => { saved = j; }, lock: async (k, f) => f() };
  return (async () => {
      await D.setDay(store, '2026-12-19', '12+35=47', now); let set = await D.readSet(store);
      assert.equal(D.check('2026-12-19', ['12+35=47'], now, set).won, true); assert.equal(D.answers(now, set).find(a => a.day === '2026-12-19').custom, true);
      assert.equal(D.check('2026-12-18', [secret], now, set).won, true, 'other days are untouched');
      await assert.rejects(() => D.setDay(store, '2026-12-19', '12+35=48', now), /add up/); await assert.rejects(() => D.setDay(store, '2027-06-01', '12+35=47', now), /month ahead/);
      await D.setDay(store, '2026-12-19', '', now); set = await D.readSet(store); assert.equal(D.answers(now, set).find(a => a.day === '2026-12-19').custom, false);
  })();
});

test('Color Link: path checking and challenge flow', () => {
  const CL = G('color-link');
  for (const [name, shape] of Object.entries(CL._boards)) {
    assert.ok(shape.every(row => row.length === shape[0].length) && shape[0].length <= 8, name);
    const cells = new Set(); shape.forEach((row, r) => [...row].forEach((x, c) => x === '#' && cells.add(r + ',' + c)));
    assert.ok(cells.size >= 36, name + ' is too small');
    const todo = [[...cells][0]], seen = new Set(todo); // every square must be reachable
    while (todo.length) { const [r, c] = todo.pop().split(',').map(Number); for (const k of [[r + 1, c], [r - 1, c], [r, c + 1], [r, c - 1]].map(String)) if (cells.has(k) && !seen.has(k)) { seen.add(k); todo.push(k); } }
    assert.equal(seen.size, cells.size, name + ' is split');
  }
  const ring = CL.create(players(2), fakeApi); ring.shape = CL._boards.Ring;
  assert.throws(() => ring.action(ring.turn, { type: 'place', a: [3, 3], b: [0, 0] }), /empty squares/);
  assert.match(CL._check([[[3, 1], [3, 6]]], [[[3, 1], [3, 2], [3, 3], [3, 4], [3, 5], [3, 6]]], CL._boards.Ring), /leaves the board/);
  let last = null; for (let i = 0; i < 20; i++) { ring.newRound(); assert.notEqual(ring.boardName, last); last = ring.boardName; }
  const g = CL.create(players(2), fakeApi);
  g.shape = CL._boards.Square; // fixed board for the scripted moves
  const t = g.turn, o = g.opp(t);
  assert.throws(() => g.action(t, { type: 'challenge' }));
  g.action(t, { type: 'place', a: [0, 0], b: [0, 5] });
  g.action(o, { type: 'place', a: [2, 0], b: [2, 5] });
  g.action(t, { type: 'challenge' });
  assert.throws(() => g.action(o, { type: 'proof', paths: [[[0, 0], [0, 1], [0, 2], [0, 3], [0, 4], [0, 5]], [[2, 0], [2, 1]]] }));
  assert.throws(() => g.action(o, { type: 'proof', paths: [[[0, 0], [0, 1], [0, 2], [0, 3], [0, 4], [0, 5]], [[2, 0], [1, 0], [0, 0]]] }));
  g.action(o, { type: 'proof', paths: [[[0, 0], [0, 1], [0, 2], [0, 3], [0, 4], [0, 5]], [[2, 0], [2, 1], [2, 2], [2, 3], [2, 4], [2, 5]]] });
  assert.equal(g.result.winner, o);
  g.action(t, { type: 'next' });
  assert.equal(g.turn, o); // starter alternates
  g.shape = CL._boards.Square;
  g.action(g.turn, { type: 'place', a: [3, 3], b: [3, 4] });
  g.action(g.turn, { type: 'challenge' });
  g.action(g.challenge.target, { type: 'giveUp' });
  assert.ok(['roundEnd', 'over'].includes(g.phase));
});

const aiTest = (async () => {
  const WC = G('word-clue');
  const g = WC.create(players(3), { ai: true });
  g.tick(Date.now() + 46000); // auto-pick
  const setter = g.giver, others = ['a', 'b', 'c'].filter(x => x !== setter);
  const ctx = { judgeClue: async (w, c) => (c === 'twin' ? { refused: true, reason: 'form of the word', score: 99 } : { refused: false, reason: '', score: c === 'close' ? 97 : 40 }), aiClue: async () => ({ clue: 'aihint', score: 98 }) };
  const act = async (pid, d) => { const data = await WC.prepareAction(g, pid, { ...d, judged: { score: 100 } }, ctx); g.action(pid, data); await WC.settle(g, ctx); };
  await act(setter, { type: 'clue', clue: 'far' });
  assert.equal(g.clues[0].score, 40); assert.equal(g.view(others[0]).clues[0].text, 'far'); // everyone sees clues + scores
  await assert.rejects(act(setter, { type: 'clue', clue: 'twin' }), /Refused: form of the word/);
  assert.equal(g.clues.length, 1); // refused clue doesn't count
  await act(setter, { type: 'stop' });
  assert.equal(g.phase, 'guess'); assert.equal(g.clues.at(-1).by, 'ai');
  for (const o of others) g.action(o, { type: 'guess', guess: 'nope' });
  assert.equal(g.score[setter], 1); assert.equal(g.attempt, 2); assert.equal(g.clues.length, 2); // clues stay for attempt 2
  await act(setter, { type: 'clue', clue: 'close' });
  assert.equal(g.phase, 'guess'); // 95%+ ends the clue phase
  for (const o of others) g.action(o, { type: 'guess', guess: 'nope' });
  assert.equal(g.score[setter], 3); assert.equal(g.phase, 'turnEnd');
})().then(() => { passed++; console.log('✓ Clue Me Not (AI): scored clues, refusals, 95% stop, AI clue, 2 attempts'); }, e => { console.error('✗ Clue Me Not (AI)', e); process.exitCode = 1; });

// ---- hidden-role and word-grid games
const seats = n => Array.from({ length: n }, (_, i) => ({ id: 'p' + i, name: 'p' + i }));
const shuffled = a => a.slice().sort(() => Math.random() - .5);

test('Secret Hitler: random games finish, secrets stay secret', () => {
  const SH = G('secret-hitler');
  for (let t = 0; t < 600; t++) {
    const n = 5 + (t % 6); const g = SH.create(seats(n));
    for (const id of g.order) {
      const v = g.view(id);
      assert.equal(v.roles, null);
      if (g.role[id] === 'liberal' || (g.role[id] === 'hitler' && n > 6)) assert.deepEqual(v.me.knows, {});
    }
    assert.equal(g.view('watcher').me, null);
    let s = 0;
    while (g.phase !== 'over' && s++ < 2000) {
      const P = g.president, C = g.chancellor;
      const others = g.alive().filter(x => x !== P && !(g.phase === 'investigate' && g.investigated.includes(x)));
      if (g.phase === 'nominate') g.action(P, { type: 'nominate', target: pickR(g.eligible()) });
      else if (g.phase === 'vote') { for (const id of g.alive()) if (g.phase === 'vote') g.action(id, { type: 'vote', ja: Math.random() < .65 }); }
      else if (g.phase === 'presDiscard') { assert.equal(g.view(C).hand, null); g.action(P, { type: 'discard', index: pickR([0, 1, 2]) }); }
      else if (g.phase === 'chanEnact') { if (g.view(C).canVeto && Math.random() < .5) g.action(C, { type: 'veto' }); else g.action(C, { type: 'enact', index: pickR([0, 1]) }); }
      else if (g.phase === 'veto') g.action(P, { type: 'vetoReply', agree: Math.random() < .5 });
      else if (g.phase === 'peek') g.action(P, { type: 'done' });
      else g.action(P, { type: g.phase, target: pickR(others) });
      const held = g.hand ? g.hand.length : 0;
      assert.equal(g.draw.length + g.discard.length + held + g.liberal + g.fascist, 17, 'policy cards leaked');
    }
    assert.equal(g.phase, 'over'); assert.ok(['liberal', 'fascist'].includes(g.winner));
  }
  const g = SH.create(seats(5));
  g.fascist = 3; const hitler = g.order.find(id => g.role[id] === 'hitler');
  g.presIdx = (g.order.indexOf(hitler) + 1) % 5; g.president = g.order[g.presIdx];
  g.action(g.president, { type: 'nominate', target: hitler });
  g.order.forEach(id => { if (g.phase === 'vote') g.action(id, { type: 'vote', ja: true }); });
  assert.equal(g.winner, 'fascist');
});

test('Avalon: random games finish, role knowledge is correct', () => {
  const A = G('avalon');
  for (let t = 0; t < 600; t++) {
    const n = 5 + (t % 6); const g = A.create(seats(n));
    const who = r => g.order.find(id => g.role[id] === r);
    const merlin = g.view(who('merlin')).me.knows;
    if (who('mordred')) assert.ok(!(who('mordred') in merlin));
    assert.equal(Object.keys(g.view(who('percival')).me.knows).length, 2);
    if (who('oberon')) { assert.deepEqual(g.view(who('oberon')).me.knows, {}); assert.ok(!(who('oberon') in g.view(who('assassin')).me.knows)); }
    let s = 0;
    while (g.phase !== 'over' && s++ < 500) {
      if (g.phase === 'propose') g.action(g.leader, { type: 'propose', team: shuffled(g.order).slice(0, g.size()) });
      else if (g.phase === 'vote') { for (const id of g.order) if (g.phase === 'vote') g.action(id, { type: 'vote', approve: Math.random() < .7 }); }
      else if (g.phase === 'quest') {
        for (const id of g.team.slice()) {
          if (g.phase !== 'quest') break;
          const evil = g.view(id).me.evil;
          if (!evil) assert.throws(() => g.action(id, { type: 'quest', success: false }), /Good players/);
          g.action(id, { type: 'quest', success: !evil || Math.random() < .4 });
        }
      } else g.action(who('assassin'), { type: 'assassinate', target: pickR(g.view(who('assassin')).goodPlayers) });
    }
    assert.equal(g.phase, 'over'); assert.ok(['good', 'evil'].includes(g.winner));
  }
});

test('Code Names: teams, hidden key, clues and the assassin', () => {
  const CN = G('code-names');
  for (let t = 0; t < 300; t++) {
    const n = 4 + (t % 9); const g = CN.create(seats(n));
    assert.ok(g.ready()); g.action('p0', { type: 'begin' });
    let s = 0;
    while (g.phase !== 'over' && s++ < 300) {
      const spy = g.spy[g.turn], op = g.operatives(g.turn)[0];
      assert.ok(g.view(op).cards.every(c => c.shown || c.color === null), 'operative saw the key');
      assert.ok(g.view(spy).cards.every(c => c.color));
      if (g.phase === 'clue') g.action(spy, { type: 'clue', word: 'zzqx', count: pickR([0, 1, 2, 3]) });
      else g.action(op, { type: 'guess', index: pickR(g.shown.map((x, i) => (x ? -1 : i)).filter(i => i >= 0)) });
    }
    assert.equal(g.phase, 'over');
  }
  const g = CN.create(seats(4)); g.action('p0', { type: 'begin' });
  const spy = g.spy[g.turn], op = g.operatives(g.turn)[0], first = g.turn;
  assert.throws(() => g.action(spy, { type: 'clue', word: g.words[0], count: 1 }), /too close/);
  g.action(spy, { type: 'clue', word: 'zzqx', count: 1 });
  assert.throws(() => g.action(op, { type: 'pass' }), /at least once/);
  g.action(op, { type: 'guess', index: g.key.indexOf('assassin') });
  assert.notEqual(g.winner, first); assert.equal(g.phase, 'over');
});

const judgeTest = (async () => {
  // the computer's clue: every hidden word has give-aways that are legal clues and score 95% or more
  const J2 = require('../lib/judge'), WC = require('../games/word-clue');
  for (const word of WC._data.WORDS) {
    const inst = Object.assign(Object.create(WC.Class.prototype), { word, clues: [] }), used = [];
    for (let attempt = 0; attempt < 2; attempt++) {
      const c = await J2.aiClue(word, used);
      inst.checkClue(c.clue);
      assert.ok(c.score >= 95, `${word}: ${c.clue} ${c.score}`);
      assert.equal((await J2.judgeClue(word, c.clue)).score, c.score, 'a player saying it scores the same');
      used.push(c.clue); inst.clues.push({ text: c.clue });
    }
  }
  const J = require('../lib/judge');
  const score = async (w, c) => (await J.judgeClue(w, c)).score;
  assert.ok(await score('ocean', 'sea') >= 95); assert.ok(await score('doctor', 'physician') >= 95);
  assert.ok(await score('ocean', 'beach') > await score('ocean', 'salt'));
  assert.ok(await score('ocean', 'pencil') < 15);
  assert.equal((await J.judgeClue('ocean', 'zzqxv')).refused, true);
  const W = G('word-clue');
  const game = W.create(players(2), { ai: true });
  for (const word of ['apple', 'magician', 'piano', 'moon', 'library', 'secret']) {
    const c = await J.aiClue(word, []);
    game.word = word; game.clues = [];
    game.checkClue(c.clue); // the computer's clue must pass the same rules as a player's
    assert.ok(c.score >= 50, word + ' ' + c.clue + ' ' + c.score);
  }
})().then(() => { passed++; console.log('✓ Clue Me Not: word-vector scoring'); }, e => { console.error('✗ judge', e); process.exitCode = 1; });

test('Sushi Go: scoring and random games', () => {
  const SG = G('sushi-go');
  assert.equal(SG._tableScore(['wasabi', 'squid', 'egg', 'tempura', 'tempura', 'tempura']), 9 + 1 + 5);
  assert.equal(SG._tableScore(['squid', 'wasabi', 'sashimi', 'sashimi', 'sashimi', 'dumpling', 'dumpling', 'dumpling']), 3 + 10 + 6);
  assert.deepEqual(SG._makiScores({ a: ['maki3'], b: ['maki3'], c: ['maki1'] }), { a: 3, b: 3, c: 0 });
  assert.deepEqual(SG._makiScores({ a: ['maki3'], b: ['maki2'], c: ['maki2'] }), { a: 6, b: 1, c: 1 });
  for (let t = 0; t < 300; t++) {
    const n = 2 + (t % 4); const g = SG.create(players(n));
    assert.equal(g.view('watcher').hand, null);
    let s = 0;
    while (g.phase !== 'over' && s++ < 100) {
      if (g.phase === 'roundEnd') { g.action('a', { type: 'next' }); continue; }
      for (const { id } of players(n)) {
        const hand = g.hands[id]; const two = hand.length > 1 && g.table[id].includes('chopsticks') && Math.random() < .5;
        g.action(id, { type: 'pick', cards: shuffled(hand.map((_, i) => i)).slice(0, two ? 2 : 1) });
        if (g.phase !== 'pick') break;
      }
      const held = Object.values(g.hands).flat().length + Object.values(g.table).flat().length;
      assert.equal(g.deck.length + held + (g.round - 1) * n * (12 - n), 108, 'cards leaked');
    }
    assert.equal(g.phase, 'over'); assert.ok(g.winners.length);
  }
});

test('Splendor: tokens are conserved, rules hold, games finish', () => {
  const SP = G('splendor');
  let finished = 0;
  for (let t = 0; t < 200; t++) {
    const n = 2 + (t % 3); const g = SP.create(players(n));
    assert.equal(g.decks.flat().length + g.market.flat().length, 90);
    const all = () => Object.values(g.bank).reduce((a, b) => a + b, 0) + g.order.reduce((a, id) => a + Object.values(g.p[id].tokens).reduce((x, y) => x + y, 0), 0);
    const start = all();
    let s = 0;
    while (g.phase !== 'over' && s++ < 3000) {
      const id = g.turn, me = g.p[id];
      if (g.phase === 'discard') { g.action(id, { type: 'discard', gem: pickR(Object.keys(me.tokens).filter(k => me.tokens[k])) }); continue; }
      const cards = [...g.market.flat(), ...me.reserved].filter(c => c && g.price(id, c));
      const colours = ['w', 'u', 'g', 'r', 'k'].filter(c => g.bank[c] > 0);
      if (cards.length) g.action(id, { type: 'buy', card: cards.sort((a, b) => b.points - a.points)[0].id });
      else if (colours.length) g.action(id, { type: 'take', gems: shuffled(colours).slice(0, 3) });
      else g.action(id, { type: 'pass' });
      assert.equal(all(), start, 'tokens leaked');
      for (const x of g.order) assert.ok(Object.values(g.p[x].tokens).every(v => v >= 0));
    }
    if (g.phase === 'over') { finished++; assert.ok(g.winners.every(w => g.points(w) >= 15)); }
  }
  assert.ok(finished > 150, 'only ' + finished + ' games finished');
  const g = SP.create(players(2));
  assert.throws(() => g.action('b', { type: 'pass' }), /Not your turn/);
  assert.throws(() => g.action('a', { type: 'take', gems: ['w', 'w', 'u'] }), /different/);
  g.action('a', { type: 'reserve', deck: 2 });
  assert.equal(g.view('b').players[0].reserved[0].secret, true); assert.ok(g.view('a').players[0].reserved[0].cost);
  assert.equal(g.p.a.tokens.o, 1);
});

test('Scout: sets and runs, scouting, random games', () => {
  const SC = G('scout'), k = v => SC._kind(v.map(x => [x, 0]));
  assert.equal(k([3, 2, 1]).type, 'run'); assert.equal(k([1, 3]), null); assert.equal(k([1, 2, 1]), null);
  assert.ok(SC._beats(k([1, 1]), k([8, 9]))); assert.ok(SC._beats(k([1, 2, 3]), k([9, 9]))); assert.ok(!SC._beats(k([4, 5]), k([4, 5])));
  for (let t = 0; t < 300; t++) {
    const n = 3 + (t % 3); const g = SC.create(players(n)); const size = { 3: 12, 4: 11, 5: 9 }[n];
    assert.ok(Object.values(g.hands).every(x => x.length === size));
    let s = 0;
    while (g.phase !== 'over' && s++ < 3000) {
      if (g.phase === 'roundEnd') { g.action('a', { type: 'next' }); continue; }
      if (g.phase === 'ready') { for (const { id } of players(n)) g.action(id, { type: 'ready', flip: Math.random() < .5 }); continue; }
      const id = g.turn, hand = g.hands[id], moves = [];
      for (let from = 0; from < hand.length; from++) for (let count = 1; from + count <= hand.length; count++) {
        const x = SC._kind(hand.slice(from, from + count));
        if (x && SC._beats(x, g.active && g.active.length ? SC._kind(g.active) : null)) moves.push({ type: 'show', from, count });
      }
      if (moves.length && (!g.active || !g.active.length || Math.random() < .7)) g.action(id, pickR(moves));
      else if (g.active && g.active.length) g.action(id, { type: 'scout', end: pickR(['left', 'right']), flip: Math.random() < .5, at: Math.floor(Math.random() * (hand.length + 1)) });
      else g.action(id, pickR(moves));
    }
    assert.equal(g.phase, 'over');
  }
  const g = SC.create(players(3)); players(3).forEach(p => g.action(p.id, { type: 'ready' }));
  g.hands.a = [[5, 1], [6, 1], [2, 1]]; g.hands.b = [[3, 1], [3, 2], [9, 1]];
  g.action('a', { type: 'show', from: 0, count: 2 });
  const before = JSON.stringify([g.hands.b, g.active, g.tokens]);
  assert.throws(() => g.action('b', { type: 'scoutShow', end: 'left', at: 0, from: 0, count: 1 }), /doesn.t beat/);
  assert.equal(JSON.stringify([g.hands.b, g.active, g.tokens]), before); // a refused move changes nothing
  g.action('b', { type: 'show', from: 0, count: 2 });
  assert.equal(g.taken.b, 2); assert.equal(g.owner, 'b');
  assert.equal(g.view('c').hand.length, 12); assert.equal(g.view('watcher').hand, null);
});

test('Poker: random bots finish, chips are never lost, and a view never shows another hand', () => {
  const P = G('poker'), key = c => c.r + c.s, TOTAL = 1000;
  for (let t = 0; t < 300; t++) {
    const n = 2 + (t % 7), ids = players(n).map(p => p.id), g = P.create(players(n), fakeApi);
    let steps = 0;
    while (g.phase !== 'over' && steps++ < 4000) {
      if (g.phase === 'bet') assert.equal(ids.reduce((x, id) => x + g.chips[id], 0) + g.pot, n * TOTAL, 'chips were lost');
      for (const id of ids) {
        const v = g.view(id), j = JSON.stringify({ ...v, result: null });
        for (const other of ids) if (other !== id && g.hole[other] && g.phase === 'bet') for (const c of g.hole[other]) assert.ok(!j.includes(`"r":"${c.r}","s":"${c.s}"`), 'another hand leaked');
        if (g.phase === 'bet') assert.equal(!!v.can, g.turn === id);
      }
      assert.equal(g.view('watcher').myHole, null);
      if (g.phase === 'result') { g.action(pickR(ids), { type: 'next' }); continue; }
      const id = g.turn, c = g.view(id).can, r = Math.random();
      if (r < .15) g.action(id, { type: 'fold' });
      else if (c.toCall === 0 && r < .6) g.action(id, { type: 'check' });
      else if (c.canRaise && r < .75) g.action(id, { type: 'raise', to: r < .7 ? c.max : Math.min(c.max, c.min + Math.floor(Math.random() * 100)) });
      else if (c.toCall > 0) g.action(id, { type: 'call' }); else g.action(id, { type: 'check' });
    }
    assert.equal(g.phase, 'over'); assert.equal(ids.reduce((x, id) => x + g.chips[id], 0), n * TOTAL);
  }
});

test('Poker: blinds, illegal moves, side pots and who wins', () => {
  const P = G('poker'), C = (r, s) => ({ r, s }), err = (g, id, d, re) => assert.throws(() => g.action(id, d), re);
  const g = P.create(players(3), fakeApi); // a dealer, b small blind 10, c big blind 20, a acts first
  assert.equal(g.dealer, 0); assert.deepEqual([g.bet.b, g.bet.c], [10, 20]); assert.equal(g.turn, 'a');
  err(g, 'b', { type: 'call' }, /Not your turn/); err(g, 'a', { type: 'check' }, /match/); err(g, 'a', { type: 'raise', to: 30 }, /smallest raise/);
  err(g, 'a', { type: 'raise', to: 5000 }, /only have/); err(g, 'a', { type: 'raise', to: 20 }, /more than/);
  g.action('a', { type: 'call' }); g.action('b', { type: 'call' });
  assert.equal(g.turn, 'c'); g.action('c', { type: 'check' }); // big blind gets the option
  assert.equal(g.street, 1); assert.equal(g.board.length, 3); assert.equal(g.turn, 'b'); // first live player left of the dealer
  // side pot: a is all in for 100, b and c go on to 300; c has the best hand, a the second best
  const h = P.create(players(3), fakeApi);
  h.chips = { a: 100, b: 1000, c: 1000 };
  h.hole = { a: [C('K', '♠'), C('K', '♥')], b: [C('2', '♠'), C('3', '♦')], c: [C('A', '♠'), C('A', '♥')] };
  h.board = [C('7', '♣'), C('8', '♦'), C('9', '♠'), C('J', '♦'), C('4', '♣')]; h.street = 3;
  h.folded = { a: false, b: false, c: false }; h.dealt = { a: true, b: true, c: true }; h.allIn = { a: true, b: false, c: false };
  h.total = { a: 100, b: 300, c: 300 }; h.bet = { a: 0, b: 0, c: 0 }; h.chips = { a: 0, b: 700, c: 700 };
  h.showdown();
  assert.deepEqual(h.result.won, { c: 700 }); assert.equal(h.chips.c, 1400); // c wins the side pot and the main pot
  h.chips = { a: 0, b: 700, c: 700 }; h.hole.c = [C('2', '♣'), C('5', '♦')]; h.total = { a: 100, b: 300, c: 300 }; h.phase = 'bet'; h.showdown();
  assert.equal(h.result.won.a, 300); assert.equal(h.result.won.c, 400); // the main pot to a's pair, the side pot to c's better high card
  // everyone else folds: the last player takes the blinds
  const f = P.create(players(3), fakeApi); f.action('a', { type: 'fold' }); f.action('b', { type: 'fold' });
  assert.equal(f.phase, 'result'); assert.equal(f.result.won.c, 30); assert.equal(f.view('c').result.shown, null);
  // heads-up: the dealer posts the small blind and acts first before the flop
  const hu = P.create(players(2), fakeApi); assert.equal(hu.blinds.small, 'a'); assert.equal(hu.turn, 'a');
});

test('Bridge: bidding order, legality and how the auction ends', () => {
  const B = G('bridge'), au = calls => calls.map(([seat, call]) => ({ seat, call }));
  assert.ok(B._bidValue({ level: 1, strain: 'C' }) < B._bidValue({ level: 1, strain: 'N' }));
  assert.ok(B._bidValue({ level: 1, strain: 'N' }) < B._bidValue({ level: 2, strain: 'C' }));
  assert.equal(B._bidValue({ level: 7, strain: 'N' }), 34);
  assert.equal(B._legalError([], 0, '1C'), null);
  assert.match(B._legalError(au([[0, '1H']]), 1, '1H'), /higher/);
  assert.match(B._legalError(au([[0, '1H']]), 1, '1D'), /higher/);
  assert.equal(B._legalError(au([[0, '1H']]), 1, '1S'), null);
  assert.equal(B._legalError(au([[0, '1H']]), 1, '2C'), null);
  assert.match(B._legalError([], 0, '8C'), /bid/); assert.match(B._legalError([], 0, '1Z'), /bid/);
  // double only an opponent's bid, redouble only your own side's doubled bid
  assert.ok(B._legalError([], 0, 'X')); assert.ok(B._legalError(au([[0, '1H']]), 0, 'X'), 'not your own bid');
  assert.equal(B._legalError(au([[0, '1H']]), 1, 'X'), null); assert.equal(B._legalError(au([[0, '1H']]), 2, 'X'), null, 'partners are hidden: anyone else');
  assert.ok(B._legalError(au([[0, '1H'], [1, 'X']]), 2, 'X'), 'already doubled');
  assert.ok(B._legalError(au([[0, '1H'], [1, 'X']]), 2, 'XX'), 'only the bidder redoubles');
  assert.equal(B._legalError(au([[0, '1H'], [1, 'X'], [2, 'P']]), 0, 'XX'), null);
  assert.ok(B._legalError(au([[0, '1H'], [1, 'X']]), 1, 'XX'), 'the doubler cannot redouble');
  assert.ok(B._legalError(au([[0, '1H']]), 2, 'XX'));
  // three passes after a bid end it; four opening passes pass the hand out; fewer don't
  assert.ok(B._auctionOver(au([[0, 'P'], [1, 'P'], [2, 'P'], [3, 'P']])));
  assert.ok(!B._auctionOver(au([[0, 'P'], [1, 'P'], [2, 'P']])));
  assert.ok(B._auctionOver(au([[0, '1C'], [1, 'P'], [2, 'P'], [3, 'P']])));
  assert.ok(!B._auctionOver(au([[0, '1C'], [1, 'P'], [2, 'P']])));
  assert.ok(B._auctionOver(au([[0, 'P'], [1, '1C'], [2, 'P'], [3, 'P'], [0, 'P']])));
  assert.ok(!B._auctionOver(au([[0, '1C'], [1, 'P'], [2, 'P'], [3, 'X']])));
  // through the game object: wrong turn, illegal bid, then a passed-out hand is dealt again
  const g = B.create(players(4), fakeApi);
  assert.equal(g.turn, 'a'); assert.throws(() => g.action('b', { type: 'pass' }), /Not your turn/);
  g.action('a', { type: 'bid', level: 1, strain: 'H' });
  assert.throws(() => g.action('b', { type: 'bid', level: 1, strain: 'D' }), /higher/);
  assert.throws(() => g.action('b', { type: 'redouble' }), /redouble/);
  const g2 = B.create(players(4), fakeApi), before = JSON.stringify(g2.hands);
  for (const id of 'abcd') g2.action(id, { type: 'pass' });
  assert.equal(g2.phase, 'handEnd'); assert.ok(g2.view('a').result.passedOut);
  g2.action('a', { type: 'next' });
  assert.equal(g2.phase, 'bidding'); assert.equal(g2.dealer, 1); assert.equal(g2.history.length, 0); assert.equal(g2.view('a').deal, 1);
  assert.notEqual(JSON.stringify(g2.hands), before);
});

test('Bridge: trick winners, calling a card, follow suit and reveal', () => {
  const B = G('bridge'), C = (r, s) => ({ r, s });
  const plays = (...cs) => cs.map(([seat, r, s]) => ({ seat, card: C(r, s) }));
  assert.equal(B._trickWinner(plays([0, '5', '♠'], [1, 'K', '♠'], [2, '9', '♠'], [3, 'A', '♥']), 'N'), 1, 'no trump: highest of the suit led');
  assert.equal(B._trickWinner(plays([0, '5', '♠'], [1, 'K', '♠'], [2, '2', '♣'], [3, 'A', '♠']), 'C'), 2, 'a trump beats the suit led');
  assert.equal(B._trickWinner(plays([0, '5', '♣'], [1, 'K', '♣'], [2, '2', '♣'], [3, 'A', '♠']), 'C'), 1, 'highest trump');
  const g = B.create(players(4), fakeApi);
  const rest = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
  g.hands = ['♠', '♥', '♦', '♣'].map(s => rest.map(r => C(r, s)));
  g.action('a', { type: 'bid', level: 1, strain: 'S' });
  g.action('b', { type: 'pass' }); g.action('c', { type: 'bid', level: 2, strain: 'S' }); g.action('d', { type: 'pass' });
  g.action('a', { type: 'pass' }); g.action('b', { type: 'pass' });
  assert.equal(g.phase, 'call'); assert.equal(g.contract.declarer, 2, 'c made the winning bid'); assert.equal(g.turn, 'c');
  assert.throws(() => g.action('a', { type: 'call', card: C('A', '♠') }), /Only the declarer/);
  assert.throws(() => g.action('c', { type: 'play', card: C('A', '♦') }), /Call a card|Not now/);
  assert.throws(() => g.action('c', { type: 'call', card: C('A', '♦') }), /own hand/, 'own card is rejected');
  assert.equal(g.phase, 'call', 'a refused call changes nothing'); assert.equal(g.called, null);
  assert.throws(() => g.action('c', { type: 'call', card: C('Z', '♦') }), /isn.t a card/);
  // before the call nobody sees a called card; after it, only the holder is told
  g.action('c', { type: 'call', card: C('A', '♠') });
  assert.equal(g.phase, 'play'); assert.equal(g.turn, 'c', 'the declarer leads');
  assert.deepEqual(g.view('d').called, C('A', '♠'));
  const partnerViews = { a: true, b: false, c: false, d: false };
  for (const id of 'abcd') { const v = g.view(id); assert.equal(v.youPartner, partnerViews[id], id); assert.equal(v.partner, null); assert.equal(v.revealed, false); }
  assert.equal(g.view('watcher').youPartner, false);
  assert.ok(!JSON.stringify(g.view('d')).includes('"partner":"a"'));
  g.action('c', { type: 'play', card: C('2', '♦') });
  assert.equal(g.view('b').partner, null, 'still hidden');
  assert.throws(() => g.action('a', { type: 'play', card: C('A', '♠') }), /Not your turn/);
  g.action('d', { type: 'play', card: C('2', '♣') }); // d holds only clubs, so any card is legal
  assert.equal(g.view('b').partner, null, 'still hidden');
  // a holds only spades and has no diamonds, so the called ace may be played
  g.action('a', { type: 'play', card: C('A', '♠') });
  for (const id of 'abcd') { const v = g.view(id); assert.equal(v.revealed, true); assert.equal(v.partner, 'a'); }
});

test('Bridge: scoring known contracts', () => {
  const S = G('bridge')._score, k = (level, strain, dbl = 0) => ({ level, strain, dbl });
  assert.equal(S(k(4, 'S'), 10), 420, '4S making: 120 + game');
  assert.equal(S(k(3, 'N'), 9), 400, '3NT making: 100 + game');
  assert.equal(S(k(3, 'N'), 10), 430, '3NT +1');
  assert.equal(S(k(1, 'N'), 7), 90, '1NT making: 40 + part-score');
  assert.equal(S(k(2, 'D'), 8), 90, '2D making: 40 + 50');
  assert.equal(S(k(5, 'C'), 11), 400, '5C making: 100 + game');
  assert.equal(S(k(6, 'H'), 12), 980, '6H: 180 + 300 + 500');
  assert.equal(S(k(7, 'N'), 13), 1520, '7NT: 220 + 300 + 1000');
  assert.equal(S(k(4, 'H'), 11), 450, '4H +1');
  assert.equal(S(k(2, 'S', 1), 8), 470, '2S doubled: 120 + 300 game + 50');
  assert.equal(S(k(1, 'C', 1), 8), 240, '1C doubled +1');
  assert.equal(S(k(1, 'C', 2), 7), 230, '1C redoubled: 80 + part-score + 100');
  assert.equal(S(k(4, 'S'), 9), -50); assert.equal(S(k(4, 'S'), 7), -150);
  assert.equal(S(k(4, 'H', 1), 9), -100); assert.equal(S(k(4, 'H', 1), 8), -300);
  assert.equal(S(k(4, 'H', 1), 7), -500); assert.equal(S(k(4, 'H', 1), 6), -800);
  assert.equal(S(k(4, 'H', 2), 9), -200); assert.equal(S(k(4, 'H', 2), 8), -600);
  assert.equal(S(k(7, 'N'), 12), -50);
  // declarer side (declarer seat 1 + partner seat 3) vs the two defenders, running per-player totals
  const B = G('bridge'), g = B.create(players(4), fakeApi);
  g.contract = { level: 4, strain: 'S', dbl: 0, declarer: 1 }; g.partnerSeat = 3; g.called = { r: 'A', s: '♠' }; g.tricksWon = [1, 4, 2, 6]; g.phase = 'play'; g.played = 13;
  g.endHand(); assert.deepEqual(g.total, [-420, 420, -420, 420], '10 tricks between declarer and partner makes 4S');
  assert.equal(g.result.partner, 'd'); assert.equal(g.result.made, true); assert.deepEqual(g.result.gain, [-420, 420, -420, 420]);
  g.deal(); g.contract = { level: 4, strain: 'S', dbl: 0, declarer: 1 }; g.partnerSeat = 0; g.called = { r: 'A', s: '♠' }; g.tricksWon = [4, 4, 2, 3]; g.endHand();
  assert.deepEqual(g.total, [-520, 320, -320, 520], 'down two: declarer side -100, defenders +100');
  assert.equal(g.history.length, 2); assert.equal(g.phase, 'handEnd');
  while (g.history.length < 4) { g.deal(); g.contract = { level: 1, strain: 'N', dbl: 0, declarer: 0 }; g.partnerSeat = 2; g.called = { r: 'A', s: '♠' }; g.tricksWon = [3, 3, 4, 3]; g.endHand(); }
  assert.equal(g.phase, 'over'); assert.equal(g.history.length, 4);
  const top = Math.max(...g.total); assert.deepEqual(g.winners.slice().sort(), g.order.filter((_, i) => g.total[i] === top).sort());
  assert.equal(g.view('a').winners.length, g.winners.length);
});

test('Bridge: a view never leaks another hand or the partner early, and full random games finish', () => {
  const B = G('bridge'), ids = ['a', 'b', 'c', 'd'], key = c => c.r + c.s;
  const STR = ['C', 'D', 'H', 'S', 'N'];
  for (let t = 0; t < 40; t++) {
    const g = B.create(players(4), fakeApi);
    let steps = 0, sawPartner = 0, deals = 0;
    while (g.phase !== 'over' && steps++ < 5000) {
      for (const id of ids) {
        const v = g.view(id), j = JSON.stringify({ ...v, history: null, result: null }), seat = g.order.indexOf(id); // past deals' results may name cards
        assert.deepEqual(v.hand.map(key).sort(), g.hands[seat].map(key).sort());
        assert.ok(!('dummy' in v) && !('teams' in v));
        const allowed = new Set([...g.hands[seat], ...g.trick.map(p => p.card), ...(g.lastTrick ? g.lastTrick.plays.map(p => p.card) : []), ...(g.called ? [g.called] : [])].map(key));
        for (const other of [0, 1, 2, 3]) if (other !== seat) for (const c of g.hands[other]) if (!allowed.has(key(c))) assert.ok(!j.includes(`"r":"${c.r}","s":"${c.s}"`), 'another hand leaked into a view');
        // the partner is only ever named to others once revealed; only the holder sees the flag
        if (g.partnerSeat != null && g.phase !== 'handEnd' && g.phase !== 'over') {
          assert.equal(v.youPartner, seat === g.partnerSeat);
          if (!g.revealed) { assert.equal(v.partner, null); assert.ok(!j.includes('"partner":"'), 'partner id must not appear'); }
          else assert.equal(v.partner, g.order[g.partnerSeat]);
        } else if (g.partnerSeat == null) assert.equal(v.youPartner, false);
      }
      if (g.phase !== 'handEnd' && g.phase !== 'over') { const sv = g.view('watcher'); assert.equal(sv.hand, null); assert.equal(sv.legal, null); assert.equal(sv.youPartner, false); if (!g.revealed) assert.equal(sv.partner, null); }
      if (g.phase === 'bidding') {
        const id = g.turn, v = g.view(id), r = Math.random();
        const high = v.high ? (v.high.level - 1) * 5 + STR.indexOf(v.high.strain) : -1;
        if (r < .08 && v.can.double) g.action(id, { type: 'double' });
        else if (r < .12 && v.can.redouble) g.action(id, { type: 'redouble' });
        else if (r < .4 && high < 33) { const n = high + 1 + Math.floor(Math.random() * Math.min(4, 34 - high - 1)); g.action(id, { type: 'bid', level: Math.floor(n / 5) + 1, strain: STR[n % 5] }); }
        else g.action(id, { type: 'pass' });
      } else if (g.phase === 'call') {
        const mine = g.hands[g.contract.declarer].map(key), pool = []; for (const s of ['♠', '♥', '♦', '♣']) for (const r of ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A']) if (!mine.includes(r + s)) pool.push({ r, s });
        g.action(g.turn, { type: 'call', card: pickR(pool) }); sawPartner++;
        assert.notEqual(g.partnerSeat, g.contract.declarer);
      } else if (g.phase === 'play') {
        const v = g.view(g.turn), card = pickR(v.legal);
        g.action(g.turn, { type: 'play', card });
      } else g.action(pickR(ids), { type: 'next' });
    }
    assert.equal(g.phase, 'over'); assert.equal(g.history.length, 4); assert.ok(sawPartner >= 4);
    for (const r of g.history) { assert.equal(r.gain.length, 4); assert.equal(r.gain.filter(x => x === r.points).length, 2); assert.equal(r.gain.reduce((n, x) => n + x, 0), 0); }
    assert.equal(g.total.reduce((n, x) => n + x, 0), 0);
    assert.ok(g.view('a').winners.length >= 1);
  }
});

test('Bridge: plays a full simulated hand through the server module', () => {
  const B = G('bridge'), g = B.create(players(4), fakeApi);
  for (const [id, call] of [['a', { type: 'pass' }], ['b', { type: 'bid', level: 1, strain: 'N' }], ['c', { type: 'pass' }], ['d', { type: 'bid', level: 2, strain: 'H' }], ['a', { type: 'pass' }], ['b', { type: 'pass' }], ['c', { type: 'pass' }]]) g.action(id, call);
  assert.equal(g.phase, 'call'); assert.equal(g.contract.strain, 'H'); assert.equal(g.contract.declarer, 3, 'd made the winning bid');
  const own = new Set(g.hands[3].map(c => c.r + c.s)), other = g.hands[1][0];
  assert.ok(!own.has(other.r + other.s)); g.action('d', { type: 'call', card: other });
  assert.equal(g.turn, 'd', 'the declarer leads'); assert.equal(g.view('b').youPartner, true);
  const seen = new Set(); let n = 0, revealedAt = -1;
  while (g.phase === 'play') {
    const v = g.view(g.turn); assert.ok(v.legal.length); const card = v.legal[0];
    seen.add(card.r + card.s); g.action(g.turn, { type: 'play', card }); n++;
    if (revealedAt < 0 && g.revealed) { revealedAt = n; assert.equal(g.lastTrick ? true : true, true); assert.equal(g.view('c').partner, 'b'); }
  }
  assert.ok(revealedAt > 0); assert.equal(n, 52); assert.equal(seen.size, 52); assert.equal(g.phase, 'handEnd');
  assert.equal(g.tricksWon.reduce((a, b) => a + b, 0), 13);
  const r = g.view('a').result; assert.equal(r.tricks, g.tricksWon[3] + g.tricksWon[1]); assert.equal(r.partner, 'b');
  assert.equal(r.gain[3], r.points); assert.equal(r.gain[1], r.points); assert.equal(r.gain[0], -r.points);
  g.action('b', { type: 'next' }); assert.equal(g.phase, 'bidding'); assert.equal(g.dealNo, 2); assert.equal(g.dealer, 1);
});

test('Bananagrams: tiles, peeling, swapping and the finish', () => {
  const BG = G('bananagrams'), { _check: check } = BG;
  // the bag
  const full = BG.create(players(2), fakeApi), quick = BG.create(players(2), { option: 'quick' });
  assert.equal(full.pool.length + 2 * full.start, 144);
  assert.equal(quick.pool.length + 2 * quick.start, 65);
  for (const [n, start] of [[2, 21], [4, 21], [5, 15], [6, 15], [7, 11], [8, 11]]) {
    const g = BG.create(players(n), fakeApi);
    assert.equal(g.hand.a.length, start); assert.equal(g.pool.length + n * start, 144);
  }
  // what a phone may see: its own tiles, only counts for the rest
  const v = full.view('a');
  assert.equal(v.hand.length, 21); assert.deepEqual(v.tiles, [{ id: 'a', n: 21 }, { id: 'b', n: 21 }]);
  assert.ok(!JSON.stringify(v).includes(JSON.stringify(full.hand.b)) && !('pool' in v && Array.isArray(v.pool)), 'no other tiles');
  assert.equal(full.view('zz').hand, null);
  // layouts
  const across = (word, r = 0, c = 0) => [...word].map((l, i) => [r, c + i, l]);
  assert.deepEqual(check([...'CAT'], across('CAT')), ['CAT']);
  assert.throws(() => check([...'CATS'], [...across('CAT'), [1, 2, 'S']]), /Not a word: TS/);
  assert.deepEqual(check([...'CATS'], [...across('CATS')]), ['CATS']);
  assert.throws(() => check([...'CAT'], across('CAX')), /don’t hold/);
  assert.throws(() => check([...'CAT'], across('CA')), /1 tile to place/);
  assert.throws(() => check([...'CAT'], [[0, 0, 'C'], [0, 1, 'A'], [3, 3, 'T']]), /join up/);
  assert.throws(() => check([...'CAZ'], across('CAZ')), /Not a word: CAZ/);
  assert.throws(() => check([...'CAT'], [[0, 0, 'C'], [0, 0, 'A'], [0, 1, 'T']]), /isn’t valid/);
  assert.throws(() => check([...'CAT'], [[0, 0, 'c'], [0, 1, 'A'], [0, 2, 'T']]), /isn’t valid/);
  assert.throws(() => check([...'CAT'], [[0, -1, 'C'], [0, 1, 'A'], [0, 2, 'T']]), /isn’t valid/);
  // words must be valid both ways
  assert.deepEqual(check([...'BANANATE'], [...across('BANANA', 2, 0), [0, 2, 'T'], [1, 2, 'E']]).sort(), ['BANANA', 'TEN']);
  // peeling: a wrong board changes nothing; a right one gives everybody a tile
  const g = BG.create(players(3), fakeApi);
  g.hand.a = [...'CAT'].sort(); const before = JSON.stringify(g.hand), pool = g.pool.length;
  assert.throws(() => g.action('a', { type: 'peel', grid: across('CAX') }));
  assert.equal(JSON.stringify(g.hand), before);
  g.action('a', { type: 'peel', grid: across('CAT') });
  assert.equal(g.pool.length, pool - 3); assert.deepEqual(g.view('a').tiles.map(t => t.n), [4, 22, 22]);
  assert.deepEqual(g.last, { by: 'a', kind: 'peel', n: 1 });
  // swapping: one tile back, three out, never the same one straight away
  const d = BG.create(players(2), fakeApi); d.hand.a = [...'QABCDEF'].sort(); const p0 = d.pool.length;
  assert.throws(() => d.action('a', { type: 'dump', letter: 'Z' }), /don’t hold/);
  d.action('a', { type: 'dump', letter: 'Q' });
  assert.equal(d.hand.a.length, 9); assert.equal(d.pool.length, p0 - 2);
  assert.equal(d.hand.a.filter(l => l === 'Q').length, 0);
  d.pool.length = 2; assert.throws(() => d.action('a', { type: 'dump', letter: 'A' }), /Fewer than 3/);
  // the finish: with fewer tiles in the bag than players, the next complete board wins
  const f = BG.create(players(3), fakeApi); f.pool.length = 2; f.hand.b = [...'DOG'].sort();
  assert.equal(f.view('a').finale, true);
  f.action('b', { type: 'peel', grid: across('DOG') });
  assert.equal(f.phase, 'over'); assert.deepEqual(f.winners, ['b']); assert.equal(f.view('c').layout.length, 3);
  assert.throws(() => f.action('a', { type: 'peel', grid: across('CAT') }), /over/);
  // a random game of dumping and peeling never loses or invents a tile
  for (let t = 0; t < 30; t++) {
    const n = 2 + (t % 7), x = BG.create(players(n), fakeApi), total = () => x.pool.length + x.order.reduce((s, id) => s + x.hand[id].length, 0);
    for (let i = 0; i < 40 && x.phase === 'play'; i++) {
      const id = pickR(x.order);
      try { x.action(id, { type: 'dump', letter: pickR(x.hand[id]) }); } catch {}
      assert.equal(total(), 144);
    }
  }
});

test('Tower of Equations: reading towers, moves, bidding and scoring', () => {
  const T = G('tower-of-equations'), val = T._value;
  // towers read from the top down; × and ÷ first; a division must be whole
  assert.equal(val(['*2', '+3', '5']), 11); assert.equal(val(['+3', '5']), 8); assert.equal(val(['/2', '+4', '6']), 8);
  assert.equal(val(['*3', '-2', '9']), 3); assert.equal(val(['/4', '6']), null); assert.equal(val(['5']), null);
  assert.equal(val(['2', '+3', '5']), null, 'a number below the top isn’t allowed'); assert.equal(val(['+3', '*2']), null);
  assert.equal(val(['-3', '2']), -1);
  // moves: lift a block with what's above it; flipping reverses a bundle
  const s = [['a', 'b', 'c'], ['d'], []];
  assert.deepEqual(T._lift(s, 0, 1, 1), [['a'], ['d', 'b', 'c'], []]); assert.deepEqual(s, [['a', 'b', 'c'], ['d'], []], 'the original is untouched');
  assert.equal(T._lift(s, 0, 0, 2), null, 'a whole stack onto an empty space changes nothing'); assert.equal(T._lift(s, 0, 1, 0), null);
  assert.deepEqual(T._flip(s, 0, 1), [['a', 'c', 'b'], ['d'], []]); assert.equal(T._flip(s, 0, 2), null);
  // every target is reachable in exactly the moves said, and no sooner
  for (let t = 0; t < 12; t++) {
    const g = T.create(players(3), fakeApi);
    assert.ok(g.min >= 1 && g.min <= 3 && g.solution.length === g.min);
    let slots = g.stacks;
    for (const a of g.solution) slots = a.type === 'flip' ? T._flip(slots, a.slot, a.index) : T._lift(slots, a.from, a.index, a.to);
    assert.ok(slots.some(x => val(x) === g.target.value && x.length === g.target.height), 'the stored solution works');
    const early = T._search(g.stacks, g.min - 1);
    assert.ok(!early.some(x => x.value === g.target.value && x.height === g.target.height), 'nothing shorter');
    assert.equal(g.view('a').minMoves, null, 'the shortest length isn’t shown while playing');
  }
  // a round: first caller builds it
  const g = T.create(players(3), fakeApi), v0 = g.view('a');
  assert.equal(v0.phase, 'think'); assert.throws(() => g.action('a', { type: 'bid', n: 0 }), /from 1 to/); assert.throws(() => g.action('a', { type: 'move', from: 0, index: 0, to: 1 }), /Not now/);
  g.action('b', { type: 'bid', n: g.min + 2 }); assert.equal(g.phase, 'undercut'); assert.equal(g.first, 'b');
  assert.throws(() => g.action('c', { type: 'bid', n: g.min + 2 }), /fewer/);
  g.action('c', { type: 'bid', n: g.min + 1 }); assert.deepEqual(g.best, { id: 'c', n: g.min + 1 });
  g.tick(Date.now() + 40000); assert.equal(g.phase, 'build'); assert.equal(g.builder, 'c');
  assert.throws(() => g.action('b', { type: 'move', from: 0, index: 0, to: 4 }), /Only the lowest/);
  const before = JSON.stringify(g.stacks);
  for (const a of g.solution) g.action('c', a);
  assert.equal(g.phase, 'result'); assert.equal(g.outcome.kind, 'success');
  assert.deepEqual([g.score.a, g.score.b, g.score.c], [0, 0, 2], 'an undercutter scores 2');
  assert.notEqual(JSON.stringify(g.stacks), before, 'the tower stays for the next round');
  assert.equal(g.view('a').minMoves, g.min);
  g.action('a', { type: 'next' }); assert.equal(g.round, 2); assert.equal(g.phase, 'think');
  // too many moves: -1 for the first caller, and the blocks go back
  const f = T.create(players(2), fakeApi), start = JSON.stringify(f.stacks);
  f.action('a', { type: 'bid', n: 1 }); assert.equal(f.phase, 'build', 'a call of 1 can’t be undercut');
  if (f.min > 1) { const tall = f.stacks.findIndex(x => x.length >= 2); f.action('a', { type: 'move', from: tall, index: f.stacks[tall].length - 1, to: 4 }); assert.equal(f.outcome.kind, 'fail'); assert.equal(f.score.a, -1); assert.equal(JSON.stringify(f.stacks), start, 'put back as it was'); }
  // out of time, no calls, giving up
  const t1 = T.create(players(2), fakeApi); t1.tick(Date.now() + 130000); assert.equal(t1.outcome.kind, 'nobid'); assert.deepEqual(Object.values(t1.score), [0, 0]);
  const t2 = T.create(players(2), fakeApi); t2.action('a', { type: 'bid', n: 5 }); t2.tick(Date.now() + 40000); t2.tick(Date.now() + 120000);
  assert.equal(t2.outcome.why, 'time'); assert.equal(t2.score.a, -1);
  const t3 = T.create(players(2), fakeApi); t3.action('a', { type: 'bid', n: 1 }); t3.action('a', { type: 'giveup' }); assert.equal(t3.outcome.why, 'gave up');
  // the end: 3 points wins, or the best score after 12 rounds
  const w = T.create(players(3), fakeApi); w.score.b = 3; w.phase = 'result'; w.action('a', { type: 'next' });
  assert.equal(w.phase, 'over'); assert.deepEqual(w.winners, ['b']);
  const e = T.create(players(3), fakeApi); e.round = 12; e.score = { a: 2, b: 2, c: -1 }; e.phase = 'result'; e.action('c', { type: 'next' });
  assert.deepEqual(e.winners, ['a', 'b']);
  // a whole game of bots who find the shortest way and call it
  for (let n = 0; n < 6; n++) {
    const x = T.create(players(2 + n % 3), fakeApi); let guard = 0;
    while (x.phase !== 'over' && guard++ < 60) {
      if (x.phase === 'think') x.action(x.order[guard % x.order.length], { type: 'bid', n: x.min });
      if (x.phase === 'undercut') x.tick(Date.now() + 40000);
      if (x.phase === 'build') for (const a of x.solution) { if (x.phase === 'build') x.action(x.builder, a); }
      if (x.phase === 'result') x.action(x.order[0], { type: 'next' });
    }
    assert.equal(x.phase, 'over'); assert.ok(x.winners.length >= 1);
  }
});

test('Pattern Memory: dealing, distinct patterns, secrecy, scoring and rounds', () => {
  const PM = G('pattern-memory'), D = PM._data, { parse, diff } = { parse: PM._parse, diff: PM._diff };
  const tilesOf = c => parse(c).tiles, valid = c => /^p[0-5][0-7]{16}$/.test(c);
  const minGap = codes => { let m = 99; for (let i = 0; i < codes.length; i++) for (let j = i + 1; j < codes.length; j++) m = Math.min(m, diff(tilesOf(codes[i]), tilesOf(codes[j]))); return m; };
  // a deal: 10 shown twice (second pass reordered), 25 in the grid (5 × 5) with exactly the 5 kept, all clearly different
  for (let t = 0; t < 300; t++) {
    const d = PM._deal([]), shown = new Set(d.shown);
    assert.equal(shown.size, 10); assert.equal(d.seq.length, 20); assert.ok([...d.seq, ...d.grid].every(valid));
    assert.deepEqual(d.seq.slice(0, 10).sort(), d.shown.slice().sort()); assert.deepEqual(d.seq.slice(10).sort(), d.shown.slice().sort());
    assert.notDeepEqual(d.seq.slice(0, 10), d.seq.slice(10)); assert.notEqual(d.seq[9], d.seq[10], 'none twice in a row');
    assert.equal(d.grid.length, 25); assert.equal(new Set(d.grid).size, 25);
    assert.equal(d.kept.length, 5); assert.ok(d.kept.every(c => shown.has(c) && d.grid.includes(c)));
    assert.deepEqual(d.grid.filter(c => shown.has(c)).sort(), d.kept.slice().sort(), 'the only shown patterns in the grid are the kept five');
    assert.ok(minGap(d.shown) >= D.SHOWN_APART - 3, 'the ten shown are clearly different from each other');
    assert.ok(minGap([...d.shown, ...d.grid.filter(c => !shown.has(c))]) >= D.OTHERS_APART - 3, 'nothing is a recolour or a near twin');
    for (const c of d.shown) { const { tiles } = parse(c); assert.ok(new Set(tiles).size >= 3, 'not too plain'); }
  }
  // a typical deal is comfortably apart (the relaxation is only a last resort)
  let typical = 0; for (let t = 0; t < 100; t++) { const d = PM._deal([]); if (minGap(d.shown) >= D.SHOWN_APART && minGap([...new Set([...d.shown, ...d.grid])]) >= D.OTHERS_APART) typical++; } assert.ok(typical >= 95, 'at least 95 of 100 deals meet the full gaps, got ' + typical);
  // same colours, different board: not a different pattern as far as the game is concerned
  assert.equal(diff(tilesOf('p0' + '0123'.repeat(4)), tilesOf('p3' + '0123'.repeat(4))), 0);
  // a whole game never repeats a pattern's board
  const g5 = PM.create(players(3), fakeApi), seenBoards = [];
  for (let r = 0; r < 5; r++) { seenBoards.push(...g5.shown.map(c => c.slice(2)), ...g5.grid.filter(c => !g5.shown.includes(c)).map(c => c.slice(2))); for (let i = 0; i < 3; i++) g5.tick(Date.now() + (r * 3 + i + 1) * 1e7); }
  assert.equal(new Set(seenBoards).size, seenBoards.length, 'no board twice in a 5-round game'); assert.equal(g5.phase, 'over');
  // views: the ten go out while shown but never with the grid; the answer stays hidden until the reveal
  const g = PM.create(players(3), fakeApi), seenIn = v => { const out = []; JSON.stringify(v, (k, x) => { if (typeof x === 'string' && valid(x)) out.push(x); return x; }); return out; };
  const hidden = g.shown.filter(c => !g.kept.includes(c)), kept = g.kept.slice(), grid = g.grid.slice(), wasShown = g.shown.slice();
  let v = g.view('a');
  assert.equal(v.phase, 'memorize'); assert.equal(v.seq.length, 20); assert.ok(!v.grid && !v.kept && !v.shown);
  assert.ok(v.deadlineIn > D.LEAD_MS + 19000 && v.deadlineIn <= D.LEAD_MS + 20000);
  assert.throws(() => g.action('a', { type: 'picks', flags: [] }), /Not now/);
  assert.equal(g.tick(Date.now() + D.LEAD_MS + 21000), true); assert.equal(g.phase, 'select');
  v = g.view('a'); assert.deepEqual(v.grid, grid); assert.ok(!v.seq && !v.kept && !v.shown && !v.got);
  assert.equal(seenIn(v).filter(c => hidden.includes(c)).length, 0, 'the five that are not in the grid are not sent');
  // picks, errors in this game's own words, scoring and the reveal
  const decoys = grid.filter(c => !kept.includes(c));
  assert.throws(() => g.action('a', { type: 'picks', flags: [...kept, decoys[0]] }), /up to 5 patterns/); assert.throws(() => g.action('a', { type: 'picks', flags: ['p0'] }), /patterns from the grid/);
  g.action('a', { type: 'picks', flags: [kept[0], decoys[0]] }); assert.deepEqual(g.view('b').picks, [], 'picks are private');
  assert.throws(() => g.action('a', { type: 'submit' }), /Pick 5 patterns first/);
  g.action('b', { type: 'submit', flags: kept }); g.tick(Date.now() + 1e8); assert.equal(g.phase, 'reveal');
  assert.deepEqual(g.got, { a: 0, b: 6, c: 0 }, 'standard: wrong picks cost a point, and all five right earns a bonus point'); assert.deepEqual(g.perfect, { a: false, b: true, c: false }); assert.deepEqual(g.view('a').perfect, g.perfect); assert.deepEqual(g.right, { a: 1, b: 5, c: 0 }); v = g.view('c'); assert.equal(v.penalty, true);
  assert.deepEqual([...v.kept].sort(), kept.slice().sort()); assert.deepEqual(v.shown.slice().sort(), wasShown.slice().sort()); assert.ok(!v.names, 'patterns have no names');
  // wrong picks cost a point each, so a round can go negative; the total follows; Flag Memory is unchanged
  const neg = PM.create(players(2), { option: '3' }); neg.tick(neg.deadline + 1);
  neg.action('a', { type: 'submit', flags: neg.grid.filter(c => !neg.kept.includes(c)).slice(0, 5) }); neg.action('b', { type: 'submit', flags: [...neg.kept.slice(0, 3), ...neg.grid.filter(c => !neg.kept.includes(c)).slice(0, 2)] });
  assert.deepEqual(neg.got, { a: -5, b: 1 }); assert.deepEqual(neg.score, { a: -5, b: 1 });
  const fm = G('flag-memory').create(players(2), { option: '3' }); fm.tick(fm.deadline + 1); fm.action('a', { type: 'submit', flags: fm.grid.filter(c => !fm.kept.includes(c)).slice(0, 5) }); fm.action('b', { type: 'submit', flags: fm.kept });
  assert.deepEqual(fm.got, { a: 0, b: 6 }, 'flags: wrong picks still cost nothing, and a perfect round is worth 6');
  const hp = PM.create(players(1), { option: '3', option2: 'hard' }); hp.tick(hp.deadline + 1); hp.action('a', { type: 'submit', flags: hp.kept }); assert.deepEqual(hp.got, { a: 6 }, 'hard: a perfect round also gets the bonus');
  assert.equal(PM.tag.text, 'Hard'); assert.equal(G('flag-memory').tag.text, 'Easy');
  // rounds option, ties, and surviving a save and load between requests
  assert.equal(PM.create(players(2), { option: '3' }).rounds, 3); assert.equal(PM.create(players(2), {}).rounds, 5);
  const t = PM.create(players(3), { option: '3' });
  for (let r = 0; r < 3; r++) { t.tick(t.deadline + 1); for (const id of ['a', 'b']) t.action(id, { type: 'submit', flags: t.kept }); t.tick(t.deadline + 1); for (const id of ['a', 'b', 'c']) t.action(id, { type: 'next' }); }
  assert.equal(t.phase, 'over'); assert.deepEqual(t.winners, ['a', 'b']); assert.deepEqual(t.score, { a: 18, b: 18, c: 0 });
  const saved = JSON.parse(JSON.stringify(PM.create(players(3), fakeApi))), back = Object.assign(Object.create(PM.Class.prototype), saved);
  back.tick(Date.now() + 1e7); assert.equal(back.phase, 'select'); back.action('a', { type: 'picks', flags: [back.grid[0]] });
  // bots: whole games, with the turn bar kept honest
  for (let n = 0; n < 6; n++) {
    const x = PM.create(players(2 + n % 7), { option: n % 2 ? '3' : '5' }); let guard = 0;
    while (x.phase !== 'over' && guard++ < 100) {
      if (x.phase === 'memorize') x.tick(x.deadline + 1);
      else if (x.phase === 'select') for (const { id } of players(x.order.length)) { if (x.submitted[id]) continue; const right = x.kept.slice(0, Math.floor(Math.random() * 6)), fill = x.grid.filter(c => !x.kept.includes(c)).slice(0, 5 - right.length); x.action(id, { type: 'submit', flags: [...right, ...fill] }); }
      else if (x.phase === 'reveal') for (const { id } of players(x.order.length)) { if (x.phase === 'reveal') x.action(id, { type: 'next' }); }
    }
    assert.equal(x.phase, 'over'); assert.ok(x.winners.length >= 1);
    assert.equal(Object.values(x.score).reduce((a, b) => a + b, 0), x.history.reduce((a, r) => a + Object.values(r).reduce((p, q) => p + q, 0), 0));
  }
  // every phone draws a pattern the same way: the drawing is a pure function of the code, and different boards look different
  const art = require('vm').runInNewContext(fs.readFileSync(path.join(__dirname, '..', 'public', 'pattern-art.js'), 'utf8') + ';PatternArt');
  assert.equal(art.PALETTES.length, D.PALETTES); assert.ok(art.valid('p3' + '01234567'.repeat(2))); assert.ok(!art.valid('p9' + '0'.repeat(16)) && !art.valid('p0123'));
  const d1 = PM._deal([]); assert.equal(art.svg(d1.shown[0]), art.svg(d1.shown[0]));
  assert.equal(new Set(d1.shown.map(art.svg)).size, 10); assert.ok(!/<script|onload|javascript:/i.test(art.svg('<script>')), 'a bad code draws only an empty board');
  // contrast: every colour set pairs a dark with a light for the background and the main colour
  const lum = hex => { const [r, g2, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(c => (c <= .03928 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4)); return .2126 * r + .7152 * g2 + .0722 * b; };
  for (const [bg, main, accent] of art.PALETTES) { const ratio = (a, b) => (Math.max(lum(a), lum(b)) + .05) / (Math.min(lum(a), lum(b)) + .05); assert.ok(ratio(bg, main) >= 4.5, 'main colour stands out: ' + bg + ' ' + main); assert.ok(ratio(bg, accent) >= 2.2, 'accent stands out: ' + bg + ' ' + accent); }
  const gal = require('../lib/gallery').gallery().find(e => e.id === 'pattern-memory'); assert.equal(gal.groups.length, 3); assert.ok(gal.groups.every(x => x.items.every(valid)));
});

test('Flag Memory: dealing, secrecy, picks, scoring and rounds', () => {
  // a game for one: starts with a single player, plays through and ends with that player as the winner
  for (const id of ['flag-memory', 'pattern-memory']) {
    const def = G(id); assert.equal(def.minPlayers, 1);
    const g = def.create(players(1), { option: '3' }); let guard = 0;
    while (g.phase !== 'over' && guard++ < 40) {
      if (g.phase === 'memorize') g.tick(Date.now() + 60000);
      else if (g.phase === 'select') { const v = g.view('a'); const keep = v.grid.slice(0, v.need); g.action('a', { type: 'picks', flags: keep }); g.action('a', { type: 'submit', flags: keep }); }
      else if (g.phase === 'reveal') g.action('a', { type: 'next' });
    }
    assert.equal(g.phase, 'over'); assert.deepEqual(g.winners, ['a']); assert.equal(g.view('a').rounds, 3);
  }
  const FM = G('flag-memory'), D = FM._data, codes = Object.keys(D.NAMES);
  // the flag pictures and the name list match exactly, and none is a heavy file
  const files = fs.readdirSync(path.join(__dirname, '..', 'public', 'flags')).filter(f => f.endsWith('.svg')).map(f => f.slice(0, -4)).sort();
  assert.deepEqual(files, codes.slice().sort()); assert.ok(codes.length >= 150);
  for (const c of codes) assert.ok(fs.statSync(path.join(__dirname, '..', 'public', 'flags', c + '.svg')).size <= 40000, c + ' is small');
  assert.ok(Object.values(D.NAMES).every(n => n && typeof n === 'string'));
  assert.ok(fs.existsSync(path.join(__dirname, '..', 'public', 'flags', 'LICENSE.txt')), 'the flag licence ships with the flags');
  // a deal: 10 shown twice (second pass reordered), 30 in the grid with exactly the 5 kept, no repeats
  for (let t = 0; t < 400; t++) {
    const d = FM._deal(t % 2 ? [] : codes.slice(0, 120)), shown = new Set(d.shown);
    assert.equal(shown.size, 10); assert.equal(d.seq.length, 20);
    assert.deepEqual(d.seq.slice(0, 10).sort(), d.shown.slice().sort()); assert.deepEqual(d.seq.slice(10).sort(), d.shown.slice().sort());
    assert.notDeepEqual(d.seq.slice(0, 10), d.seq.slice(10)); assert.notEqual(d.seq[9], d.seq[10], 'no flag twice in a row');
    assert.equal(d.grid.length, 30); assert.equal(new Set(d.grid).size, 30); assert.ok(d.grid.every(c => D.NAMES[c]));
    assert.equal(d.kept.length, 5); assert.ok(d.kept.every(c => shown.has(c) && d.grid.includes(c)));
    assert.deepEqual(d.grid.filter(c => shown.has(c)).sort(), d.kept.slice().sort(), 'the only shown flags in the grid are the kept five');
  }
  // a whole game never repeats a flag while the pool allows
  const g5 = FM.create(players(3), fakeApi), all = [];
  for (let r = 0; r < 5; r++) { all.push(...g5.shown, ...g5.grid.filter(c => !g5.shown.includes(c))); for (let i = 0; i < 3; i++) g5.tick(Date.now() + (r * 3 + i + 1) * 1e7); }
  assert.equal(new Set(all).size, all.length, 'no flag twice in a 5-round game'); assert.equal(g5.phase, 'over');
  // views: the ten flags go out while shown but never with the grid; the answer stays hidden until the reveal
  const g = FM.create(players(3), fakeApi), flagsIn = v => { const out = []; JSON.stringify(v, (k, x) => { if (typeof x === 'string' && D.NAMES[x]) out.push(x); return x; }); return out; };
  const hidden = g.shown.filter(c => !g.kept.includes(c)), wasShown = g.shown.slice(), kept = g.kept.slice(), grid = g.grid.slice();
  let v = g.view('a');
  assert.equal(v.phase, 'memorize'); assert.equal(v.seq.length, 20); assert.ok(!v.grid && !v.kept && !v.names && !v.shown);
  assert.ok(v.deadlineIn > D.LEAD_MS + 19000 && v.deadlineIn <= D.LEAD_MS + 20000, 'the clock covers the get-ready and 20 flags');
  assert.throws(() => g.action('a', { type: 'picks', flags: [] }), /Not now/);
  assert.equal(g.tick(Date.now() + 1000), false); // not yet
  assert.equal(g.tick(Date.now() + D.LEAD_MS + 21000), true); assert.equal(g.phase, 'select');
  v = g.view('a');
  assert.deepEqual(v.grid, grid); assert.ok(!v.seq && !v.kept && !v.names && !v.shown && !v.got, 'nothing about the answer');
  assert.equal(flagsIn(v).filter(c => hidden.includes(c)).length, 0, 'the five that are not in the grid are not sent');
  assert.deepEqual(v.picks, []); assert.deepEqual(v.submitted, []); assert.ok(v.deadlineIn > 29000, "30 seconds from when the grid appears");
  // picks: only grid flags, at most five, no repeats; yours only; submit needs five
  const decoy = grid.find(c => !kept.includes(c)), decoys = grid.filter(c => !kept.includes(c));
  assert.throws(() => g.action('a', { type: 'picks', flags: [...kept, decoy] }), /up to 5/); assert.throws(() => g.action('a', { type: 'picks', flags: [kept[0], kept[0]] }), /grid/);
  assert.throws(() => g.action('a', { type: 'picks', flags: ['zz'] }), /grid/); assert.throws(() => g.action('zz', { type: 'picks', flags: [] }), /not in this game/);
  g.action('a', { type: 'picks', flags: [kept[0], decoys[0]] }); assert.deepEqual(g.view('a').picks, [kept[0], decoys[0]]); assert.deepEqual(g.view('b').picks, [], 'picks are private');
  assert.throws(() => g.action('a', { type: 'submit' }), /Pick 5/);
  g.action('b', { type: 'submit', flags: kept }); assert.deepEqual(g.view('c').submitted, ['b']); assert.equal(g.phase, 'select');
  assert.throws(() => g.action('b', { type: 'picks', flags: [] }), /already submitted/);
  // time runs out: a's unsubmitted picks count as they are, c's empty picks score 0
  assert.equal(g.tick(Date.now() + D.LEAD_MS + 21000 + 31000 + 40000), true); assert.equal(g.phase, 'reveal');
  assert.deepEqual(g.got, { a: 1, b: 6, c: 0 }); assert.deepEqual(g.score, { a: 1, b: 6, c: 0 });
  v = g.view('c');
  assert.deepEqual([...v.kept].sort(), kept.slice().sort()); assert.deepEqual(v.shown.slice().sort(), wasShown.slice().sort()); assert.equal(v.names[kept[0]], D.NAMES[kept[0]]);
  assert.deepEqual(v.picks.a, [kept[0], decoys[0]]); assert.deepEqual(v.got, { a: 1, b: 6, c: 0 });
  // everyone ready starts the next round; one alone doesn't
  g.action('a', { type: 'next' }); g.action('a', { type: 'next' }); assert.equal(g.phase, 'reveal'); g.action('b', { type: 'next' }); assert.equal(g.round, 1);
  g.action('c', { type: 'next' }); assert.equal(g.round, 2); assert.equal(g.phase, 'memorize'); assert.deepEqual(g.view('a').scores.map(s => s.score), [1, 6, 0], 'scores carry over');
  assert.throws(() => g.action('a', { type: 'next' }), /Not yet/);
  // the rounds option, and ties share the win
  assert.equal(FM.create(players(2), { option: '3' }).rounds, 3); assert.equal(FM.create(players(2), { option: '5' }).rounds, 5); assert.equal(FM.create(players(2), {}).rounds, 5);
  const t = FM.create(players(3), { option: '3' });
  for (let r = 0; r < 3; r++) {
    t.tick(t.deadline + 1); for (const id of ['a', 'b']) t.action(id, { type: 'submit', flags: t.kept }); // c never picks, so the clock ends the round
    assert.equal(t.phase, 'select'); t.tick(t.deadline + 1);
    assert.equal(t.phase, 'reveal'); for (const id of ['a', 'b', 'c']) t.action(id, { type: 'next' });
  }
  assert.equal(t.phase, 'over'); assert.deepEqual(t.winners, ['a', 'b']); assert.deepEqual(t.score, { a: 18, b: 18, c: 0 }); assert.equal(t.history.length, 3);
  assert.deepEqual(t.view('c').winners, ['a', 'b']); assert.ok(!t.view('c').grid && !t.view('c').kept);
  // the game survives being saved and loaded between requests
  const saved = JSON.parse(JSON.stringify(FM.create(players(3), fakeApi))), back = Object.assign(Object.create(FM.Class.prototype), saved);
  back.tick(Date.now() + 1e7); assert.equal(back.phase, 'select'); back.action('a', { type: 'picks', flags: [back.grid[0]] });
  // bots that remember some flags: whole games, with the turn bar kept honest
  for (let n = 0; n < 8; n++) {
    const x = FM.create(players(2 + n % 7), { option: n % 2 ? '3' : '5' }); let guard = 0;
    while (x.phase !== 'over' && guard++ < 100) {
      if (x.phase === 'memorize') x.tick(x.deadline + 1);
      else if (x.phase === 'select') {
        for (const { id } of players(x.order.length)) { if (x.submitted[id]) continue; const right = x.kept.slice(0, Math.floor(Math.random() * 6)), fill = x.grid.filter(c => !x.kept.includes(c)).slice(0, 5 - right.length); x.action(id, { type: 'picks', flags: right }); x.action(id, { type: 'submit', flags: [...right, ...fill] }); }
      } else if (x.phase === 'reveal') for (const { id } of players(x.order.length)) { if (x.phase === 'reveal') x.action(id, { type: 'next' }); }
    }
    assert.equal(x.phase, 'over'); assert.ok(x.winners.length >= 1);
    assert.equal(Object.values(x.score).reduce((a, b) => a + b, 0), x.history.reduce((a, r) => a + Object.values(r).reduce((p, q) => p + q, 0), 0));
  }
  // the page and the admin's gallery know the game
  const gal = require('../lib/gallery').gallery().find(e => e.id === 'flag-memory'); assert.equal(gal.groups[0].items.length, codes.length);
});

test('Dixit: scoring, hidden owners, random games', () => {
  const D = G('dixit');
  for (let t = 0; t < 150; t++) {
    const choice = D.options.choices[t % D.options.choices.length], pack = choice.id, size = D._packs[pack].length;
    const n = 3 + (t % ((choice.maxPlayers || D.maxPlayers) - 2)), g = D.create(players(n), { option: pack });
    let s = 0;
    while (g.phase !== 'over' && s++ < 2000) {
      if (g.phase === 'clue') g.action(g.storyteller, { type: 'clue', card: pickR(g.hands[g.storyteller]), text: 'x' });
      else if (g.phase === 'submit') { const id = g.order.find(p => !g.played[p]); g.action(id, { type: 'submit', cards: g.hands[id].slice().sort(() => Math.random() - .5).slice(0, g.each) }); }
      else if (g.phase === 'vote') {
        const id = g.order.find(p => p !== g.storyteller && g.votes[p] == null);
        assert.ok(g.view(id).table.every(c => c.owner === undefined && c.voters === undefined), 'owners hidden while voting');
        assert.throws(() => g.action(id, { type: 'vote', card: g.played[id][0] }), /own card/);
        g.action(id, { type: 'vote', card: pickR(g.table.filter(c => !g.played[id].includes(c))) });
      } else g.action(pickR(g.order), { type: 'next' });
      const all = [...g.deck, ...g.discard, ...Object.values(g.hands).flat(), ...(g.phase === 'vote' || g.phase === 'reveal' || g.phase === 'over' ? g.table : Object.values(g.played).flat())];
      assert.equal(new Set(all).size, size); assert.equal(all.length, size); assert.ok(all.every(c => D._packs[pack].includes(c)));
    }
    assert.equal(g.phase, 'over'); assert.ok(g.winners.length >= 1 && g.scores[g.winners[0]] >= 30);
    assert.deepEqual(g.view('spectator').hand, []);
  }
  // one of three voters finds it: teller 3, finder 3, plus 1 per vote drawn
  const round = votes => {
    const g = D.create(players(4), fakeApi);
    g.action('a', { type: 'clue', card: g.hands.a[0], text: 'x' });
    for (const id of ['b', 'c', 'd']) g.action(id, { type: 'submit', cards: [g.hands[id][0]] });
    for (const [id, owner] of Object.entries(votes)) g.action(id, { type: 'vote', card: g.played[owner][0] });
    return g.gained;
  };
  assert.deepEqual(round({ b: 'a', c: 'b', d: 'b' }), { a: 3, b: 5, c: 0, d: 0 });
  assert.deepEqual(round({ b: 'a', c: 'a', d: 'a' }), { a: 0, b: 2, c: 2, d: 2 });
  assert.deepEqual(round({ b: 'c', c: 'd', d: 'c' }), { a: 0, b: 2, c: 4, d: 3 });
  const g = D.create(players(3), fakeApi);
  assert.equal(g.hands.b.length, 7);
  assert.throws(() => g.action('b', { type: 'clue', card: g.hands.b[0], text: 'x' }), /storyteller/);
  g.action('a', { type: 'clue', card: g.hands.a[0], text: 'x' });
  assert.throws(() => g.action('b', { type: 'submit', cards: [g.hands.b[0]] }), /two/);
  const fs = require('fs');
  for (const i of D._packs.all) assert.ok(fs.existsSync(path.join(__dirname, '..', 'public', 'dixit', i + '.jpg')), 'picture ' + i);
  // every pack: no repeats, enough cards for the most players it allows, and the lobby choices match the packs
  const choices = D.options.choices;
  assert.deepEqual(choices.map(c => c.id).sort(), Object.keys(D._packs).sort(), 'every pack can be picked, and every choice is a pack');
  for (const c of choices) {
    const cards = D._packs[c.id], most = c.maxPlayers || D.maxPlayers;
    assert.equal(new Set(cards).size, cards.length, c.id + ' has no repeated card');
    assert.ok(cards.length >= most * 6 + 3, `${c.id} is big enough for ${most} players`);
    assert.ok(cards.every(n => Number.isInteger(n) && n >= 1 && n <= D._packs.all.length), c.id + ' cards are real card numbers');
    for (let k = 0; k < 2; k++) { const g = D.create(players(Math.min(most, 4)), { option: c.id }); assert.ok(g.hands.a.every(n => cards.includes(n)), c.id + ' deals only its own cards'); }
  }
  for (const id of ['science', 'engravings', 'alchemy', 'labels', 'places', 'mosaics']) assert.ok(D._packs[id].length >= 30, id + ' has at least 30 cards');
  assert.ok(D._packs.dreams.every(n => n >= 85 && n <= 150), 'Dreams are the drawings, cards 85 to 150');
  assert.ok(D._packs.all.every(n => D._packs.both.includes(n) || ['science', 'engravings', 'alchemy', 'labels', 'places', 'mosaics'].some(id => D._packs[id].includes(n))), 'Everything is the sum of the packs');
});

test('Winners: every game can name one, teams win together', () => {
  const { winners } = require('../lib/winners');
  for (const def of require('../games').list) {
    const g = def.create(players(def.minPlayers), fakeApi);
    if (!g.winners) g.winners = [];
    const out = winners(def.id, g);
    assert.ok(Array.isArray(out) && out.every(id => g.order.includes(id)), def.id);
  }
  const av = G('avalon').create(players(5), fakeApi); av.winner = 'good';
  assert.equal(winners('avalon', av).length, 3);
  const sh = G('secret-hitler').create(players(5), fakeApi); sh.winner = 'fascist';
  assert.equal(winners('secret-hitler', sh).length, 2);
  const lu = G('lowest-unique').create(players(3), fakeApi); lu.p.b.score = 9;
  assert.deepEqual(winners('lowest-unique', lu), ['b']);
});

test('Turn bar: names who is up without giving away the Assassin', () => {
  assert.equal(seen.size, require('../games').list.length, 'every game was checked');
  const g = G('wall-go').create(players(2), fakeApi);
  assert.deepEqual(turnFor('wall-go', g, g.turn), { you: true, others: [], done: [], secret: null });
  const sg = G('sushi-go').create(players(3), fakeApi); sg.action('b', { type: 'pick', cards: [0] });
  assert.deepEqual(turnFor('sushi-go', sg, 'a'), { you: true, others: ['c'], done: ['b'], secret: null });
  const av = G('avalon').create(players(5), fakeApi); av.phase = 'assassinate';
  const killer = av.order.find(id => av.role[id] === 'assassin'), other = av.order.find(id => id !== killer);
  assert.deepEqual(turnFor('avalon', av, other), { you: false, others: [], done: [], secret: 'the Assassin' });
  assert.equal(turnFor('avalon', av, killer).you, true);
  g.phase = 'over'; assert.equal(turnFor('wall-go', g, 'a'), null);
});

test('Serialization round trip keeps classes, Sets and timers working', () => {
  const { serialize, deserialize } = require('../lib/hub');
  const room = { code: 'ABCD', v: 1, players: [], game: { id: 'memory-poker', playerIds: ['a', 'b'], inst: G('memory-poker').create(players(2)) } };
  room.game.inst.action('a', { type: 'skipMemo' });
  const back = deserialize(serialize(room));
  assert.ok(back.game.inst.ready instanceof Set && back.game.inst.ready.has('a'));
  assert.equal(back.game.inst.tick(Date.now() + 60000), true); // memorize deadline passes
  assert.equal(back.game.inst.phase, 'pick');
  const wg = G('wall-go').create(players(2)); const r2 = deserialize(serialize({ code: 'X', players: [], game: { id: 'wall-go', playerIds: [], inst: wg } }));
  assert.ok(r2.game.inst.walls instanceof Set && typeof r2.game.inst.regions === 'function');
});

// End-to-end over HTTP (same handler that runs on Vercel), in-memory store
async function e2e() {
  delete process.env.UPSTASH_REDIS_REST_URL; delete process.env.KV_REST_API_URL;
  const { server } = require('../server');
  await new Promise(r => server.listen(0, r));
  const base = 'http://localhost:' + server.address().port;
  const post = async body => { const r = await fetch(base + '/api/room', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }); return { status: r.status, ...(await r.json()) }; };
  const get = async q => { const r = await fetch(base + '/api/room?' + new URLSearchParams(q)); return { status: r.status, ...(await r.json()) }; };
  const A = await post({ op: 'create', name: 'Ann' });
  const code = A.joined.code, a = A.joined.playerId;
  const B = await post({ op: 'join', code: code.toLowerCase(), name: 'Ben' }); const b = B.joined.playerId;
  const C = await post({ op: 'join', code, name: 'Cy' }); const c = C.joined.playerId;
  let s = await get({ op: 'state', code, playerId: a });
  assert.equal(s.room.players.length, 3); assert.ok(s.room.players.every(p => p.connected));
  assert.equal((await get({ op: 'state', code, playerId: a, etag: s.etag })).same, true);
  assert.equal((await post({ op: 'start', code, playerId: b })).status, 403); // not host
  assert.equal((await get({ op: 'state', code, playerId: 'intruder' })).status, 403);
  await post({ op: 'select', code, playerId: a, gameId: 'lowest-unique' });
  s = await post({ op: 'start', code, playerId: a });
  assert.equal(s.game.id, 'lowest-unique');
  for (const [p, cards] of [[a, [1, 2]], [b, [1, 3]], [c, [4, 5]]]) await post({ op: 'action', code, playerId: p, data: { type: 'reveal', cards } });
  s = await get({ op: 'state', code, playerId: b });
  assert.equal(s.game.view.phase, 'play'); assert.equal(s.game.view.me.pair.join(), '1,3');
  const bad = await post({ op: 'action', code, playerId: b, data: { type: 'play', card: 7 } });
  assert.equal(bad.status, 400); assert.match(bad.error, /revealed/);
  // rejoin with same id keeps the seat
  const B2 = await post({ op: 'join', code, name: 'Ben', playerId: b });
  assert.equal(B2.joined.playerId, b); assert.equal(B2.game.view.me.pair.join(), '1,3');
  // concurrent actions are serialised (no lost updates)
  await Promise.all([[a, 1], [b, 1], [c, 4]].map(([p, card]) => post({ op: 'action', code, playerId: p, data: { type: 'play', card } })));
  s = await get({ op: 'state', code, playerId: a });
  assert.equal(s.game.view.phase, 'result'); assert.equal(s.game.view.last.winner, c);
  // suggestion box: needs text, keeps what was sent, limits one address to 5 an hour
  assert.equal((await post({ op: 'feedback', text: '   ' })).status, 400);
  assert.equal((await post({ op: 'feedback', text: 'Add Coup', name: 'Ann', ip: 'spoofed-1' })).thanks, true);
  const saved = JSON.parse((await require('../lib/store').getStore().feedback())[0]);
  assert.deepEqual([saved.name, saved.text], ['Ann', 'Add Coup']);
  for (let i = 0; i < 4; i++) await post({ op: 'feedback', text: 'more' });
  assert.equal((await post({ op: 'feedback', text: 'too many', ip: 'spoofed-2' })).status, 429);
  // characters: kept per player, junk falls back to a default, only your own can change
  const made = await post({ op: 'create', name: 'Looks', look: { c: 7, k: 2 } });
  assert.deepEqual(made.room.players[0].look, { c: 7, k: 2 });
  const other = await post({ op: 'join', code: made.joined.code, name: 'Junk', look: { c: '<svg>', k: 999 } });
  assert.deepEqual(other.room.players[1].look, { c: 7, k: 1 });
  const changed = await post({ op: 'look', code: made.joined.code, playerId: other.joined.playerId, look: { c: 11, k: 7 } });
  assert.deepEqual(changed.room.players.map(p => p.look), [{ c: 7, k: 2 }, { c: 11, k: 7 }]);
  // Pattern Memory's second choice (scoring): host only, validated, stored on its own, defaults to Standard, and reaches the game
  const sc = await post({ op: 'create', name: 'Scorer' }); const sh = sc.joined.playerId, scc = sc.joined.code;
  await post({ op: 'select', code: scc, playerId: sh, gameId: 'pattern-memory' });
  assert.equal((await post({ op: 'option', code: scc, playerId: sh, second: true, choice: 'nope' })).status, 400);
  assert.equal((await post({ op: 'option', code: scc, playerId: sh, second: true, choice: 'hard' })).status, 400, 'Pattern Memory has one way to score');
  const hardGame = await post({ op: 'start', code: scc, playerId: sh }); assert.ok(hardGame.game, 'solo Pattern Memory starts');
  await post({ op: 'leave', code: scc, playerId: sh });
  // the last person to leave closes the room
  const solo = await post({ op: 'create', name: 'Solo' });
  await post({ op: 'leave', code: solo.joined.code, playerId: solo.joined.playerId });
  const gone = await post({ op: 'state', code: solo.joined.code, playerId: solo.joined.playerId });
  assert.equal(gone.status, 404, 'an empty room is removed');
  const pair = await post({ op: 'create', name: 'Pair' }); const second = await post({ op: 'join', code: pair.joined.code, name: 'Two' });
  await post({ op: 'leave', code: pair.joined.code, playerId: pair.joined.playerId });
  assert.equal((await post({ op: 'state', code: pair.joined.code, playerId: second.joined.playerId })).room.players.length, 1, 'a room with someone left stays open');
  // a name can be changed any time too, even in a game, and an empty one is refused
  await post({ op: 'select', code: made.joined.code, playerId: made.joined.playerId, gameId: 'hit-stay' });
  const running = await post({ op: 'start', code: made.joined.code, playerId: made.joined.playerId });
  assert.ok(running.game, 'the game is running');
  const renamed = await post({ op: 'look', code: made.joined.code, playerId: other.joined.playerId, name: '  New   Name  ', look: { c: 3, k: 4 } });
  assert.deepEqual(renamed.room.players.map(p => p.name), ['Looks', 'New Name']); assert.deepEqual(renamed.room.players[1].look, { c: 3, k: 4 });
  assert.ok(renamed.game, 'still in the game');
  const justName = await post({ op: 'look', code: made.joined.code, playerId: other.joined.playerId, name: 'Only Name' });
  assert.deepEqual(justName.room.players[1].look, { c: 3, k: 4 }, 'a name change leaves the look alone');
  const blank = await post({ op: 'look', code: made.joined.code, playerId: other.joined.playerId, name: '   ' });
  assert.equal(blank.status, 400); assert.match(blank.error, /name/i);
  // the character list the server validates against matches the one the page draws
  const drawn = require('vm').runInNewContext(require('fs').readFileSync(path.join(__dirname, '..', 'public', 'avatars.js'), 'utf8') + ';LOOKS');
  assert.equal(drawn.CHARACTERS.length, 48); assert.equal(drawn.SETS.length * drawn.PER_SET, 48);
  assert.equal(new Set(drawn.CHARACTERS.map(c => c[0])).size, 48);
  assert.ok(drawn.CHARACTERS.every(([, art]) => !/undefined|NaN/.test(art)));
  // every game has a step-by-step guide, and every picture it points to exists
  const fsx = require('fs'), pub = path.join(__dirname, '..', 'public');
  const guides = require('vm').runInNewContext(fsx.readFileSync(path.join(pub, 'guides.js'), 'utf8') + ';GUIDES');
  for (const g of require('../games').list) {
    assert.ok(guides[g.id] && guides[g.id].length >= 4, g.id + ' needs a guide');
    for (const [title, text, pic] of guides[g.id]) {
      assert.ok(title && text, g.id);
      if (pic) assert.ok(fsx.existsSync(path.join(pub, 'guide', `${g.id}-${pic}.jpg`)), `${g.id} picture ${pic}`);
    }
  }
  // game options: only the host picks, the pick reaches the game, and its player limit holds
  const R = await post({ op: 'create', name: 'H' }), rc = R.joined.code, host = R.joined.playerId, extra = [];
  for (let i = 0; i < 6; i++) extra.push((await post({ op: 'join', code: rc, name: 'P' + i })).joined.playerId);
  await post({ op: 'select', code: rc, playerId: host, gameId: 'dixit' });
  assert.equal((await post({ op: 'option', code: rc, playerId: extra[0], choice: 'dreams' })).status, 403);
  assert.equal((await post({ op: 'option', code: rc, playerId: host, choice: 'nope' })).status, 400);
  assert.equal((await post({ op: 'option', code: rc, playerId: host, choice: 'science' })).room.options.dixit, 'science');
  assert.match((await post({ op: 'start', code: rc, playerId: host })).error, /up to 6 players/);
  await post({ op: 'leave', code: rc, playerId: extra[5] });
  const started = await post({ op: 'start', code: rc, playerId: host });
  assert.ok(started.game.view.hand.every(c => c > 150 && c < 194), 'dealt from the chosen pack');
  // Dixit packs can be mixed: any picks, each checked, no repeats, at least one; the deck is all of them together
  {
    const Dx = G('dixit'), cb = Dx._combine;
    assert.equal(cb(undefined).id, 'both', 'nothing picked is still the default'); assert.equal(cb('dreams').id, 'dreams'); assert.equal(cb(['dreams', 'dreams']).id, 'dreams', 'a repeat is one pick');
    const mix = cb(['dreams', 'engravings']); assert.deepEqual(mix.id, ['dreams', 'engravings']); assert.equal(mix.name, 'Dreams + Engravings'); assert.equal(mix.cards, 66 + 44); assert.equal(mix.maxPlayers, undefined);
    assert.equal(cb(['both', 'engravings']).cards, 150 + 44, 'a pack inside another is counted once'); assert.equal(cb(['dreams', 'both']).cards, 150, 'overlapping picks are not counted twice');
    assert.equal(cb(['science', 'labels', 'places', 'mosaics']).name, '4 packs'); assert.equal(cb(['nope', 'science']).id, 'science', 'unknown ids are ignored');
    assert.equal(cb('science').maxPlayers, 6, 'a single small pack still seats six');
    const g = Dx.create(players(4), { option: ['dreams', 'engravings'] }), cards = [...g.deck, ...Object.values(g.hands).flat()];
    assert.equal(new Set(cards).size, 110); assert.ok(cards.every(c => (c >= 85 && c <= 150) || (c >= 194 && c <= 237)), 'dealt only from the picked packs');
    for (const c of Dx.options.choices) { assert.ok(c.desc && c.samples.length >= 5 && c.samples.every(id => Dx._packs.all.includes(id)), c.id + ' can be previewed'); for (const id of c.samples) assert.ok(fs.existsSync(path.join(__dirname, '..', 'public', 'dixit', 'thumb', id + '.jpg')), 'thumbnail ' + id); }
    // in a room
    const M = await post({ op: 'create', name: 'H' }), mc = M.joined.code, mh = M.joined.playerId;
    for (let i = 0; i < 3; i++) await post({ op: 'join', code: mc, name: 'P' + i });
    await post({ op: 'select', code: mc, playerId: mh, gameId: 'dixit' });
    const fresh = await post({ op: 'state', code: mc, playerId: mh });
    assert.equal(fresh.room.choice.name, 'Both'); assert.equal(fresh.room.options.dixit, undefined, 'nothing is stored until the host picks');
    for (const bad of [[], ['dreams', 'nope'], Array(20).fill('dreams'), 'nope']) assert.equal((await post({ op: 'option', code: mc, playerId: mh, choice: bad })).status, 400);
    const picked = await post({ op: 'option', code: mc, playerId: mh, choice: ['dreams', 'engravings', 'dreams'] });
    assert.deepEqual(picked.room.options.dixit, ['dreams', 'engravings']); assert.equal(picked.room.choice.name, 'Dreams + Engravings'); assert.equal(picked.room.choice.note, '110 cards');
    const back = await post({ op: 'option', code: mc, playerId: mh, choice: ['science'] }); assert.equal(back.room.options.dixit, 'science', 'one pick is stored plainly');
    await post({ op: 'option', code: mc, playerId: mh, choice: ['dreams', 'engravings'] });
    const run = await post({ op: 'start', code: mc, playerId: mh });
    assert.ok(run.game.view.hand.every(c => (c >= 85 && c <= 150) || (c >= 194 && c <= 237)), 'the started game uses the mix');
    // other games' single options are as they were
    const T = await post({ op: 'create', name: 'T' }); await post({ op: 'select', code: T.joined.code, playerId: T.joined.playerId, gameId: 'tower-of-equations' });
    assert.equal((await post({ op: 'option', code: T.joined.code, playerId: T.joined.playerId, choice: ['aid'] })).status, 400, 'a single-choice option takes one id');
    assert.equal((await post({ op: 'option', code: T.joined.code, playerId: T.joined.playerId, choice: 'aid' })).room.options['tower-of-equations'], 'aid');
  }
  // admin: sees rooms and games played, and can delete a room
  process.env.ADMIN_KEY = 'test-key-1';
  const adm = x => post({ op: 'admin', key: 'test-key-1', ...x });
  const A1 = await post({ op: 'create', name: 'Ada' }), ac = A1.joined.code, a1 = A1.joined.playerId;
  const a2 = (await post({ op: 'join', code: ac, name: 'Bo' })).joined.playerId;
  const count = async () => (await adm()).games.find(g => g.name === "Sniper Hold'em");
  const was = await count();
  await post({ op: 'select', code: ac, playerId: a1, gameId: 'sniper-holdem' });
  let cur = await post({ op: 'start', code: ac, playerId: a1 });
  const idOf = [a1, a2];
  for (let i = 0; i < 500 && !cur.game.view.final; i++) { // every hand folded straight away, until the last one
    if (cur.game.view.phase === 'result') cur = await post({ op: 'action', code: ac, playerId: a1, data: { type: 'next' } });
    else cur = await post({ op: 'action', code: ac, playerId: idOf.find(id => id === cur.game.view.turn), data: { type: 'fold' } });
  }
  assert.ok(cur.game.view.final);
  await post({ op: 'action', code: ac, playerId: a1, data: { type: 'next' } }); // looking at the end again doesn't count twice
  const now_ = await count();
  assert.deepEqual([now_.started - was.started, now_.finished - was.finished], [1, 1], 'many hands, one game');
  const row = (await adm()).rooms.find(x => x.code === ac);
  assert.deepEqual([row.players, row.online, row.game, row.over], [['Ada', 'Bo'], 2, "Sniper Hold'em", true]);
  assert.ok(!JSON.stringify((await adm()).rooms).includes(a1), 'no player ids');
  assert.equal((await post({ op: 'admin', key: 'wrong', remove: ac })).status, 403);
  assert.ok((await adm()).rooms.some(x => x.code === ac), 'a wrong password deletes nothing');
  assert.ok(!(await adm({ remove: ac })).rooms.some(x => x.code === ac));
  assert.equal((await post({ op: 'state', code: ac, playerId: a1 })).status, 404);
  // the cards page: every game is covered, and only the admin gets it
  assert.equal((await post({ op: 'admin', key: 'wrong', gallery: true })).status, 403);
  const shown = (await adm({ gallery: true })).gallery;
  assert.equal(shown.length, require('../games').list.length);
  const items = (id, i = 0) => shown.find(g => g.id === id).groups[i].items;
  assert.equal(shown.find(g => g.id === 'dixit').groups.reduce((n, g) => n + g.items.length, 0), require('../games/dixit')._packs.all.length);
  assert.deepEqual([0, 1, 2].map(i => items('splendor', i).length), [40, 30, 20]);
  assert.equal(items('scout').length, 45);
  // every role the two hidden-role games can deal has a drawn card, and so does everything the gallery lists
  const art = require('vm').runInNewContext(require('fs').readFileSync(require('path').join(__dirname, '../public/role-art.js'), 'utf8') + ';ROLE_ART', { encodeURIComponent });
  const listed = ['secret-hitler', 'avalon'].flatMap(id => shown.find(g => g.id === id).groups.filter(g => g.type === 'art').flatMap(g => g.items.map(x => x.art)));
  assert.deepEqual([...listed].sort(), [...art.keys].sort());
  for (const key of listed) assert.ok(art.src(key).startsWith('data:image/svg+xml,'));
  for (const [id, prefix] of [['secret-hitler', 'sh-'], ['avalon', 'av-']]) for (let n = 5; n <= 10; n++)
    for (const role of Object.values(require('../games').GAMES[id].create(Array.from({ length: n }, (_, i) => ({ id: 'p' + i, name: 'P' + i }))).role)) assert.ok(art.keys.includes(prefix + role), role);
  // the player map: people who sat at the same game are linked, and only the admin gets it
  assert.equal((await post({ op: 'admin', key: 'wrong', map: true })).status, 403);
  const map = (await adm({ map: true })).map;
  const statsRep = await adm({});
  assert.ok(statsRep.playerStats, 'the admin sees games per name');
  const ps = Object.values(statsRep.playerStats); assert.ok(ps.length >= 2);
  for (const p of ps) { assert.ok(p.games >= 1); assert.equal(p.byGame.reduce((n, g) => n + g.n, 0), p.games); assert.ok(p.byGame.every(g => g.name)); }
  const total = Math.max(...ps.map(p => p.games)); assert.ok(total >= 1);
  assert.ok(Array.isArray(statsRep.activity), 'the admin gets players over time');
  for (const p of ps) { assert.equal(p.radar.length, 6); assert.ok(p.radar.every(r => (r.value == null || (r.value >= 0 && r.value <= 100)) && r.played >= 0 && r.played <= 100)); assert.ok(Array.isArray(p.mates)); }
  // win rates come from saved results: only games with two or more people count, per game and overall
  {
    const social = require('../lib/social'), st = require('../lib/store').getStore();
    const t = Date.now();
    for (let i = 0; i < 4; i++) await social.logPlay(st, 'dixit', [{ name: 'Zed', look: { c: 1, k: 1 } }, { name: 'Yan', look: { c: 2, k: 2 } }], t);
    for (const w of [['Zed'], ['Zed'], ['Yan'], []]) await social.logResult(st, 'dixit', ['Zed', 'Yan'], w, t);
    await social.logResult(st, 'flag-memory', ['Zed'], ['Zed'], t); // alone: not a win
    const all = await social.playerStats(st), z = all.zed, y = all.yan;
    assert.equal(z.finished, 4); assert.equal(z.wins, 2); assert.equal(z.rate, 50); assert.equal(y.wins, 1); assert.equal(y.rate, 25);
    assert.equal(z.byGame.find(g => g.name === 'Dixit').wins, 2); assert.equal(z.best.rate, 50);
    assert.equal(z.mates[0].name, 'Yan'); assert.equal(z.radar.find(r => r.label === 'Words').played, 100); assert.equal(z.radar.find(r => r.label === 'Words').value, 60, 'won 2 of 4, chance gave 1.5: a little above average'); assert.equal(y.radar.find(r => r.label === 'Words').value, 40, 'won 1 of 4, a little below'); assert.equal(z.radar.find(r => r.label === 'Memory').value, null, 'no Memory game finished yet');
    const hz = z.history; assert.equal(hz.length, 4); assert.ok(hz.every(m => m.game === 'Dixit' && m.with[0] === 'Yan'));
    assert.deepEqual(hz.map(m => m.outcome).sort(), ['draw', 'lost', 'won', 'won'], 'each game is matched to its result');
    assert.equal(all.yan.history.filter(m => m.outcome === 'won').length, 1);
    // skills follow performance: placement at a table when the game has scores, a score against everyone's scores when played on your own
    for (let i = 0; i < 4; i++) await social.logResult(st, 'splendor', ['Ann', 'Bo', 'Cy'], ['Ann'], t, { scores: { Ann: 15, Bo: 12, Cy: 5 } });
    for (let i = 0; i < 9; i++) await social.logResult(st, 'flag-memory', ['Pip'], [], t, { scores: { Pip: 5 }, kind: 'flag-memory:5' });
    await social.logResult(st, 'flag-memory', ['Quin'], [], t, { scores: { Quin: 20 }, kind: 'flag-memory:5' });
    const perf = await social.playerStats(st), sk = (n, k) => perf[n].radar.find(r => r.label === k).value;
    assert.deepEqual([sk('ann', 'Strategy'), sk('bo', 'Strategy'), sk('cy', 'Strategy')], [83, 50, 17], 'first, middle and last at a scored table');
    assert.equal(sk('quin', 'Memory'), 65, 'a score above nearly everyone’s'); assert.equal(sk('pip', 'Memory'), 46, 'a common score is a little under the median');
    assert.equal(perf.pip.wins, 0); assert.equal(perf.pip.finished, 0, 'playing alone is still not a win');
    // the admin can clear suggestions and remove a person
    await st.addFeedback(JSON.stringify({ at: 'a1', name: 'N', text: 'one' })); await st.addFeedback(JSON.stringify({ at: 'a2', name: 'N', text: 'two' }));
    const rep1 = await adm({ deleteSuggestion: { at: 'a1', text: 'one' } }); assert.ok(!rep1.suggestions.some(x => x.text === 'one') && rep1.suggestions.some(x => x.text === 'two'));
    assert.equal((await adm({ clearSuggestions: true })).suggestions.length, 0);
    await st.saveDevice('devzed', JSON.stringify({ first: 1, last: 2, views: 1, hosted: 0, joined: 0, names: ['Zed'], type: 'Mac' }));
    const after = await adm({ removePlayer: 'ZED' });
    assert.ok(!after.devices.some(d => d.names[0] === 'Zed') && !after.playerStats.zed, 'Zed is gone from logins and stats'); assert.ok(after.playerStats.yan, 'others stay');
    const act = await social.activity(st, 0); assert.ok(act.length >= 1 && act.at(-1).players >= 2 && act.at(-1).games >= 1);
  }
  const ada = map.players.find(p => p.name === 'Ada');
  assert.deepEqual([ada.games, ada.favourite], [1, "Sniper Hold'em"]);
  assert.deepEqual(map.links.filter(l => l.a === 'ada' || l.b === 'ada'), [{ a: 'ada', b: 'bo', n: 1 }]);
  assert.ok(!JSON.stringify(map).includes(a1), 'no player ids');
  delete process.env.ADMIN_KEY;
  // presence: frequent polls don't each write, and a quiet player still counts as here
  const st2 = require('../lib/store').getStore(), realTouch = st2.touch;
  let touches = 0; st2.touch = (...a) => { touches++; return realTouch.apply(st2, a); };
  const pr = await post({ op: 'create', name: 'Here' });
  touches = 0;
  const realNow = Date.now, t0 = realNow();
  const pollAt = async ms => { Date.now = () => t0 + ms; const r = await post({ op: 'state', code: pr.joined.code, playerId: pr.joined.playerId }); Date.now = realNow; return r; };
  for (let ms = 2000; ms <= 10000; ms += 2000) await pollAt(ms);
  assert.equal(touches, 0);
  assert.equal((await pollAt(13000)).room.players[0].connected, true);
  assert.equal(touches, 1);
  st2.touch = realTouch;
  // visits per device, and the password-protected report
  const dev = 'device-abc12345';
  await post({ op: 'visit', device: dev, name: 'Vee' }); await post({ op: 'visit', device: dev });
  await post({ op: 'visit', device: '<img src=x>' });
  const hosted = await post({ op: 'create', name: 'Vee', device: dev });
  await post({ op: 'join', code: hosted.joined.code, name: 'Vee', device: dev, playerId: hosted.joined.playerId }); // a refresh
  delete process.env.ADMIN_KEY;
  assert.equal((await post({ op: 'admin', key: '' })).status, 404);
  process.env.ADMIN_KEY = 'test-password';
  assert.equal((await post({ op: 'admin', key: 'nope' })).status, 403);
  const rep = await post({ op: 'admin', key: 'test-password' });
  const mine = rep.devices.find(d => d.id === dev);
  assert.deepEqual([mine.views, mine.hosted, mine.joined, mine.names], [2, 1, 0, ['Vee']]);
  assert.ok(rep.devices.every(d => /^[a-z0-9-]+$/i.test(d.id) && !JSON.stringify(d).includes('127.0.0.1')));
  for (let i = 0; i < 10; i++) await post({ op: 'admin', key: 'nope' });
  assert.equal((await post({ op: 'admin', key: 'nope' })).status, 429);
  delete process.env.ADMIN_KEY;
  // restart: host only, same game, fresh state
  assert.equal((await post({ op: 'restart', code, playerId: b })).status, 403);
  const again = await post({ op: 'restart', code, playerId: a });
  assert.equal(again.game.id, 'lowest-unique'); assert.equal(again.game.view.phase, 'reveal'); assert.equal(again.game.view.round, 1); assert.equal(again.game.n, 2);
  // 2-player game refused with 3
  await post({ op: 'end', code, playerId: a }); await post({ op: 'select', code, playerId: a, gameId: 'equation-light' });
  assert.match((await post({ op: 'start', code, playerId: a })).error, /at most 2/);
  // Clue Me Not scores clues with the built-in word vectors
  await post({ op: 'select', code, playerId: a, gameId: 'word-clue' }); s = await post({ op: 'start', code, playerId: a });
  assert.equal(s.game.view.mode, 'ai'); assert.equal(s.room.ai, true);
  // static + QR
  const st = async p => (await fetch(base + p)).status;
  assert.equal(await st('/'), 200); assert.equal(await st('/room/ABCD'), 200); assert.equal(await st('/games/wall-go.js'), 200);
  const qr = await fetch(base + '/api/qr?code=' + code); assert.equal(qr.headers.get('content-type'), 'image/svg+xml'); assert.match(await qr.text(), /<svg/);
  assert.equal((await post({ op: 'join', code: 'ZZZZ', name: 'x' })).status, 404);
  // leaving: a spectator doesn't disturb the game, a player ends it, and the host role moves on
  const D = (await post({ op: 'join', code, name: 'Dee' })).joined.playerId;
  assert.equal((await post({ op: 'leave', code, playerId: D })).left, true);
  assert.ok((await get({ op: 'state', code, playerId: a })).game);
  assert.equal((await post({ op: 'leave', code, playerId: a })).left, true);
  s = await get({ op: 'state', code, playerId: b });
  assert.equal(s.game, null); assert.equal(s.room.hostId, b); assert.equal(s.room.players.length, 2);
  assert.equal((await get({ op: 'state', code, playerId: a })).status, 403);
  // room scoreboard: wins and games played are kept per room, across games
  {
    const hub = require('../lib/hub'), { getStore } = require('../lib/store'), store = getStore();
    const R = await post({ op: 'create', name: 'Ro', device: 'device-ro123456' }), rc = R.joined.code, ra = R.joined.playerId;
    const rb = (await post({ op: 'join', code: rc, name: 'Sy', device: 'device-sy123456' })).joined.playerId;
    for (let n = 0; n < 2; n++) {
      await post({ op: 'select', code: rc, playerId: ra, gameId: 'pattern-memory' });
      await post({ op: n ? 'restart' : 'start', code: rc, playerId: ra, gameId: 'pattern-memory' });
      await store.lock(rc, async () => { const room = hub.deserialize(await store.get(rc)); room.game.inst.phase = 'over'; room.game.inst.winners = [n ? rb : ra]; room.game.inst.score = n ? { [ra]: 12, [rb]: 21 } : { [ra]: 25, [rb]: 9 }; await store.set(rc, hub.serialize(room)); });
      await post({ op: 'select', code: rc, playerId: ra, gameId: 'pattern-memory' }); // any move afterwards notices the game is over
    }
    const sc = await get({ op: 'state', code: rc, playerId: ra });
    const by = Object.fromEntries(sc.room.players.map(p => [p.name, [p.wins, p.played]]));
    assert.deepEqual(by, { Ro: [1, 2], Sy: [1, 2] });
    // high scores: shared across rooms, 5-round games only, with a NEW marker for the game that just ended
    const hs = await get({ op: 'highscores', game: 'pattern-memory' });
    assert.deepEqual(hs.boards.map(b => b.key), ['pattern-memory:5']);
    assert.deepEqual(hs.boards[0].top.map(e => e.score), [25, 21, 12, 9]);
    assert.ok(hs.boards[0].top.every(e => !('name' in e) && !('with' in e) && !('dev' in e) && e.mine === false), 'no names or devices go out');
    const own = await get({ op: 'highscores', game: 'pattern-memory', device: 'device-ro123456' }); // the device Ro played from
    assert.deepEqual(own.boards[0].top.map(e => e.mine), [true, false, true, false]); assert.equal(own.boards[0].best, 25);
    const hv = sc.game.view.high; assert.deepEqual(hv.top.map(e => e.fresh), [false, true, true, false], 'the last game’s two scores are the new ones'); assert.deepEqual(hv.top.map(e => e.mine), [true, false, true, false]);
    assert.ok(!JSON.stringify(sc).includes('"name":"Ro","dev"') && hv.top.every(e => !('name' in e)));
    assert.equal(hv.top.filter(e => e.mine).length, 2); assert.equal(hv.best, 25);
    // admin history: each player's points and which games were records
    process.env.ADMIN_KEY = 'test-password';
    const adm = await post({ op: 'admin', key: 'test-password' }); delete process.env.ADMIN_KEY;
    const ro = adm.playerStats.ro; assert.deepEqual(ro.history.map(h => [h.score, h.rec]).sort(), [[12, false], [25, true]]);
    assert.deepEqual(ro.bests, [{ label: 'Pattern Memory', score: 25 }]);
  }
  server.close();
}
// Offline prototype: the compact handshake text rebuilds a valid data-channel SDP, and the browser-side hash matches Node's.
test('Offline handshake: SDP packs to a short code and back', () => {
  const { pack, unpack } = require('../tools/offline/sdp');
  const sdp = ['v=0', 'o=- 1 2 IN IP4 127.0.0.1', 's=-', 't=0 0', 'a=group:BUNDLE 0', 'm=application 9 UDP/DTLS/SCTP webrtc-datachannel', 'c=IN IP4 0.0.0.0',
    'a=candidate:1 1 udp 2113937151 192.168.1.5 50312 typ host generation 0', 'a=candidate:2 1 udp 2113937151 fe80::1 50312 typ host generation 0', 'a=candidate:3 1 udp 1677729535 1.2.3.4 50312 typ srflx raddr 0.0.0.0 rport 0',
    'a=ice-ufrag:abcD', 'a=ice-pwd:0123456789abcdefghijkl', 'a=fingerprint:sha-256 ' + Array.from({ length: 32 }, (_, i) => (i * 7 % 256).toString(16).padStart(2, '0').toUpperCase()).join(':'), 'a=setup:actpass', 'a=mid:0', 'a=sctp-port:5000'].join('\r\n') + '\r\n';
  const code = pack('o', sdp);
  assert.ok(code.length < 140 && code.startsWith('OW1o~abcD~0123456789abcdefghijkl~'), code);
  assert.ok(code.endsWith('~192.168.1.5/50312'), 'only usable host candidates are kept: ' + code);
  const back = unpack('  ' + code.replace('~', '~\n') + ' ');
  assert.equal(back.kind, 'o');
  for (const line of ['a=ice-ufrag:abcD', 'a=ice-pwd:0123456789abcdefghijkl', 'a=setup:actpass', 'a=candidate:1 1 udp 2122260223 192.168.1.5 50312 typ host generation 0', 'a=fingerprint:sha-256 00:07:0E:15']) assert.ok(back.sdp.includes(line), line);
  assert.equal(unpack(pack('a', sdp)).sdp.includes('a=setup:active'), true);
  assert.throws(() => unpack('hello'), /not an Outwit/);
  const sh = require('../tools/offline/crypto-shim'), nc = require('crypto');
  assert.equal(sh.createHash('sha256').update('hs:abc' + 'x'.repeat(100)).digest('hex'), nc.createHash('sha256').update('hs:abc' + 'x'.repeat(100)).digest('hex'));
});

Promise.all([aiTest, judgeTest, ...later]).then(e2e).then(() => { passed++; console.log('✓ End-to-end room flow over HTTP'); console.log(`\n${passed} test groups passed${process.exitCode ? ', some FAILED' : ''}`); process.exit(process.exitCode || 0); })
  .catch(e => { console.error('✗ e2e', e); process.exit(1); });
