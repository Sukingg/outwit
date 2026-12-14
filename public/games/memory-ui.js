// The screen shared by Flag Memory and Pattern Memory. The ten things are played back on this phone from the server's
// clock, so everyone sees them at the same moment, and nothing about the answer is sent until the answers are shown.
// Taps are kept here and sent as a whole list. A game gives it: its word for a thing (`noun`, `nouns`), how to draw one
// (`frame(code, cls)`), what to load ahead of time (`preload(codes)`) and a caption for the answers (`caption(v, code)`).
const MemoryUI = cfg => (v, ctx) => {
  const L = ctx.local, root = h('div', { class: 'fm ' + (cfg.cls || '') });
  const { frame, noun, nouns } = cfg;
  const chips = () => h('div', { class: 'fm-chips' }, v.scores.map(s => h('span', { class: 'bg-count' + (s.id === ctx.me ? ' me' : '') }, s.id === ctx.me ? 'You' : ctx.nameOf(s.id), h('b', null, s.score))));
  const head = h('div', { class: 'fm-head' }, h('b', null, `Round ${v.round} of ${v.rounds}`), v.deadline && v.phase !== 'memorize' ? UI.countdown(v.deadline) : null);
  const playing = v.scores.some(s => s.id === ctx.me), solo = v.scores.length === 1;
  const word = n => (n === 1 ? `1 ${noun}` : `${n} ${nouns}`);

  // the shared top five, when this game counted (5 rounds), with a note when it made the list
  const highBlock = () => {
    if (!v.high) return null;
    const mineNew = v.high.top.some(e => e.fresh && e.mine), anyNew = v.high.top.some(e => e.fresh);
    return h('div', { class: 'fm-high' }, mineNew ? UI.banner('You’re on the high score list!', 'win') : anyNew ? UI.banner('Someone just made the high score list', 'win') : null,
      h('h3', { class: 'fm-title' }, 'High scores · ' + v.high.label), highList(v.high.top, 5),
      v.high.best ? h('p', { class: 'small' }, 'Your best: ', h('b', null, String(v.high.best))) : null,
      h('p', { class: 'muted small' }, 'From every room, no names. Tap High scores in the rules any time to see the full list.'));
  };
  // ---- the end
  if (v.phase === 'over') {
    if (solo) { // on your own it is about the score: the best one on this phone is kept
      const mine = v.scores[0].score, top = v.rounds * (v.need + 1), key = `best:${cfg.noun}:${v.rounds}`;
      const sig = key + ':' + v.history.map(r => r[v.scores[0].id]).join(',');
      if (L.soloSig !== sig) { // worked out once per finished game, so a redraw doesn't turn "new best" into "not new"
        let before = null; try { before = Number(localStorage.getItem(key)); if (!Number.isFinite(before) || localStorage.getItem(key) === null) before = null; } catch {}
        L.soloSig = sig; L.solo = { before, fresh: before === null || mine > before };
        if (L.solo.fresh) { try { localStorage.setItem(key, String(mine)); } catch {} }
      }
      const { before, fresh } = L.solo;
      root.append(UI.banner(fresh && before !== null ? `New best: ${mine} of ${top}!` : `You scored ${mine} of ${top}`, fresh ? 'win' : ''),
        h('div', { class: 'fm-solo' }, h('div', null, h('small', null, 'Your score'), h('b', null, `${mine}`), h('small', null, `of ${top}`)),
          h('div', null, h('small', null, 'Best on this phone'), h('b', null, String(fresh ? mine : before)), h('small', null, `${v.rounds} rounds`))),
        h('p', { class: 'muted small' }, 'Round by round: ' + v.history.map(r => r[v.scores[0].id]).join(' · ') + '. Start a new game to beat it.'), ...[highBlock()].filter(Boolean));
      return root;
    }
    const top = v.winners.map(ctx.nameOf).join(' and ');
    root.append(UI.banner(v.winners.length > 1 ? `${top} share the win!` : `${top} wins!`, v.winners.includes(ctx.me) ? 'win' : ''),
      UI.scoreboard(v.scores.slice().sort((a, b) => b.score - a.score).map(s => ({ name: ctx.nameOf(s.id), value: s.score, highlight: s.id === ctx.me,
        note: v.history.map(r => r[s.id]).join(' · ') }))),
      h('p', { class: 'muted small' }, 'Each number after a name is that round’s score.'), ...[highBlock()].filter(Boolean));
    return root;
  }

  // ---- watching: a short "get ready", then 20 things, one second each
  if (v.phase === 'memorize') {
    const total = v.leadMs + v.seq.length * v.flagMs, half = v.seq.length / 2;
    const stage = h('div', { class: 'fm-stage' }), note = h('div', { class: 'fm-note' }), bar = h('div', { class: 'fm-bar' }, v.seq.map(() => h('i')));
    root.append(head, chips(), stage, note, bar,
      h('p', { class: 'muted small' }, `The same ten ${nouns} come twice, in a different order. Remember them.`));
    if (cfg.preload) cfg.preload(new Set(v.seq)); // loaded before they are needed, so none arrives late
    let shown = null;
    const paint = () => {
      const elapsed = total - (v.deadline - Date.now()), at = Math.floor((elapsed - v.leadMs) / v.flagMs);
      const i = Math.max(-1, Math.min(v.seq.length, at));
      const left = Math.max(1, Math.ceil((v.leadMs - elapsed) / 1000));
      const key = i < 0 ? 'lead' + left : i; // the get-ready number changes every second, so it needs repainting too
      if (key === shown) return;
      shown = key; stage.innerHTML = '';
      if (i < 0) {
        stage.append(h('div', { class: 'fm-ready' }, h('small', null, 'Get ready'), h('b', null, left)));
        note.textContent = `${cfg.Nouns} start in ${left}`;
      } else if (i >= v.seq.length) {
        stage.append(h('div', { class: 'fm-ready' }, h('small', null, 'Here comes the grid')));
        note.textContent = '';
      } else {
        stage.append(frame(v.seq[i], 'big'));
        note.textContent = `Pass ${i < half ? 1 : 2} of 2 · ${noun} ${(i % half) + 1} of ${half}`;
      }
      [...bar.children].forEach((b, k) => { b.className = k < i ? 'done' : k === i ? 'now' : ''; });
    };
    paint();
    const timer = setInterval(() => { // stops once this screen has been replaced
      if (!root.isConnected) { if (root.dataset.seen) clearInterval(timer); return; }
      root.dataset.seen = '1'; paint();
    }, 100);
    setTimeout(() => clearInterval(timer), total + 3000);
    return root;
  }

  // ---- choosing
  if (v.phase === 'select') {
    if (!playing) { root.append(head, chips(), UI.banner('You’re watching this round. You’ll join the next game.')); return root; }
    if (L.round !== v.round) { L.round = v.round; L.picks = v.picks.slice(); }
    const done = v.submitted.includes(ctx.me), picks = L.picks;
    const send = (type, extra = {}) => ctx.send({ type, flags: picks.slice(), ...extra });
    const tap = code => {
      if (done) return;
      const at = picks.indexOf(code);
      if (at >= 0) picks.splice(at, 1);
      else if (picks.length >= v.need) return toast(`That’s ${v.need} already. Tap one of yours to take it off.`);
      else picks.push(code);
      send('picks');
    };
    root.append(head, chips(),
      UI.banner(done ? (solo ? 'Submitted…' : 'Submitted. Waiting for the others…') : `Tap the ${v.need} ${nouns} you saw`),
      h('div', { class: 'fm-count' }, h('b', null, `${picks.length} of ${v.need}`), solo ? null : h('small', null, `${v.submitted.length} of ${v.scores.length} submitted`)),
      h('div', { class: 'fm-grid' }, v.grid.map((code, i) => {
        const n = picks.indexOf(code) + 1;
        return h('button', { class: 'fm-cell' + (n ? ' on' : ''), disabled: done, 'aria-pressed': String(!!n), 'aria-label': `${cfg.Noun} ${i + 1}${n ? `, picked as number ${n}` : ''}`, onclick: () => tap(code) },
          frame(code), n ? h('i', { class: 'fm-badge' }, n) : null);
      })),
      h('button', { class: 'big', disabled: done || picks.length !== v.need, onclick: () => send('submit') }, done ? 'Submitted' : picks.length === v.need ? `Submit ${v.need} ${nouns}` : `Pick ${word(v.need - picks.length)} more`),
      h('p', { class: 'muted small' }, `${cfg.Nouns} you’ve picked still count if the time runs out.`));
    return root;
  }

  // ---- the answers
  const kept = new Set(v.kept), mine = v.picks[ctx.me] || [], youGot = v.right[ctx.me], pts = n => (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n);
  const named = (code, cls = '') => h('figure', { class: 'fm-named ' + cls }, frame(code), cfg.caption ? h('figcaption', null, cfg.caption(v, code)) : null);
  const rest = v.shown.filter(c => !kept.has(c));
  const cellState = code => (kept.has(code) ? (mine.includes(code) ? ' right' : ' missed') : mine.includes(code) ? ' wrong' : '');
  const ready = v.ready.includes(ctx.me);
  const perfects = v.scores.filter(s => v.perfect && v.perfect[s.id]).map(s => s.id), others = perfects.filter(id => id !== ctx.me).map(ctx.nameOf);
  if (perfects.length && L.fxRound !== v.round) { // sparkles and confetti, once for this round
    L.fxRound = v.round;
    const fx = h('div', { class: 'perfect-fx' }); document.body.append(fx); confetti(fx); setTimeout(() => fx.remove(), 5000);
  }
  root.append(head, chips(),
    UI.banner(v.perfect && v.perfect[ctx.me] ? `Perfect! You found all ${v.need}: +1 bonus (${pts(v.got[ctx.me])} points)` : mine.length || youGot ? `You found ${youGot} of ${v.need}` + (v.penalty ? ` (${pts(v.got[ctx.me])} points)` : '') : `You didn’t pick any ${nouns}`, youGot >= 4 ? 'win' : ''),
    ...(others.length ? [UI.banner(`${others.join(' and ')} got all ${v.need}! +1 bonus`, 'win')] : []),
    h('h3', { class: 'fm-title' }, `The ${v.need} that were in the grid`),
    h('div', { class: 'fm-answers' }, [...kept].map(c => named(c, mine.includes(c) ? 'right' : 'missed'))),
    h('h3', { class: 'fm-title' }, `The other ${rest.length} you saw (not in the grid)`),
    h('div', { class: 'fm-answers small' }, rest.map(c => named(c, 'dim'))),
    h('h3', { class: 'fm-title' }, 'The grid'),
    h('div', { class: 'fm-grid still' }, v.grid.map(code => h('span', { class: 'fm-cell' + cellState(code), ...(cfg.caption ? { title: cfg.caption(v, code) } : {}) }, frame(code),
      cellState(code) === ' right' ? h('i', { class: 'fm-badge ok' }, '✓') : cellState(code) === ' wrong' ? h('i', { class: 'fm-badge no' }, '✕') : null))),
    h('p', { class: 'muted small' }, 'Green: you got it. Red: not shown. Dashed: you missed it.'),
    h('h3', { class: 'fm-title' }, solo ? 'Your picks' : 'Everyone’s picks'),
    h('div', { class: 'fm-players' }, v.scores.slice().sort((a, b) => v.got[b.id] - v.got[a.id]).map(s => h('div', { class: 'fm-player' + (s.id === ctx.me ? ' me' : '') },
      h('span', { class: 'fm-who' }, ctx.lookOf ? (v.perfect && v.perfect[s.id] ? h('span', { class: 'ring' }, avatar(ctx.lookOf(s.id))) : avatar(ctx.lookOf(s.id))) : null, h('b', null, s.id === ctx.me ? 'You' : ctx.nameOf(s.id)), v.perfect && v.perfect[s.id] ? h('span', { class: 'pbadge' }, '✦ Perfect +1') : null, h('em', null, pts(v.got[s.id]))),
      h('span', { class: 'fm-picks' }, (v.picks[s.id] || []).map(c => frame(c, kept.has(c) ? 'right' : 'wrong')), (v.picks[s.id] || []).length ? null : h('small', { class: 'muted' }, 'no picks'))))),
    !playing ? null : h('button', { class: 'big', disabled: ready, onclick: () => ctx.send({ type: 'next' }) }, ready ? `Waiting for the others (${v.ready.length} of ${v.scores.length})` : v.round >= v.rounds ? 'See the final scores' : 'Ready for the next round'));
  return root;
};
