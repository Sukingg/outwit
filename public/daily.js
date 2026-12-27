// The daily Equation Traffic Light puzzle: a card on the home screen and a window to play in. One puzzle a day, six guesses, no room
// needed. The server checks guesses (lib/daily.js); the history, streak and stats are kept on this phone only.
const Daily = (() => {
  const TRIES = 6, LEN = 8, START = Date.UTC(2026, 11, 18); // puzzle #1 is 18 December 2026
  const KEYS = '0123456789+-*/^='.split('');
  const show = ch => (ch === '*' ? '×' : ch === '/' ? '÷' : ch === '-' ? '−' : ch);
  const two = n => String(n).padStart(2, '0');
  const today = () => { const d = new Date(); return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`; };
  const numberOf = day => Math.round((Date.parse(day + 'T00:00:00Z') - START) / 86400000) + 1;
  const load = () => { try { return JSON.parse(LS.get('daily') || '{}') || {}; } catch { return {}; } };
  const save = all => LS.set('daily', JSON.stringify(all));
  const untilMidnight = () => { const n = new Date(), m = new Date(n.getFullYear(), n.getMonth(), n.getDate() + 1); const s = Math.floor((m - n) / 1000); return `${two(Math.floor(s / 3600))}:${two(Math.floor(s % 3600 / 60))}:${two(s % 60)}`; };

  // played, solved, streaks and how many guesses each win took
  function stats(all) {
    const days = Object.keys(all).filter(d => all[d].done).sort(), won = days.filter(d => all[d].won);
    const dist = Array(TRIES).fill(0); won.forEach(d => { dist[all[d].g.length - 1]++; });
    const gap = (a, b) => Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 86400000);
    let best = 0, run = 0, prev = null;
    for (const d of days) { if (all[d].won) { run = prev && gap(prev, d) === 1 ? run + 1 : 1; best = Math.max(best, run); } else run = 0; prev = d; }
    let streak = 0, d = today(); if (!(all[d] && all[d].won)) d = new Date(Date.parse(d + 'T00:00:00Z') - 86400000).toISOString().slice(0, 10);
    while (all[d] && all[d].won) { streak++; d = new Date(Date.parse(d + 'T00:00:00Z') - 86400000).toISOString().slice(0, 10); }
    return { played: days.length, won: won.length, streak, best, dist };
  }
  const shareText = (day, rec) => `Outwit Daily Equation #${numberOf(day)}: ${rec.won ? `solved in ${rec.g.length} ${rec.g.length === 1 ? 'try' : 'tries'}` : 'could not solve it'}\nPlay: ${location.origin}`;

  const cell = (ch, cls = '') => h('div', { class: 'eq-cell ' + cls }, ch ? show(ch) : '');
  const row = (eq, fb) => h('div', { class: 'eq-row' }, Array.from({ length: LEN }, (_, i) => cell(eq && eq[i], fb ? fb[i] : '')));

  // The card on the home screen.
  function card() {
    const day = today(), all = load(), rec = all[day], n = numberOf(day), st = stats(all);
    const open = () => show_();
    if (rec && rec.done) return h('section', { class: 'card daily' },
      h('div', { class: 'daily-top' }, h('span', { class: 'daily-pill' }, 'DAILY #' + n), h('b', null, rec.won ? `✓ Solved in ${rec.g.length}/${TRIES}` : 'Not this time')),
      h('p', { class: 'muted small' }, (st.streak ? `🔥 ${st.streak} day streak · ` : '') + 'next puzzle in ' + untilMidnight().slice(0, 5).replace(':', 'h ') + 'm'),
      h('button', { class: 'dark', onclick: open }, 'View result & share'), h('button', { class: 'link', onclick: () => more() }, 'Play more puzzles'));
    return h('section', { class: 'card daily' },
      h('div', { class: 'daily-top' }, h('span', { class: 'daily-pill' }, 'DAILY #' + n), rec && rec.g.length ? h('b', null, `Guess ${rec.g.length + 1} of ${TRIES}`) : null),
      h('h3', null, 'Today’s equation'), h('p', { class: 'muted small' }, 'A new puzzle every day. No room needed.'),
      h('div', { class: 'eq-row daily-preview' }, Array.from({ length: LEN }, () => cell(''))),
      h('button', { class: 'big', onclick: open }, rec && rec.g.length ? 'Continue today’s puzzle' : 'Play today’s puzzle'), h('button', { class: 'link', onclick: () => more() }, 'Unlimited play & earlier days'));
  }

  // The window to play in.
  // opts: {} for today's puzzle, { practice: 'abc123' } for an endless random one, { day: '2026-12-18' } to replay an earlier day.
  // Only today's puzzle counts towards your history, streak and the admin list.
  function show_(opts = {}) {
    const live = !opts.practice && !opts.day, day = opts.day || today(), all = load();
    const rec = live ? (all[day] || (all[day] = { g: [], done: false, won: false })) : { g: [], done: false, won: false };
    let buf = '', busy = false, timer = null;
    const body = h('div', { class: 'daily-body' });
    const bg = modal(h('div', { class: 'guide-head' }, h('div', null, h('h3', null, opts.practice ? 'Unlimited play' : (live ? '' : 'Replay ') + 'Daily #' + numberOf(day)), h('small', { class: 'muted' }, 'Find the equation in ' + TRIES + ' guesses')),
      h('button', { class: 'link guide-x', 'aria-label': 'Close', onclick: () => close() }, '✕')), body);
    const close = () => { clearInterval(timer); removeEventListener('keydown', onKey, true); bg.remove(); render(); };
    const keyState = {}, rank = { g: 3, y: 2, r: 1 };

    const submit = async () => {
      if (busy || rec.done) return;
      if (buf.length !== LEN) return toast(`Use all ${LEN} characters`);
      busy = true; draw();
      try {
        const out = await api({ op: 'daily', day, practice: opts.practice, past: opts.day ? true : undefined, device: myDevice(), name: myName(), guesses: [...rec.g.map(r => r.eq), buf] });
        rec.g = out.results.map(r => ({ eq: r.eq, fb: r.fb })); rec.done = out.over; rec.won = out.won; rec.ans = out.answer; buf = '';
        if (live) { all[day] = rec; save(all); }
      } catch (e) { toast(e.message); }
      busy = false; draw();
    };
    const press = k => {
      if (rec.done || busy) return;
      if (k === 'back') buf = buf.slice(0, -1); else if (k === 'enter') return submit(); else if (buf.length < LEN) buf += k;
      draw();
    };
    const onKey = e => {
      if (e.target.tagName === 'INPUT' || e.metaKey || e.ctrlKey) return;
      const k = e.key === 'Backspace' ? 'back' : e.key === 'Enter' ? 'enter' : e.key === 'x' ? '*' : e.key;
      if (k === 'back' || k === 'enter' || KEYS.includes(k)) { e.preventDefault(); e.stopPropagation(); press(k); }
    };
    addEventListener('keydown', onKey, true);

    function draw() {
      body.innerHTML = '';
      for (const g of rec.g) for (let i = 0; i < LEN; i++) { const c = g.eq[i], s = g.fb[i]; if (!keyState[c] || rank[s] > rank[keyState[c]]) keyState[c] = s; }
      const board = h('div', { class: 'eq-solo' }, rec.g.map(g => row(g.eq, g.fb)));
      if (!rec.done) board.append(row(buf));
      for (let i = rec.g.length + (rec.done ? 0 : 1); i < TRIES; i++) board.append(row(''));
      if (rec.done && !live) {
        body.append(...[h('div', { class: 'status' }, rec.won ? `Solved in ${rec.g.length}/${TRIES} 🎉` : 'Not this time'), board,
          rec.won ? null : h('div', null, h('p', { class: 'muted small' }, 'The equation was:'), row(rec.ans, 'g'.repeat(LEN))),
          h('p', { class: 'muted small daily-next' }, 'This one doesn’t count towards your streak.'),
          h('button', { class: 'big', onclick: () => { close(); show_({ practice: fresh() }); } }, 'Another random puzzle'),
          h('button', { class: 'secondary', onclick: () => { close(); more(); } }, 'More puzzles')].filter(Boolean));
        return;
      }
      if (rec.done) {
        const st = stats(all), max = Math.max(1, ...st.dist);
        body.append(...[h('div', { class: 'status' }, rec.won ? `Solved in ${rec.g.length}/${TRIES} 🎉` : 'Not this time'), board,
          rec.won ? null : h('div', null, h('p', { class: 'muted small' }, 'The equation was:'), row(rec.ans, 'g'.repeat(LEN))),
          h('pre', { class: 'daily-share' }, shareText(day, rec)),
          h('button', { class: 'big', onclick: async () => { const t = shareText(day, rec); try { if (navigator.share) await navigator.share({ text: t }); else { await navigator.clipboard.writeText(t); toast('Copied. Paste it to your friends.'); } } catch { try { await navigator.clipboard.writeText(t); toast('Copied. Paste it to your friends.'); } catch { toast('Could not copy'); } } } }, 'Copy & share'),
          h('div', { class: 'daily-stats' }, [['played', st.played], ['solved', st.played ? Math.round(100 * st.won / st.played) + '%' : '–'], ['streak', st.streak], ['best streak', st.best]].map(([l, v]) => h('div', null, h('b', null, String(v)), h('span', null, l)))),
          h('p', { class: 'daily-cap' }, 'How many guesses your wins took'),
          st.dist.map((n, i) => h('div', { class: 'daily-bar' }, String(i + 1), h('i', { class: rec.won && rec.g.length === i + 1 ? 'me' : '', style: { width: Math.max(8, 100 * n / max * .8) + '%' } }, String(n)))),
          h('button', { class: 'secondary', onclick: () => { close(); more(); } }, 'Play more puzzles'),
          h('p', { class: 'muted small daily-next' }, 'Next puzzle in ', h('b', { id: 'daily-clock' }, untilMidnight()))].flat(Infinity).filter(Boolean));
        clearInterval(timer); timer = setInterval(() => { const c = document.getElementById('daily-clock'); if (c) c.textContent = untilMidnight(); }, 1000);
        return;
      }
      body.append(h('p', { class: 'muted small' }, 'Green: right spot · yellow: wrong spot · red: not in it. Every guess must be a true equation, like 12+35=47.'), board,
        h('div', { class: 'keypad' }, KEYS.map(k => h('button', { class: keyState[k] || '', disabled: busy, onclick: () => press(k) }, show(k))),
          h('button', { class: 'wide', disabled: busy, onclick: () => press('back') }, '⌫ Delete'),
          h('button', { class: 'wide', disabled: busy || buf.length !== LEN, style: { background: 'var(--gold)', color: '#1a1405' }, onclick: () => press('enter') }, 'Enter')));
    }
    draw();
  }
  // Endless practice and the earlier days.
  const fresh = () => Array.from(crypto.getRandomValues(new Uint8Array(8)), b => (b % 36).toString(36)).join('');
  function more() {
    const all = load(), t = today(), days = [];
    for (let d = new Date(Date.parse(t + 'T00:00:00Z') - 86400000); d.toISOString().slice(0, 10) >= '2026-12-18' && days.length < 30; d = new Date(+d - 86400000)) days.push(d.toISOString().slice(0, 10));
    const bg = modal(h('div', { class: 'guide-head' }, h('div', null, h('h3', null, 'More puzzles'), h('small', { class: 'muted' }, 'These don’t affect your streak')),
      h('button', { class: 'link guide-x', 'aria-label': 'Close', onclick: () => bg.remove() }, '✕')),
      h('button', { class: 'big', onclick: () => { bg.remove(); show_({ practice: fresh() }); } }, '🎲 Random puzzle (unlimited)'),
      days.length ? h('p', { class: 'daily-cap' }, 'Earlier days') : null,
      h('div', { class: 'daily-past' }, days.map(d => h('button', { class: 'secondary', onclick: () => { bg.remove(); show_({ day: d }); } }, `#${numberOf(d)} · ${d.slice(5)}`, all[d] && all[d].won ? ' ✓' : ''))));
  }
  return { card, more };
})();
