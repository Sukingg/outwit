// Private stats page. Everything people typed is added as text, never as HTML.
const $ = id => document.getElementById(id);
const el = (tag, text, cls) => { const e = document.createElement(tag); if (text != null) e.textContent = text; if (cls) e.className = cls; return e; };
const when = t => new Date(t).toLocaleString([], { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
const store = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch {} } };

const add = (parent, ...kids) => { parent.append(...kids.filter(Boolean)); return parent; };
const box = (tag, cls, ...kids) => add(el(tag, null, cls), ...kids);
const panel = (title, ...kids) => box('section', 'panel', el('h2', title), ...kids);
const note = text => el('p', text, 'muted');
// A coloured initial for each name, the same colour every time.
const FACES = ['#e8336d', '#6d4aff', '#0a7fb0', '#0b8a6a', '#c2560c', '#a23bb5'];
function face(name) {
  const f = el('span', [...name][0].toUpperCase(), 'face');
  f.style.background = FACES[[...name].reduce((n, c) => n + c.codePointAt(0), 0) % FACES.length];
  return f;
}

// One entry per name, whatever device it was used on. Visitors who never gave a name are left out.
function logins(devices) {
  const byName = new Map();
  for (const d of devices) { // newest first, so the first spelling and time seen are the latest
    if (!d.names.length) continue;
    const key = d.names[0].toLowerCase();
    const p = byName.get(key) || { name: d.names[0], types: new Set(), devices: 0, first: d.first, last: d.last, here: false };
    p.devices++; p.types.add(d.type); p.first = Math.min(p.first, d.first); p.last = Math.max(p.last, d.last);
    p.here = p.here || d.id === store.get('device');
    byName.set(key, p);
  }
  return [...byName.values()].sort((a, b) => b.last - a.last);
}

const ago = t => {
  const m = Math.floor((Date.now() - t) / 60000);
  return !t ? 'never' : m < 1 ? 'just now' : m < 60 ? `${m} min ago` : `${Math.floor(m / 60)} h ${m % 60} min ago`;
};

function roomItem(r) {
  const del = el('button', 'Delete', 'del');
  del.onclick = () => {
    const warn = r.online ? `\n\n${r.online} ${r.online === 1 ? 'person is' : 'people are'} in it right now and will be sent out.` : '';
    if (confirm(`Delete room ${r.code}?${warn}`)) load(store.get('adminKey'), r.code);
  };
  const status = box('div', 'muted', el('span', null, 'dot' + (r.online ? ' on' : '')), document.createTextNode(`${r.online} online · ${ago(r.lastSeen)}`));
  return box('div', 'item', el('span', r.code, 'code'),
    box('div', 'grow', el('b', r.game ? r.game + (r.over ? ' (finished)' : '') : 'In the lobby'), el('div', r.players.join(', ') || 'empty'), status), del);
}

// Playable one-screen previews of new games. You play all the seats yourself by switching between them.
function previewsPanel() {
  const link = el('a', 'Open Bridge preview', 'btn'); link.href = '/admin-preview-bridge.html'; link.target = '_blank'; link.rel = 'noopener';
  const p = panel('Game previews', note('Bridge: play all four seats yourself on one screen. Pick a seat above the table to see that player’s view, including who the secret partner is. Nothing here is saved or counted.'), (() => { const a = box('div', 'actions', link); a.style.marginTop = '12px'; return a; })());
  p.style.marginBottom = '14px'; return p;
}
function gameRows(games) {
  const most = Math.max(1, ...games.map(g => g.started));
  const played = games.filter(g => g.started || g.finished), idle = games.filter(g => !g.started && !g.finished);
  const rows = played.map(g => {
    const fill = el('i'); fill.style.width = `${Math.round(100 * Math.max(g.started, g.finished) / most)}%`;
    return box('div', 'game', box('div', null, el('b', g.name), el('span', `${g.finished} finished · ${g.started} started`, 'muted')), box('div', 'bar', fill));
  });
  return [...rows, idle.length ? note((played.length ? 'Not played yet: ' : 'No games yet. Waiting: ') + idle.map(g => g.name).join(', ')) : null];
}

