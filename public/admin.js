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

function gameRows(games) {
  const most = Math.max(1, ...games.map(g => g.started));
  const played = games.filter(g => g.started || g.finished), idle = games.filter(g => !g.started && !g.finished);
  const rows = played.map(g => {
    const fill = el('i'); fill.style.width = `${Math.round(100 * Math.max(g.started, g.finished) / most)}%`;
    return box('div', 'game', box('div', null, el('b', g.name), el('span', `${g.finished} finished · ${g.started} started`, 'muted')), box('div', 'bar', fill));
  });
  return [...rows, idle.length ? note((played.length ? 'Not played yet: ' : 'No games yet. Waiting: ') + idle.map(g => g.name).join(', ')) : null];
}

// A player's games as bars, like the Games played panel.
function playerDetails(st, allGames) {
  const most = Math.max(1, ...st.byGame.map(g => g.n));
  const bars = st.byGame.map(g => { const fill = el('i'); fill.style.width = `${Math.round(100 * g.n / most)}%`; return box('div', 'game', box('div', null, el('b', g.name), el('span', `${g.n} started`, 'muted')), box('div', 'bar', fill)); });
  const missing = allGames.filter(n => !st.byGame.some(g => g.name === n));
  return box('div', 'details', ...bars, missing.length ? note('Not played yet: ' + missing.join(', ')) : null);
}

// The row, with a Details button that opens that player's bars underneath.
function detailed(p, st, allGames, row) {
  const wrap = box('div', 'person', row);
  if (!st) return wrap;
  const btn = el('button', 'Details', 'del details-btn'); btn.setAttribute('aria-expanded', 'false');
  let panel = null;
  btn.onclick = () => {
    if (panel) { panel.remove(); panel = null; btn.textContent = 'Details'; btn.setAttribute('aria-expanded', 'false'); return; }
    panel = playerDetails(st, allGames); wrap.append(panel); btn.textContent = 'Hide'; btn.setAttribute('aria-expanded', 'true');
  };
  row.append(btn);
  return wrap;
}

function show(data) {
  const out = $('out'); out.innerHTML = '';
  const people = logins(data.devices), stats = data.playerStats || {};
  const total = data.games.reduce((n, g) => n + g.finished, 0);
  const tile = (n, label) => box('div', 'tile', el('b', String(n)), el('span', label));
  add(out,
    box('div', 'tiles', tile(data.rooms.length, 'Active rooms'), tile(total, 'Games finished'), tile(people.length, 'Unique logins'), tile(data.suggestions.length, 'Suggestions')),
    box('div', 'grid',
      box('div', 'col',
        panel('Active rooms', ...(data.rooms.length ? data.rooms.map(roomItem) : [note('No rooms right now.')]), note('Rooms close on their own after 6 hours with nobody in them.')),
        panel('Game suggestions', ...(data.suggestions.length ? data.suggestions.map(s =>
          box('div', 'item', face(s.name || '?'), box('div', 'grow', el('div', s.text), el('div', `${s.name || 'anonymous'} · ${when(s.at)}`, 'muted')))) : [note('None yet.')]))),
      box('div', 'col',
        panel('Games played', ...gameRows(data.games), note('One game counts once, however many hands or rounds it has. “Started” includes games ended early or still going.')),
        panel('Unique logins', ...(people.length ? people.map(p => detailed(p, stats[p.name.toLowerCase()], data.games.map(g => g.name), box('div', 'item', face(p.name),
          box('div', 'grow', box('div', null, el('b', p.name), p.here ? el('span', 'you', 'tag') : null),
            (stats[p.name.toLowerCase()] ? el('div', `${stats[p.name.toLowerCase()].games} ${stats[p.name.toLowerCase()].games === 1 ? 'game' : 'games'} started`, 'games-line') : el('div', 'No games started yet', 'muted')),
            el('div', (p.devices > 1 ? `${p.devices} devices: ` : '') + [...p.types].join(', '), 'muted'),
            el('div', `Last seen ${when(p.last)} · first ${when(p.first)}`, 'muted'))))) : [note('Nobody has played yet.')]),
          note('Each name is listed once. Two people using the same name show as one. Game counts are games started since the player map was added, up to the latest 3,000.')))));
  out.hidden = false; $('actions').hidden = false; $('login').hidden = true;
}

async function load(key, remove) {
  $('msg').textContent = 'Loading…';
  try {
    const res = await fetch('/api/room', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ op: 'admin', key, remove }) });
    const data = await res.json();
    if (!res.ok) { if (res.status === 403) store.set('adminKey', ''); throw new Error(data.error); }
    store.set('adminKey', key); $('msg').textContent = ''; show(data);
  } catch (e) { $('msg').textContent = e.message; $('login').hidden = false; $('out').hidden = true; $('actions').hidden = true; }
}
$('login').addEventListener('submit', e => { e.preventDefault(); load($('key').value.trim()); });
$('reload').onclick = () => load(store.get('adminKey'));
$('lock').onclick = () => { store.set('adminKey', ''); location.reload(); };
if (store.get('adminKey')) load(store.get('adminKey'));
