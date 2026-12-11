// Private stats page. Everything people typed is added as text, never as HTML.
const $ = id => document.getElementById(id);
const el = (tag, text, cls) => { const e = document.createElement(tag); if (text != null) e.textContent = text; if (cls) e.className = cls; return e; };
const when = t => new Date(t).toLocaleString([], { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
const store = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch {} } };

function table(head, rows, wrapLast) {
  const t = el('table'), tr = el('tr');
  head.forEach(h => tr.append(el('th', h))); t.append(tr);
  rows.forEach(r => { const row = el('tr'); r.forEach((c, i) => row.append(el('td', c, wrapLast && i === r.length - 1 ? 'wrap' : ''))); t.append(row); });
  const box = el('div', null, 'scroll'); box.append(t); return box;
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

// Cards rather than a table, so the Delete button stays on screen on a phone.
function roomList(rooms) {
  if (!rooms.length) return el('p', 'No rooms right now.', 'muted');
  const box = el('div');
  for (const r of rooms) {
    const card = el('div', null, 'room'), info = el('div'), del = el('button', 'Delete', 'del');
    info.append(el('b', r.code), document.createTextNode('  ' + (r.game ? r.game + (r.over ? ' (finished)' : '') : 'In the lobby')),
      el('div', r.players.join(', ') || 'empty'),
      el('div', `${r.online} online · last active ${ago(r.lastSeen)}`, 'muted'));
    del.onclick = () => {
      const warn = r.online ? `\n\n${r.online} ${r.online === 1 ? 'person is' : 'people are'} in it right now and will be sent out.` : '';
      if (confirm(`Delete room ${r.code}?${warn}`)) load(store.get('adminKey'), r.code);
    };
    card.append(info, del); box.append(card);
  }
  return box;
}

function show(data) {
  const out = $('out'); out.innerHTML = '';
  const people = logins(data.devices);
  const reload = el('button', 'Refresh'); reload.onclick = () => load(store.get('adminKey'));
  const lock = el('button', 'Lock'); lock.onclick = () => { store.set('adminKey', ''); location.reload(); };
  const total = data.games.reduce((n, g) => n + g.finished, 0);
  out.append(el('h2', `Active rooms: ${data.rooms.length}`), roomList(data.rooms),
    el('p', 'Rooms close on their own after 6 hours with nobody in them.', 'muted'),
    el('h2', `Games played: ${total}`),
    table(['Game', 'Finished', 'Started'], data.games.map(g => [g.name, String(g.finished), String(g.started)])),
    el('p', 'One game is counted once, however many hands or rounds it has. “Started” also includes games ended early or still going. Counting began when this was added.', 'muted'),
    el('h2', `Unique logins: ${people.length}`),
    people.length ? table(['Name', 'Devices', 'First seen', 'Last seen'], people.map(p => [
      p.name + (p.here ? '  ← you' : ''), (p.devices > 1 ? `${p.devices}: ` : '') + [...p.types].join(', '), when(p.first), when(p.last)])) : el('p', 'Nobody has played yet.', 'muted'),
    el('p', 'Each name is listed once, however many devices or visits it has. Two people using the same name show as one.', 'muted'),
    el('h2', 'Game suggestions'),
    data.suggestions.length ? table(['When', 'Name', 'Suggestion'], data.suggestions.map(s => [when(s.at), s.name || 'anonymous', s.text]), true) : el('p', 'None yet.', 'muted'),
    reload, document.createTextNode(' '), lock);
  out.hidden = false; $('login').hidden = true;
}

async function load(key, remove) {
  $('msg').textContent = 'Loading…';
  try {
    const res = await fetch('/api/room', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ op: 'admin', key, remove }) });
    const data = await res.json();
    if (!res.ok) { if (res.status === 403) store.set('adminKey', ''); throw new Error(data.error); }
    store.set('adminKey', key); $('msg').textContent = ''; show(data);
  } catch (e) { $('msg').textContent = e.message; $('login').hidden = false; $('out').hidden = true; }
}
$('login').addEventListener('submit', e => { e.preventDefault(); load($('key').value.trim()); });
if (store.get('adminKey')) load(store.get('adminKey'));