// ---- little charts, drawn as SVG (text is always set as text)
const NS = 'http://www.w3.org/2000/svg';
const svg = (tag, attrs = {}, text) => { const e = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v); if (text != null) e.textContent = text; return e; };

// The skills hexagon: one corner per kind of skill, how good this person is at it.
function radar(points) {
  const S = 240, C = S / 2, R = 78, n = points.length;
  const at = (i, r) => [C + r * Math.sin(2 * Math.PI * i / n), C - r * Math.cos(2 * Math.PI * i / n)];
  const poly = pts => pts.map(p => p.map(x => x.toFixed(1)).join(',')).join(' ');
  const g = svg('svg', { viewBox: `0 0 ${S} ${S}`, class: 'radar', role: 'img', 'aria-label': 'Skill level: ' + points.map(p => `${p.label} ${p.value == null ? 'not enough games' : p.value}`).join(', ') });
  for (const f of [0.25, 0.5, 0.75, 1]) g.append(svg('polygon', { points: poly(points.map((_, i) => at(i, R * f))), class: 'ring' }));
  points.forEach((_, i) => g.append(svg('line', { x1: C, y1: C, x2: at(i, R)[0], y2: at(i, R)[1], class: 'ring' })));
  const lvl = p => Math.max(0.03, (p.value == null ? 0 : p.value) / 100);
  g.append(svg('polygon', { points: poly(points.map((p, i) => at(i, R * lvl(p)))), class: 'shape' }));
  points.forEach((p, i) => {
    const [x, y] = at(i, R * lvl(p)); g.append(svg('circle', { cx: x, cy: y, r: 3, class: 'dot-r' }));
    const [lx, ly] = at(i, R + 20), side = Math.abs(lx - C) < 4 ? 'middle' : lx > C ? 'start' : 'end';
    g.append(svg('text', { x: lx + (side === 'start' ? -8 : side === 'end' ? 8 : 0), y: ly - 2, 'text-anchor': side, class: 'rl' }, p.label), svg('text', { x: lx + (side === 'start' ? -8 : side === 'end' ? 8 : 0), y: ly + 11, 'text-anchor': side, class: 'rv' }, p.value == null ? '–' : String(p.value)));
  });
  return g;
}

