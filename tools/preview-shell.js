// In-browser stand-in for the server, used only by the single-file preview (hot-seat play on one screen).
(function () {
  const NAMES = ['Ann', 'Ben', 'Cy', 'Dee', 'Eli', 'Fay', 'Gus', 'Hal'];
  const GAMES = {};
  for (const name of __gameNames) { const g = require('./' + name); GAMES[g.id] = g; }
  const list = Object.values(GAMES).sort((a, b) => a.order - b.order);
  S.catalog = list.map(g => ({ id: g.id, name: g.name, minPlayers: g.minPlayers, maxPlayers: g.maxPlayers, blurb: g.blurb, rules: g.rules }));

  const R = { code: 'DEMO', players: [], selected: list[0].id, game: null };
  let viewer = 'p0', follow = true;
  const setSeats = n => { R.players = NAMES.slice(0, n).map((name, i) => ({ id: 'p' + i, name })); if (!R.players.some(p => p.id === viewer)) viewer = 'p0'; };
  setSeats(list.length === 1 ? list[0].minPlayers : 3);

  function snapshot() {
    return {
      type: 'state', you: viewer,
      room: { code: R.code, hostId: viewer, ai: false, selected: R.selected,
        players: R.players.map(p => ({ id: p.id, name: p.name, connected: true, inGame: R.game ? R.game.ids.includes(p.id) : false })) },
      game: R.game ? { id: R.game.id, view: R.game.inst.view(viewer) } : null,
    };
  }
  function push() {
    const m = snapshot();
    const v = m.game && m.game.view;
    if (v && v.deadlineIn != null) v.deadline = Date.now() + v.deadlineIn;
    S.state = m; render(); seatBar();
  }
  function dispose() {}
  window.qrSrc = () => __qr;
  setInterval(() => { const g = R.game && R.game.inst; if (g && g.tick && g.tick(Date.now())) push(); }, 500);
  function start() {
    const def = GAMES[R.selected];
    const n = R.players.length;
    if (n < def.minPlayers || n > def.maxPlayers) return toast(`${def.name} needs ${def.minPlayers === def.maxPlayers ? def.minPlayers : def.minPlayers + '–' + def.maxPlayers} players. Change the player count above.`);
    R.game = { id: def.id, ids: R.players.map(p => p.id), inst: def.create(R.players.map(p => ({ id: p.id, name: p.name })), { ai: false }) };
    viewer = R.players[0].id; autoFollow();
  }
  function autoFollow() { // jump to whoever must act in turn-based games
    if (!follow || !R.game) return;
    const t = R.game.inst.view(viewer).turn;
    if (t && R.game.ids.includes(t)) viewer = t;
    // simultaneous steps: move on to someone who still has to act
    const w = !t && R.game.inst.waitingOn ? R.game.inst.waitingOn() : null;
    if (w && w.length && !w.includes(viewer)) viewer = w[0];
  }

  window.sendRaw = async function (m) {
    try {
      if (m.type === 'select') R.selected = m.gameId;
      else if (m.type === 'start') start();
      else if (m.type === 'end') R.game = null;
      else if (m.type === 'action' && R.game) {
        const def = GAMES[R.game.id]; let data = { ...(m.data || {}) };
        if (def.prepareAction) data = await def.prepareAction(R.game.inst, viewer, data, {});
        R.game.inst.tick && R.game.inst.tick(Date.now());
        R.game.inst.action(viewer, data); autoFollow();
      }
    } catch (e) { toast(e.message); }
    push();
  };

  function seatBar() {
    const bar = document.getElementById('seatbar');
    bar.innerHTML = '';
    const inGame = !!R.game;
    bar.append(
      h('div', { class: 'seat-group' }, h('span', { class: 'muted' }, 'Playing as'),
        R.players.map(p => h('button', { class: 'seat-btn' + (p.id === viewer ? ' on' : ''), onclick: () => { viewer = p.id; push(); } }, p.name))),
      h('div', { class: 'seat-group' },
        h('label', { class: 'inline' }, h('input', { type: 'checkbox', checked: follow, onchange: e => { follow = e.target.checked; autoFollow(); push(); } }), ' Jump to whoever’s turn it is'),
        inGame ? null : h('span', { class: 'seat-count' }, h('span', { class: 'muted' }, 'Players'),
          h('button', { class: 'seat-btn', disabled: R.players.length <= 2, onclick: () => { setSeats(R.players.length - 1); push(); } }, '−'),
          h('b', null, R.players.length),
          h('button', { class: 'seat-btn', disabled: R.players.length >= NAMES.length, onclick: () => { setSeats(R.players.length + 1); push(); } }, '+'))));
  }
  push();
})();
