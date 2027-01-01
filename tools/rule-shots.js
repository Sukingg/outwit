// Takes the pictures used by the in-app guide and docs/how-to-play.md: sets each game up mid-play and photographs the screen.
// Run with: npm run shots   (needs Google Chrome; set CHROME=/path/to/chrome if it lives elsewhere)
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawn } = require('child_process');
const { GAMES } = require('../games');
const { server } = require('../server');

const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const OUT = path.join(__dirname, '..', 'public', 'guide');
const CAPTIONS = path.join(__dirname, '..', 'docs', 'guide-captions.json');
const NAMES = ['Ann', 'Ben', 'Cleo', 'Dev', 'Eli'];
const IDS = ['a', 'b', 'c', 'd', 'e'];
const LOOKS = [{ c: 2, k: 0 }, { c: 7, k: 5 }, { c: 19, k: 3 }, { c: 25, k: 1 }, { c: 32, k: 6 }];
const players = n => IDS.slice(0, n).map((id, i) => ({ id, name: NAMES[i] }));
const make = (id, n) => GAMES[id].create(players(n), { ai: true });

let seed = 7; // same pictures every run
Math.random = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

// Each scenario returns its pictures: [caption, view, who is looking, on-screen choices]
const shot = (caption, g, me, local) => ({ caption, me, local, view: JSON.parse(JSON.stringify(g.view(me))) });