// Players and games per day. Hover or tap a day for its numbers.
function timeChart(days) {
  const W = 560, H = 190, L = 30, B = 24, T = 12, n = days.length;
  const max = Math.max(3, ...days.map(d => Math.max(d.games, d.players))), top = Math.ceil(max / 4) * 4;
  const x = i => L + (n === 1 ? (W - L - 8) / 2 : i * (W - L - 8) / (n - 1)), y = v => T + (H - T - B) * (1 - v / top);
  const g = svg('svg', { viewBox: `0 0 ${W} ${H}`, class: 'tchart', role: 'img', 'aria-label': 'Players and games per day' });
  for (let k = 0; k <= 4; k++) { const v = top * k / 4; g.append(svg('line', { x1: L, x2: W - 8, y1: y(v), y2: y(v), class: 'grid-l' }), svg('text', { x: L - 6, y: y(v) + 4, 'text-anchor': 'end', class: 'rv' }, String(Math.round(v)))); }
  const line = (key, cls) => g.append(svg('polyline', { points: days.map((d, i) => `${x(i).toFixed(1)},${y(d[key]).toFixed(1)}`).join(' '), class: 'ln ' + cls }));
  line('games', 'a'); line('players', 'b');
  const tip = svg('text', { x: W - 8, y: 10, 'text-anchor': 'end', class: 'rl' }, '');
  days.forEach((d, i) => {
    g.append(svg('circle', { cx: x(i), cy: y(d.players), r: 3, class: 'pt b' }), svg('circle', { cx: x(i), cy: y(d.games), r: 3, class: 'pt a' }));
    const hit = svg('rect', { x: x(i) - (W - L) / n / 2, y: T, width: (W - L) / n, height: H - T - B, class: 'hit' });
    const show = () => { tip.textContent = `${new Date(d.at).toLocaleDateString([], { day: 'numeric', month: 'short' })}: ${d.players} ${d.players === 1 ? 'player' : 'players'}, ${d.games} ${d.games === 1 ? 'game' : 'games'}`; };
    hit.addEventListener('mouseenter', show); hit.addEventListener('click', show); g.append(hit);
    if (i === 0 || i === n - 1 || i % 7 === 0) g.append(svg('text', { x: x(i), y: H - 6, 'text-anchor': i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle', class: 'rv' }, new Date(d.at).toLocaleDateString([], { day: 'numeric', month: 'short' })));
  });
  g.append(tip);
  return g;
}
// Their latest games: when, which, how it went and who was there. Ten show; a button opens the rest.
const RESULT = { won: ['Won', 'won'], lost: ['Lost', 'lost'], draw: ['Draw', 'draw'], solo: ['Solo', 'solo'], null: ['No result', 'none'] };
function history(list) {
  if (!list.length) return note('No games yet.');
  const row = m => { const [text, cls] = RESULT[m.outcome]; return box('div', 'match', box('div', 'm-top', el('b', m.game + (m.mode ? ' · ' + m.mode : '')), box('span', null, m.score != null ? el('span', `${m.score} pts${m.rec ? ' ★ high score' : ''}`, 'pts' + (m.rec ? ' star' : '')) : null, el('span', text, 'res ' + cls))), el('div', `${when(m.at)}${m.with.length ? ' · with ' + m.with.join(', ') : ' · on their own'}`, 'muted')); };
  const wrap = box('div', 'history', ...list.slice(0, 10).map(row));
  if (list.length > 10) { const more = el('button', `Show ${list.length - 10} more`, 'del'); more.onclick = () => { more.replaceWith(...list.slice(10).map(row)); }; wrap.append(more); }
  return wrap;
}
const pct = r => (r == null ? '–' : r + '%');
const tileSm = (big, label) => box('div', 'mini', el('b', big), el('span', label, 'muted'));

// A player's numbers, the hexagon, and their games as bars with a win rate for each.
function playerDetails(st, allGames) {
  const most = Math.max(1, ...st.byGame.map(g => g.n));
  const bars = st.byGame.map(g => {
    const fill = el('i'); fill.style.width = `${Math.round(100 * g.n / most)}%`;
    const wins = g.played ? `${g.wins} of ${g.played} won (${Math.round(100 * g.wins / g.played)}%)` : 'no result yet';
    return box('div', 'game', box('div', null, el('b', g.name), el('span', `${g.n} started · ${wins}`, 'muted')), box('div', 'bar', fill));
  });
  const missing = allGames.filter(n => !st.byGame.some(g => g.name === n));
  return box('div', 'details',
    box('div', 'minis', tileSm(pct(st.rate), 'win rate'), tileSm(`${st.wins} of ${st.finished}`, 'games won'), tileSm(st.best ? `${st.best.name} ${pct(st.best.rate)}` : '–', 'best game (3+ played)'), tileSm(String(st.avgTable), 'average table size'), ...(st.bests || []).map(x => tileSm(String(x.score), `best ${x.label} (5 rounds)`))),
    st.mates.length ? note('Plays most with: ' + st.mates.map(m => `${m.name} (${m.n})`).join(', ')) : null,
    el('h3', 'Skills', 'sub'), radar(st.radar), note('How good they are at each skill. Each game tests some skills (Flag Memory is mostly Memory; Secret Hitler is mostly Bluffing), and the score is how well they did against what an average player would do. Games with scores are judged by finishing place at the table (and, on your own like Flag Memory, by how the score compares with everyone’s); games with only a winner by wins against the chance of winning. 50 is average, 100 is twice as good. A dash means no finished game for that skill yet.'),
    el('h3', 'Match history', 'sub'), history(st.history),
    el('h3', 'Games', 'sub'), ...bars, missing.length ? note('Not played yet: ' + missing.join(', ')) : null,
    note('Win rates count games finished since results started being saved, and games with two or more people. “No result” means the game was still going, ended early, or was before results were saved. The history shows their latest 20 games.'));
}

// The top players by win rate (three finished games or more).
function leaderboard(stats, people) {
  const rows = Object.entries(stats).filter(([, s]) => s.finished >= 3).sort((a, b) => b[1].rate - a[1].rate || b[1].finished - a[1].finished).slice(0, 5)
    .map(([key, s], i) => { const nm = s.display || (people.find(x => x.name.toLowerCase() === key) || {}).name || key; return box('div', 'item', el('b', `${i + 1}`, 'rank'), face(nm), box('div', 'grow', el('b', nm), el('div', `${s.wins} of ${s.finished} won`, 'muted')), el('b', pct(s.rate))); });
  return panel('Top players', ...(rows.length ? rows : [note('Nobody has finished three games with results saved yet. This fills in as people play.')]));
}

// The row, with a Details button that opens that player's bars underneath.
function detailed(p, st, allGames, row) {
  const wrap = box('div', 'person', row);
  const rm = el('button', 'Remove', 'del');
  rm.onclick = () => { if (confirm(`Remove ${p.name}?\n\nTheir login and their name in the game history are deleted, so their stats go too. If they play again they show up as a new person.`)) load(store.get('adminKey'), undefined, { removePlayer: p.name }); };
  if (!st) { row.append(box('div', 'row-actions', rm)); return wrap; }
  const btn = el('button', 'Details', 'del details-btn'); btn.setAttribute('aria-expanded', 'false');
  let panel = null;
  btn.onclick = () => {
    if (panel) { panel.remove(); panel = null; btn.textContent = 'Details'; btn.setAttribute('aria-expanded', 'false'); return; }
    panel = playerDetails(st, allGames); wrap.append(panel); btn.textContent = 'Hide'; btn.setAttribute('aria-expanded', 'true');
  };
  row.append(box('div', 'row-actions', btn, rm));
  return wrap;
}

function show(data) {
  const out = $('out'); out.innerHTML = '';
  const people = logins(data.devices), stats = data.playerStats || {};
  const total = data.games.reduce((n, g) => n + g.finished, 0);
  const tile = (n, label) => box('div', 'tile', el('b', String(n)), el('span', label));
  add(out,
    box('div', 'tiles', tile(data.rooms.length, 'Active rooms'), tile(total, 'Games finished'), tile(people.length, 'Unique logins'), tile(data.suggestions.length, 'Suggestions')),
    previewsPanel(),
    box('div', 'grid',
      box('div', 'col',
        panel('Active rooms', ...(data.rooms.length ? data.rooms.map(roomItem) : [note('No rooms right now.')]), note('Rooms close on their own after 6 hours with nobody in them.')),
        panel('Players over time', data.activity && data.activity.length ? box('div', 'legend', el('span', 'Games started', 'k a'), el('span', 'Different players', 'k b')) : null,
          ...(data.activity && data.activity.length ? [timeChart(data.activity)] : [note('No games yet.')]), note('The last 30 days, in your time. Tap a day for its numbers.')),
        leaderboard(stats, people),
        panel('Game suggestions', ...(data.suggestions.length ? [...data.suggestions.map(s => {
            const del = el('button', 'Delete', 'del'); del.onclick = () => { if (confirm('Delete this suggestion?')) load(store.get('adminKey'), undefined, { deleteSuggestion: { at: s.at, text: s.text } }); };
            return box('div', 'item', face(s.name || '?'), box('div', 'grow', el('div', s.text), el('div', `${s.name || 'anonymous'} · ${when(s.at)}`, 'muted')), del);
          }), (() => { const b = el('button', `Clear all ${data.suggestions.length}`, 'del'); b.onclick = () => { if (confirm(`Delete all ${data.suggestions.length} suggestions? This can’t be undone.`)) load(store.get('adminKey'), undefined, { clearSuggestions: true }); }; return box('div', 'clear-row', b); })()] : [note('None yet.')]))),
      box('div', 'col',
        data.daily ? dailyPanel(data.daily) : null,
        data.dailyPlayers ? dailyPlayersPanel(data.dailyPlayers) : null,
        panel('Games played', ...gameRows(data.games), note('One game counts once, however many hands or rounds it has. “Started” includes games ended early or still going.')),
        panel('Unique logins', ...(people.length ? people.map(p => detailed(p, stats[p.name.toLowerCase()], data.games.map(g => g.name), box('div', 'item', face(p.name),
          box('div', 'grow', box('div', null, el('b', p.name), p.here ? el('span', 'you', 'tag') : null),
            (stats[p.name.toLowerCase()] ? el('div', `${stats[p.name.toLowerCase()].games} ${stats[p.name.toLowerCase()].games === 1 ? 'game' : 'games'} started`, 'games-line') : el('div', 'No games started yet', 'muted')),
            el('div', (p.devices > 1 ? `${p.devices} devices: ` : '') + [...p.types].join(', '), 'muted'),
            el('div', `Last seen ${when(p.last)} · first ${when(p.first)}`, 'muted'))))) : [note('Nobody has played yet.')]),
          note('Each name is listed once. Two people using the same name show as one. Game counts are games started since the player map was added, up to the latest 3,000.')))));
  out.hidden = false; $('actions').hidden = false; $('login').hidden = true;
}

// The daily equation: today's answer and the next few days, each of which can be changed by hand.
async function setDaily(day, equation) {
  try {
    const res = await fetch('/api/room', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ op: 'admin', key: store.get('adminKey'), setDaily: { day, equation }, tz: new Date().getTimezoneOffset() }) });
    const data = await res.json();
    if (!res.ok) return alert(data.error); // a wrong equation stays on the page, with the reason
    load(store.get('adminKey'));
  } catch { alert('Could not save that. Check your connection.'); }
}
function dailyPlayersPanel(days) {
  const rows = days.filter(d => d.list.length);
  if (!rows.length) return panel('Daily equation: who played', note('Nobody has finished a daily puzzle yet.'));
  return panel('Daily equation: who played', ...rows.map(d => box('div', 'item',
    box('div', 'grow', el('b', d.day + ' · ' + d.list.filter(p => p.won).length + ' solved of ' + d.list.length + ' finished'),
      el('div', d.list.map(p => (p.name || 'Anonymous') + (p.won ? ' ✓' + p.tries : ' ✗')).join(', '), 'muted')))),
    note('✓ and a number means solved in that many tries, ✗ means used all six. Only people who finished are listed, and only if they typed a name once.'));
}

