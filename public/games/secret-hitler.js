GameUI['secret-hitler'] = (v, ctx) => {
  const root = h('div');
  const NAMES = { liberal: 'Liberal', fascist: 'Fascist', hitler: 'Hitler' };
  const POWER = { peek: 'Peek', investigate: 'Investi­gate', special: 'Special vote', execute: 'Execute' };
  const policy = p => (p === 'L' ? 'Liberal' : 'Fascist');
  const iAmPres = ctx.me === v.president, iAmChan = ctx.me === v.chancellor;
  const alive = !!v.me && !v.dead.includes(ctx.me);

  const track = (label, total, filled, cls, note) => h('div', { class: 'track' }, h('b', null, label),
    Array.from({ length: total }, (_, i) => h('div', { class: 'slot-box' + (i < filled ? ' ' + cls : '') }, note ? note(i) : '')));
  root.append(
    track('Liberal', 5, v.liberal, 'good', i => (i === 4 ? 'Win' : '')),
    track('Fascist', 6, v.fascist, 'bad', i => (i === 5 ? 'Win' : POWER[v.powers[i]] || '')),
    h('div', { class: 'status' }, `Failed governments: ${v.tracker} of 3 · ${v.drawCount} cards to draw, ${v.discardCount} discarded`));

  if (v.me) {
    const knows = Object.entries(v.me.knows);
    const line = (card, text) => h('p', { class: 'role-line' }, ROLE_ART.img(card, 'mini'), h('span', null, text));
    root.append(UI.secret(ctx, h('div', { class: 'role-hand' }, ROLE_ART.img('sh-' + v.me.role), h('div', null,
      h('p', null, 'You are ', h('b', null, v.me.role === 'hitler' ? 'Hitler' : 'a ' + NAMES[v.me.role]), v.dead.includes(ctx.me) ? ' (executed)' : ''),
      knows.map(([id, r]) => line('sh-' + r, `${ctx.nameOf(id)} is ${r === 'hitler' ? 'Hitler' : 'a Fascist'}`)),
      v.me.notes.map(n => line('sh-party-' + n.party.toLowerCase(), `Investigation: ${ctx.nameOf(n.target)} is in the ${n.party} party`))))));
  }

  // What is happening now, and who can pick a player
  let status = '', pick = null, allowed = null;
  const P = ctx.nameOf(v.president), C = v.chancellor ? ctx.nameOf(v.chancellor) : '';
  if (v.phase === 'nominate') { status = iAmPres ? 'You are President. Nominate a Chancellor.' : `${P} is nominating a Chancellor.`; if (iAmPres) { pick = 'nominate'; allowed = id => v.eligible.includes(id); } }
  else if (v.phase === 'vote') status = `Vote: ${P} as President, ${C} as Chancellor. ${v.voted.length} voted.`;
  else if (v.phase === 'presDiscard') status = iAmPres ? 'Discard one policy. Keep quiet about it, or don’t.' : `${P} is choosing policies.`;
  else if (v.phase === 'chanEnact') status = iAmChan ? 'Enact one policy.' : `${C} is enacting a policy.`;
  else if (v.phase === 'veto') status = iAmPres ? `${C} wants to veto. Do you agree?` : `${C} asked for a veto.`;
  else if (v.phase === 'peek') status = iAmPres ? 'The next three policies, top first:' : `${P} is peeking at the deck.`;
  else if (v.phase === 'investigate') { status = iAmPres ? 'Investigate a player’s party.' : `${P} is investigating someone.`; if (iAmPres) { pick = 'investigate'; allowed = id => id !== ctx.me && !v.dead.includes(id) && !v.investigated.includes(id); } }
  else if (v.phase === 'special') { status = iAmPres ? 'Choose the next President.' : `${P} is choosing the next President.`; if (iAmPres) { pick = 'special'; allowed = id => id !== ctx.me && !v.dead.includes(id); } }
  else if (v.phase === 'execute') { status = iAmPres ? 'Execute a player.' : `${P} is choosing who to execute.`; if (iAmPres) { pick = 'execute'; allowed = id => id !== ctx.me && !v.dead.includes(id); } }

  if (v.winner) root.append(UI.banner(`${v.winner === 'liberal' ? 'Liberals' : 'Fascists'} win! ${v.reason}`, 'win'));
  else root.append(UI.banner(status));

  root.append(UI.chips(v.order, ctx, {
    note: id => [
      v.roles ? NAMES[v.roles[id]] : null,
      v.dead.includes(id) ? 'executed' : null,
      !v.winner && id === v.president ? 'President' : null,
      !v.winner && id === v.chancellor ? 'Chancellor' : null,
      v.phase === 'vote' && v.voted.includes(id) ? 'voted' : null,
      !v.roles && v.notHitler.includes(id) ? 'not Hitler' : null,
    ].filter(Boolean).join(' · '),
    enabled: allowed,
    onPick: pick ? id => (pick === 'execute'
      ? confirmDialog(`Execute ${ctx.nameOf(id)}?`, 'This can’t be undone.', 'Execute', () => ctx.send({ type: pick, target: id }))
      : ctx.send({ type: pick, target: id })) : null,
  }));

  if (v.roles) root.append(h('div', { class: 'role-reveal' }, v.order.map(id => h('figure', null, ROLE_ART.img('sh-' + v.roles[id]), h('figcaption', null, ctx.nameOf(id))))));

  const act = h('div', { class: 'row' });
  if (v.phase === 'vote' && alive) {
    if (v.myVote == null) act.append(h('button', { class: 'big', onclick: () => ctx.send({ type: 'vote', ja: true }) }, 'Ja!'), h('button', { class: 'big', onclick: () => ctx.send({ type: 'vote', ja: false }) }, 'Nein'));
    else act.append(h('p', { class: 'muted' }, `You voted ${v.myVote ? 'Ja' : 'Nein'}. Waiting for the others.`));
  }
  if (v.hand && v.phase === 'presDiscard') act.append(...v.hand.map((p, i) => h('button', { class: 'policy ' + p, onclick: () => ctx.send({ type: 'discard', index: i }) }, 'Discard ' + policy(p))));
  if (v.hand && v.phase === 'chanEnact') {
    act.append(...v.hand.map((p, i) => h('button', { class: 'policy ' + p, onclick: () => ctx.send({ type: 'enact', index: i }) }, 'Enact ' + policy(p))));
    if (v.canVeto) act.append(h('button', { class: 'ghost', onclick: () => ctx.send({ type: 'veto' }) }, 'Ask to veto'));
  }
  if (v.phase === 'veto' && iAmPres) act.append(h('button', { class: 'big', onclick: () => ctx.send({ type: 'vetoReply', agree: true }) }, 'Agree to veto'), h('button', { class: 'big', onclick: () => ctx.send({ type: 'vetoReply', agree: false }) }, 'Refuse'));
  if (v.peek) act.append(...v.peek.map(p => h('button', { class: 'policy ' + p, disabled: true }, policy(p))), h('button', { class: 'big', onclick: () => ctx.send({ type: 'done' }) }, 'Done'));
  root.append(act);

  if (v.lastVote) {
    const lv = v.lastVote, who = ja => Object.keys(lv.votes).filter(id => lv.votes[id] === ja).map(ctx.nameOf).join(', ') || 'nobody';
    root.append(h('p', { class: 'muted small' }, `Last vote (${ctx.nameOf(lv.president)} + ${ctx.nameOf(lv.chancellor)}) ${lv.passed ? 'passed' : 'failed'}. Ja: ${who(true)}. Nein: ${who(false)}.`));
  }
  if (v.log.length) root.append(h('div', { class: 'muted small' }, v.log.slice().reverse().map(l => h('div', null, l))));
  return root;
};
