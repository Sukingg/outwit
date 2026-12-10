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

function show(data) {
  const out = $('out'); out.innerHTML = '';
  const today = new Date().toISOString().slice(0, 10);
  const stats = el('div', null, 'stats');
  const stat = (label, n) => { const s = el('div', null, 'stat'); s.append(el('b', String(n)), el('span', label, 'muted')); stats.append(s); };
  stat('Devices', data.devices.length);
  stat('Visits today (UTC)', (data.days.find(d => d.day === today) || { views: 0 }).views);
  stat('Visits, last 30 days', data.days.reduce((a, d) => a + d.views, 0));
  stat('Devices that came back', data.devices.filter(d => d.views > 1).length);
  const reload = el('button', 'Refresh'); reload.onclick = () => load(store.get('adminKey'));
  const lock = el('button', 'Lock'); lock.onclick = () => { store.set('adminKey', ''); location.reload(); };
  out.append(stats, el('h2', 'Devices'),
    data.devices.length ? table(['Name used', 'Device', 'Visits', 'Hosted', 'Joined', 'First seen', 'Last seen'], data.devices.map(d => [
      (d.names.join(', ') || '(no name yet)') + (d.id === store.get('device') ? '  ← this device' : ''), d.type, String(d.views), String(d.hosted), String(d.joined), when(d.first), when(d.last)])) : el('p', 'No visits recorded yet.', 'muted'),
    el('h2', 'Visits per day'), table(['Day (UTC)', 'Visits'], data.days.map(d => [d.day, String(d.views)])),
    el('h2', 'Game suggestions'),
    data.suggestions.length ? table(['When', 'Name', 'Suggestion'], data.suggestions.map(s => [when(s.at), s.name || 'anonymous', s.text]), true) : el('p', 'None yet.', 'muted'),
    el('p', 'A visit is counted at most once every 30 minutes per device. A device is one browser, so a private window or cleared data counts as a new one.', 'muted'),
    reload, document.createTextNode(' '), lock);
  out.hidden = false; $('login').hidden = true;
}

async function load(key) {
  $('msg').textContent = 'Loading…';
  try {
    const res = await fetch('/api/room', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ op: 'admin', key }) });
    const data = await res.json();
    if (!res.ok) { if (res.status === 403) store.set('adminKey', ''); throw new Error(data.error); }
    store.set('adminKey', key); $('msg').textContent = ''; show(data);
  } catch (e) { $('msg').textContent = e.message; $('login').hidden = false; $('out').hidden = true; }
}
$('login').addEventListener('submit', e => { e.preventDefault(); load($('key').value.trim()); });
if (store.get('adminKey')) load(store.get('adminKey'));