function dailyPanel(days) {
  const pretty = a => a.replace(/\*/g, '×').replace(/\//g, '÷');
  return panel('Daily equation', ...days.map(d => {
    const input = el('input'); input.placeholder = 'Type your own, like 12+35=47'; input.maxLength = 8; input.setAttribute('aria-label', 'Equation for ' + d.day); input.style.cssText = 'min-height:36px;width:190px;text-align:left;padding:4px 14px';
    const set = el('button', 'Set', 'del'); set.onclick = () => input.value.trim() ? setDaily(d.day, input.value.trim()) : alert('Type an 8-character equation first');
    const reset = d.custom ? Object.assign(el('button', 'Reset', 'del'), { onclick: () => setDaily(d.day, '') }) : null;
    return box('div', 'item', box('div', 'grow', el('div', d.label + ' · ' + d.day + (d.custom ? ' · chosen by you' : ''), 'muted'), el('b', pretty(d.answer))), input, set, reset);
  }), note('Admin only. An equation has to be true and exactly 8 characters, with × as * and ÷ as /. Players see the puzzle for their own date, so near midnight two of these can be live at once. If you change today’s, people midway through get the new answer on their next guess.'));
}

async function load(key, remove, extra) {
  $('msg').textContent = 'Loading…';
  try {
    const res = await fetch('/api/room', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ op: 'admin', key, remove, ...extra, tz: new Date().getTimezoneOffset() }) });
    const data = await res.json();
    if (!res.ok) { if (res.status === 403) store.set('adminKey', ''); throw new Error(data.error); }
    store.set('adminKey', key); $('msg').textContent = ''; show(data);
  } catch (e) { $('msg').textContent = e.message; $('login').hidden = false; $('out').hidden = true; $('actions').hidden = true; }
}
$('login').addEventListener('submit', e => { e.preventDefault(); load($('key').value.trim()); });
$('reload').onclick = () => load(store.get('adminKey'));
$('lock').onclick = () => { store.set('adminKey', ''); location.reload(); };
if (store.get('adminKey')) load(store.get('adminKey'));