const SCENES = {
  'lowest-unique'() {
    const g = make('lowest-unique', 3);
    const first = shot('Pick two cards to reveal.', g, 'a', { sel: [2, 5] });
    g.action('a', { type: 'reveal', cards: [2, 5] }); g.action('b', { type: 'reveal', cards: [1, 2] }); g.action('c', { type: 'reveal', cards: [2, 7] });
    return [first, shot('Everyone’s pairs are shown. Now secretly play one.', g, 'a')];
  },
  'memory-poker'() {
    const g = make('memory-poker', 2);
    const first = shot('Memorize the 16 cards.', g, 'a');
    g.action('a', { type: 'skipMemo' }); g.action('b', { type: 'skipMemo' });
    return [first, shot('Cards are face down. Pick two letters to join the shared cards.', g, 'a')];
  },
  'sniper-holdem'() {
    const g = make('sniper-holdem', 3);
    const first = shot('Bet on your two cards plus the shared ones.', g, g.turn);
    for (let i = 0; i < 40 && g.phase === 'bet'; i++) { const b = g.view(g.turn).bet; g.action(g.turn, { type: b.current > b.mine ? 'call' : 'check' }); }
    return [first, shot('Before the showdown, call out a hand to snipe.', g, g.turn)];
  },
  'hit-stay'() {
    const g = make('hit-stay', 3);
    const first = shot('Choose one of your three cards to show.', g, 'a');
    for (const id of IDS.slice(0, 3)) g.action(id, { type: 'show', index: 0 });
    for (let i = 0; i < 20 && g.phase === 'bet'; i++) { const b = g.bet; g.action(g.turn, { type: b.current > b.contrib[g.turn] ? 'call' : 'check' }); }
    return [first, shot('Hit for another card, or stay.', g, g.turn)];
  },
  'wall-go'() {
    const g = make('wall-go', 2);
    for (const [r, c] of [[1, 1], [5, 5], [1, 5], [5, 1]]) g.action(g.turn, { type: 'place', r, c });
    const first = shot('Place your pieces to start.', g, g.turn);
    for (let i = 0; i < 12 && g.phase !== 'over'; i++) {
      const id = g.turn, moves = [];
      for (const p of g.pieces.filter(p => p.owner === id)) for (const [r, c] of g.reachable(p)) for (const wall of g.freeSides(r, c)) moves.push({ type: 'move', from: [p.r, p.c], to: [r, c], wall });
      g.action(id, moves[Math.floor(Math.random() * moves.length)]);
    }
    return [first, shot('Move, then build a wall. Fence off territory.', g, g.turn)];
  },
  async 'word-clue'() {
    const def = GAMES['word-clue'], judge = require('../lib/judge');
    const ctx = { judgeClue: judge.judgeClue, aiClue: judge.aiClue };
    const g = make('word-clue', 3);
    const first = shot('Pick the secret word you will give clues for.', g, 'a');
    for (const id of IDS.slice(0, 3)) g.action(id, { type: 'pick', word: g.available(id)[0] });
    const giver = g.giver;
    for (const clue of ['thing', 'house', 'water', 'animal', 'music']) {
      if (g.phase !== 'clue') break;
      try { g.action(giver, await def.prepareAction(g, giver, { type: 'clue', clue }, ctx)); } catch { /* refused clue */ }
    }
    return [first, shot('Everyone sees each clue and how close it is.', g, IDS.slice(0, 3).find(x => x !== giver))];
  },
  'equation-light'() {
    const g = make('equation-light', 2);
    const first = shot('Write your secret equation.', g, 'a');
    g.action('a', { type: 'secret', eq: '12+35=47' }); g.action('b', { type: 'secret', eq: '9*7-3=60' });
    for (const [x, y] of [['12+34=46', '11+11=22'], ['8*7-6=50', '15+32=47']]) { g.action('a', { type: 'guess', eq: x }); g.action('b', { type: 'guess', eq: y }); }
    return [first, shot('Green, yellow and red show how close each guess is.', g, 'a')];
  },
  'color-link'() {
    const g = make('color-link', 2);
    g.shape = GAMES['color-link']._boards.Square;
    for (const [a, b] of [[[0, 0], [0, 6]], [[6, 0], [6, 6]], [[2, 1], [4, 5]]]) g.action(g.turn, { type: 'place', a, b });
    const first = shot('Add a pair of dots, or challenge that the links can’t all be drawn.', g, g.turn);
    g.action(g.turn, { type: 'challenge' });
    return [first, shot('When challenged, draw every link to prove it can be done.', g, g.challenge.target)];
  },
  'secret-hitler'() {
    const g = make('secret-hitler', 5);
    const pres = g.president;
    const first = shot('The President nominates a Chancellor. Tap to peek at your role.', g, pres, { show: true });
    g.action(pres, { type: 'nominate', target: g.eligible()[0] });
    const voter = g.order.find(id => id !== pres);
    return [first, shot('Everyone votes on the pair.', g, voter)];
  },
  avalon() {
    const g = make('avalon', 5);
    const leader = g.leader;
    const first = shot('The leader picks a team for the quest.', g, leader, { show: true });
    g.action(leader, { type: 'propose', team: g.order.slice(0, g.size()) });
    return [first, shot('Everyone approves or rejects the team.', g, leader)];
  },
  'code-names'() {
    const g = make('code-names', 4);
    g.action('a', { type: 'begin' });
    const team = g.turn, spy = g.spy[team], op = g.operatives(team)[0];
    g.action(spy, { type: 'clue', word: 'journey', count: 2 });
    for (const i of g.key.map((k, i) => (k === team ? i : -1)).filter(i => i >= 0).slice(0, 2)) g.action(op, { type: 'guess', index: i });
    return [shot('Operatives tap words that fit the clue.', g, op), shot('Only spymasters see which words are whose.', g, spy)];
  },
  'sushi-go'() {
    const g = make('sushi-go', 3);
    const first = shot('Pick one card to keep. The rest get passed on.', g, 'a');
    for (let turn = 0; turn < 4; turn++) for (const id of IDS.slice(0, 3)) g.action(id, { type: 'pick', cards: [0] });
    return [first, shot('Your plate builds up as hands go round.', g, 'a')];
  },
  splendor() {
    const g = make('splendor', 2);
    for (let i = 0; i < 16 && g.phase === 'turn'; i++) {
      const id = g.turn;
      const buy = g.market.flat().find(c => c && g.price(id, c));
      const colours = ['w', 'u', 'g', 'r', 'k'].filter(c => g.bank[c] > 0).sort(() => Math.random() - .5);
      g.action(id, buy ? { type: 'buy', card: buy.id } : { type: 'take', gems: colours.slice(0, 3) });
      while (g.phase === 'discard') g.action(id, { type: 'discard', gem: Object.keys(g.p[id].tokens).find(k => g.p[id].tokens[k]) });
    }
    return [shot('Take gems, or tap a card to buy or reserve it.', g, g.turn),
      shot('Tap a card to buy or reserve it.', g, g.turn, { key: g.turn + ':turn', card: g.market[0][0].id, take: [] })];
  },
  scout() {
    const g = make('scout', 3);
    const first = shot('Check your hand. You may flip all of it once.', g, 'a');
    for (const id of IDS.slice(0, 3)) g.action(id, { type: 'ready' });
    g.action(g.turn, { type: 'show', from: 0, count: 1 });
    return [first, shot('Show something stronger, or scout a card from the table.', g, g.turn)];
  },
  poker() {
    const g = make('poker', 4), go = (id, d) => g.action(id, d);
    go(g.turn, { type: 'raise', to: 60 }); go(g.turn, { type: 'call' }); go(g.turn, { type: 'fold' }); go(g.turn, { type: 'call' });
    const first = shot('Your two cards, the chips in the pot, and the betting so far.', g, g.turn);
    const me = g.turn;
    return [first, shot('Build a raise by tapping chips, or use Min, ½ pot, Pot and All in.', g, me, { to: 160 })];
  },
  bridge() {
    const g = make('bridge', 4), go = (id, d) => g.action(id, d), turn = () => g.view('a').turn;
    go(turn(), { type: 'pass' }); go(turn(), { type: 'bid', level: 1, strain: 'H' }); go(turn(), { type: 'pass' });
    const first = shot('Bid for the contract. The highest bid wins and becomes the declarer.', g, turn());
    go(turn(), { type: 'bid', level: 2, strain: 'H' }); for (let i = 0; i < 3; i++) go(turn(), { type: 'pass' });
    const declarer = turn();
    const held = new Set(g.hands[g.contract.declarer].map(c => c.r + c.s));
    const pick = ['A♠', 'K♠', 'A♦', 'A♣'].map(x => ({ r: x.slice(0, -1), s: x.slice(-1) })).find(c => !held.has(c.r + c.s));
    go(declarer, { type: 'call', card: pick });
    for (let i = 0; i < 6; i++) { const id = turn(); go(id, { type: 'play', card: g.view(id).legal[0] }); }
    const partner = g.order[g.partnerSeat];
    return [first, shot('The declarer called a card. Whoever holds it is the secret partner, and stays hidden until it is played.', g, partner)];
  },
  'tower-of-equations'() {
    const g = make('tower-of-equations', 3);
    const first = shot('Each round: a target number and a tower height. Work it out on your own copy.', g, 'a');
    g.action('b', { type: 'bid', n: g.min });
    if (g.phase === 'undercut') g.tick(Date.now() + 40000); // nobody undercuts
    g.action('b', g.solution[0]);
    return [first, shot('The lowest caller builds it in front of everyone.', g, 'a')];
  },
  'flag-memory'() {
    const g = make('flag-memory', 3), D = GAMES['flag-memory']._data;
    const watch = shot('Ten flags flash by, one second each, then the same ten again.', g, 'a');
    watch.view.deadlineIn = D.LEAD_MS + 20 * D.FLAG_MS - (D.LEAD_MS + 3400); // a moment into the fourth flag
    g.tick(Date.now() + 1e6); // the grid
    const wrong = g.grid.filter(c => !g.kept.includes(c));
    const pick = shot('Tap the five that were in it, then Submit.', g, 'a', { round: 1, picks: [g.kept[0], wrong[0], g.kept[2]] });
    pick.view.deadlineIn = 21000;
    g.action('a', { type: 'submit', flags: [...g.kept.slice(0, 4), wrong[1]] });
    g.action('b', { type: 'submit', flags: [...g.kept.slice(1), wrong[2]].slice(0, 5) });
    g.action('c', { type: 'submit', flags: [g.kept[0], wrong[3], wrong[4], wrong[5], wrong[6]] });
    return [watch, pick, shot('See what was in the grid, and what everyone picked.', g, 'a')];
  },
  'pattern-memory'() {
    const g = make('pattern-memory', 3), D = GAMES['pattern-memory']._data;
    const watch = shot('Ten patterns flash by, one second each, then the same ten again.', g, 'a');
    watch.view.deadlineIn = D.LEAD_MS + 20 * D.FLAG_MS - (D.LEAD_MS + 3400); // a moment into the fourth flag
    g.tick(Date.now() + 1e6); // the grid
    const wrong = g.grid.filter(c => !g.kept.includes(c));
    const pick = shot('Tap the five that were in it, then Submit.', g, 'a', { round: 1, picks: [g.kept[0], wrong[0], g.kept[2]] });
    pick.view.deadlineIn = 21000;
    g.action('a', { type: 'submit', flags: [...g.kept.slice(0, 4), wrong[1]] });
    g.action('b', { type: 'submit', flags: [...g.kept.slice(1), wrong[2]].slice(0, 5) });
    g.action('c', { type: 'submit', flags: [g.kept[0], wrong[3], wrong[4], wrong[5], wrong[6]] });
    return [watch, pick, shot('See what was in the grid, and what everyone picked.', g, 'a')];
  },
  bananagrams() {
    const g = make('bananagrams', 3);
    g.hand.a = 'ABDENNORSTA'.split('').concat('A').sort(); // a hand to build BANANAS and TEN from
    const first = shot('Tap a tile, then a square, to build your own crossword.', g, 'a');
    const grid = {}; // BANANAS across, TEN down through its first N; R, D and O still to place
    [...'BANANAS'].forEach((l, i) => { grid['5,' + (3 + i)] = l; });
    grid['3,5'] = 'T'; grid['4,5'] = 'E';
    return [first, shot('Every word must be real. Place all your tiles, then Peel.', g, 'a', { grid, sel: { rack: 'R' }, sx: 30, sy: 40 })];
  },
  dixit() {
    const g = make('dixit', 4);
    const first = shot('The storyteller picks a card and gives a clue.', g, 'a');
    g.action('a', { type: 'clue', card: g.hands.a[0], text: 'a long way home' });
    for (const id of ['b', 'c', 'd']) g.action(id, { type: 'submit', cards: [g.hands[id][0]] });
    const answer = g.played.a[0];
    g.action('b', { type: 'vote', card: answer }); g.action('c', { type: 'vote', card: g.played.d[0] }); g.action('d', { type: 'vote', card: g.played.b[0] });
    return [first, shot('After the vote you see whose card was whose.', g, 'a')];
  },
};

