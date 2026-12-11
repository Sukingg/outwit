GameUI['avalon'] = (v, ctx) => {
  const L = ctx.local;
  const root = h('div');
  const NAMES = { merlin: 'Merlin', percival: 'Percival', servant: 'Loyal Servant', assassin: 'Assassin', morgana: 'Morgana', mordred: 'Mordred', oberon: 'Oberon', minion: 'Minion of Mordred' };
  const key = v.quest + ':' + v.leader + ':' + v.phase;
  if (L.key !== key) { L.key = key; L.sel = []; }

  root.append(h('div', { class: 'track' }, h('b', null, 'Quests'), v.sizes.map((n, i) => h('div', {
    class: 'slot-box' + (i < v.results.length ? (v.results[i] ? ' good' : ' bad') : '') + (i === v.quest - 1 && !v.winner ? ' now' : '') },
    i < v.results.length ? (v.results[i] ? 'Won' : 'Failed') : `${n} go${i === 3 && v.twoFails ? ' · 2 fails' : ''}`))),
  h('div', { class: 'status' }, `Rejected teams in a row: ${v.rejects} of ${v.maxRejects} · In play: ${v.rolesInPlay.map(r => NAMES[r]).join(', ')}`));

  const line = (cards, text) => h('p', { class: 'role-line' }, cards.map(c => ROLE_ART.img(c, 'mini')), h('span', null, text));
  if (v.me) root.append(UI.secret(ctx, h('div', { class: 'role-hand' }, ROLE_ART.img('av-' + v.me.role), h('div', null,
    h('p', null, 'You are ', h('b', null, NAMES[v.me.role]), ` (${v.me.evil ? 'Evil' : 'Good'})`),
    line([v.me.evil ? 'av-evil' : 'av-good'], `Your loyalty: ${v.me.evil ? 'Evil' : 'Good'}`),
    Object.entries(v.me.knows).map(([id, what]) => (what === 'Merlin?'
      ? line(['av-merlin', 'av-morgana'], `${ctx.nameOf(id)} is Merlin or Morgana`)
      : line(['av-evil'], `${ctx.nameOf(id)} is Evil`)))))));

  const lead = ctx.me === v.leader, Ld = ctx.nameOf(v.leader), onTeam = v.team.includes(ctx.me);
  const teamNames = v.team.map(ctx.nameOf).join(', ');
  const assassin = v.phase === 'assassinate' && v.goodPlayers.length > 0;
  let status = '';
  if (v.phase === 'propose') status = lead ? `You lead. Pick ${v.teamSize} players for quest ${v.quest}.` : `${Ld} is picking ${v.teamSize} players for quest ${v.quest}.`;
  else if (v.phase === 'vote') status = `${Ld} proposes: ${teamNames}. ${v.voted.length} of ${v.order.length} voted.`;
  else if (v.phase === 'quest') status = `Quest ${v.quest} is under way: ${teamNames}.`;
  else if (v.phase === 'assassinate') status = assassin ? 'Name Merlin to steal the win.' : 'Good won 3 quests. The Assassin is hunting Merlin.';
  if (v.winner) root.append(UI.banner(`${v.winner === 'good' ? 'Good' : 'Evil'} wins! ${v.reason}`, 'win'));
  else root.append(UI.banner(status));

  let onPick = null, enabled = null;
  if (v.phase === 'propose' && lead) onPick = id => { L.sel = L.sel.includes(id) ? L.sel.filter(x => x !== id) : [...L.sel, id].slice(-v.teamSize); ctx.rerender(); };
  if (assassin) { enabled = id => v.goodPlayers.includes(id); onPick = id => confirmDialog(`Is ${ctx.nameOf(id)} Merlin?`, 'You only get one shot.', 'Assassinate', () => ctx.send({ type: 'assassinate', target: id })); }
  root.append(UI.chips(v.order, ctx, {
    note: id => [
      v.roles ? NAMES[v.roles[id]] : null,
      !v.winner && id === v.leader ? 'leader' : null,
      (v.phase === 'vote' || v.phase === 'quest') && v.team.includes(id) ? 'on team' : null,
      v.phase === 'vote' && v.voted.includes(id) ? 'voted' : null,
      v.target === id ? 'targeted' : null,
    ].filter(Boolean).join(' · '),
    selected: id => L.sel.includes(id), enabled, onPick,
  }));

  if (v.roles) root.append(h('div', { class: 'role-reveal' }, v.order.map(id => h('figure', null, ROLE_ART.img('av-' + v.roles[id]), h('figcaption', null, ctx.nameOf(id))))));

  const act = h('div', { class: 'row' });
  if (v.phase === 'propose' && lead) act.append(h('button', { class: 'big', disabled: L.sel.length !== v.teamSize, onclick: () => ctx.send({ type: 'propose', team: L.sel }) }, 'Propose team'));
  if (v.phase === 'vote' && v.me) {
    if (v.myVote == null) act.append(h('button', { class: 'big', onclick: () => ctx.send({ type: 'vote', approve: true }) }, 'Approve'), h('button', { class: 'big', onclick: () => ctx.send({ type: 'vote', approve: false }) }, 'Reject'));
    else act.append(h('p', { class: 'muted' }, `You voted to ${v.myVote ? 'approve' : 'reject'}. Waiting for the others.`));
  }
  if (v.phase === 'quest' && onTeam) {
    // Both buttons show to everyone so a glance at your screen gives nothing away.
    if (v.myCard == null) act.append(h('button', { class: 'big', onclick: () => ctx.send({ type: 'quest', success: true }) }, 'Success'), h('button', { class: 'big', onclick: () => ctx.send({ type: 'quest', success: false }) }, 'Fail'));
    else act.append(h('p', { class: 'muted' }, 'Card played. Waiting for the team.'));
  }
  root.append(act);

  if (v.lastQuest) root.append(h('p', { class: 'muted small' }, `Quest ${v.lastQuest.quest} ${v.lastQuest.ok ? 'succeeded' : 'failed'} with ${v.lastQuest.fails} Fail card${v.lastQuest.fails === 1 ? '' : 's'}.`));
  if (v.lastVote) {
    const lv = v.lastVote, who = yes => Object.keys(lv.votes).filter(id => lv.votes[id] === yes).map(ctx.nameOf).join(', ') || 'nobody';
    root.append(h('p', { class: 'muted small' }, `Last team (${lv.team.map(ctx.nameOf).join(', ')}) was ${lv.passed ? 'approved' : 'rejected'}. Approve: ${who(true)}. Reject: ${who(false)}.`));
  }
  return root;
};