async function main() {
  fs.mkdirSync(OUT, { recursive: true });
  await new Promise(r => server.listen(0, r));
  const base = 'http://localhost:' + server.address().port;
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'rule-shots-'));
  const chrome = spawn(CHROME, ['--headless=new', '--remote-debugging-port=9444', '--user-data-dir=' + profile, 'about:blank'], { stdio: 'ignore' });
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  let tab;
  for (let i = 0; i < 50 && !tab; i++) { await sleep(200); try { tab = (await (await fetch('http://127.0.0.1:9444/json')).json()).find(x => x.type === 'page'); } catch {} }
  const ws = new WebSocket(tab.webSocketDebuggerUrl);
  await new Promise(r => (ws.onopen = r));
  let n = 0; const waiting = new Map();
  ws.onmessage = e => { const m = JSON.parse(e.data); if (waiting.has(m.id)) { waiting.get(m.id)(m); waiting.delete(m.id); } };
  const cdp = (method, params = {}) => new Promise(r => { waiting.set(++n, r); ws.send(JSON.stringify({ id: n, method, params })); });
  const run = async expression => {
    const m = (await cdp('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })).result;
    if (m.exceptionDetails) throw new Error(m.exceptionDetails.exception.description);
    return m.result.value;
  };
  await cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: 900, deviceScaleFactor: 1.6, mobile: true });
  await cdp('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'light' }] });
  await cdp('Page.navigate', { url: base + '/?festive=0' }); // no holiday banner or confetti in the pictures
  await sleep(2500);
  await run(`const st = document.createElement('style'); st.textContent = '.topbar, .fine { display: none } body::before { display: none } html { background: #f3eefc } main { padding: 12px }'; document.head.append(st); 0`);

  const only = process.env.ONLY; // ONLY=bridge npm run shots: redo one game and keep the others' pictures and captions
  const captions = only && fs.existsSync(CAPTIONS) ? JSON.parse(fs.readFileSync(CAPTIONS, 'utf8')) : {};
  for (const [id, scene] of Object.entries(SCENES)) {
    if (only && id !== only) continue;
    const shots = await scene();
    captions[id] = [];
    for (const [i, s] of shots.entries()) {
      const data = JSON.stringify({ id, view: s.view, me: s.me, local: s.local || {}, players: players(5).map((p, k) => ({ ...p, look: LOOKS[k] })) });
      const box = await run(`(async () => {
        const d = ${data}, v = d.view;
        if (v.deadlineIn != null) v.deadline = Date.now() + v.deadlineIn;
        const of = x => d.players.find(p => p.id === x) || { name: '?' };
        const ctx = { me: d.me, room: { players: d.players }, nameOf: x => of(x).name, lookOf: x => of(x).look, send() {}, isHost: false, local: d.local, rerender() {} };
        const el = h('div', { class: 'game' }, GameUI[d.id](v, ctx));
        const app = document.getElementById('app'); app.innerHTML = ''; app.append(el);
        await Promise.all([...app.querySelectorAll('img')].map(img => { img.loading = 'eager'; return img.decode().catch(() => {}); }));
        await new Promise(r => setTimeout(r, 400));
        const b = el.getBoundingClientRect();
        return { height: Math.ceil(b.bottom) + 12, junk: /\\[object |undefined|NaN/.test(el.innerText) };
      })()`);
      if (box.junk) throw new Error(`${id} shows junk text`);
      const png = await cdp('Page.captureScreenshot', { format: 'jpeg', quality: 82, captureBeyondViewport: true, clip: { x: 0, y: 0, width: 390, height: Math.min(box.height, 1000), scale: 1 } });
      fs.writeFileSync(path.join(OUT, `${id}-${i + 1}.jpg`), Buffer.from(png.result.data, 'base64'));
      captions[id].push(s.caption);
    }
    console.log('✓', id, shots.length);
  }
  fs.writeFileSync(CAPTIONS, JSON.stringify(captions, null, 2) + '\n');
  chrome.kill(); server.close(); process.exit(0);
}
main().catch(e => { console.error(e); process.exit(1); });
