// The admin's player map: a slowly turning 3D web of people, linked by the games they played together.
// Plain canvas with its own projection, so there is nothing to load. Names are only ever drawn or set as text.
const $ = id => document.getElementById(id);
const el = (tag, text, cls) => { const e = document.createElement(tag); if (text != null) e.textContent = text; if (cls) e.className = cls; return e; };
const canvas = $('sky'), ctx = canvas.getContext('2d');
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

let nodes = [], links = [], picked = null, W = 0, H = 0;
const view = { yaw: 0.5, pitch: 0.38, zoom: 1, idle: 0, mid: 0 };
const stars = Array.from({ length: 220 }, () => ({ x: Math.random(), y: Math.random(), r: Math.random() * 1.3 + 0.2, t: Math.random() * 7 }));

// A character as a picture the canvas can draw.
function face(look) {
  const art = LOOKS.CHARACTERS[look.c][1], img = new Image();
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="200" height="200"><style>.av-me{fill:${LOOKS.COLOURS[look.k]}}</style>${art}</svg>`);
  return img;
}
const hashOf = s => [...s].reduce((n, c) => (n * 31 + c.codePointAt(0)) >>> 0, 7);

// Lay people out in space: everyone pushes apart, links pull together, all drift towards the middle.
function arrange() {
  const R = 85 * Math.cbrt(nodes.length) + 60;
  nodes.forEach((n, i) => { // evenly round a sphere to start, so it comes out the same every visit
    const y = 1 - 2 * (i + 0.5) / nodes.length, a = i * 2.39996, r = Math.sqrt(1 - y * y);
    Object.assign(n, { x: R * r * Math.cos(a), y: R * y, z: R * r * Math.sin(a) });
  });
  for (let step = 0; step < 260; step++) {
    const heat = 1 - step / 280;
    for (const n of nodes) { n.fx = -n.x * 0.012; n.fy = -n.y * 0.016; n.fz = -n.z * 0.012; }
    for (let i = 0; i < nodes.length; i++) for (let j = i + 1; j < nodes.length; j++) {
      const a = nodes[i], b = nodes[j], dx = a.x - b.x, dy = a.y - b.y, dz = a.z - b.z, d2 = dx * dx + dy * dy + dz * dz + 1;
      const f = 17000 / d2 / Math.sqrt(d2);
      a.fx += dx * f; a.fy += dy * f; a.fz += dz * f; b.fx -= dx * f; b.fy -= dy * f; b.fz -= dz * f;
    }
    for (const l of links) {
      const dx = l.b.x - l.a.x, dy = l.b.y - l.a.y, dz = l.b.z - l.a.z, d = Math.hypot(dx, dy, dz) + 0.01;
      const f = (d - 140) / d * Math.min(0.05, 0.012 + 0.006 * l.n);
      l.a.fx += dx * f; l.a.fy += dy * f; l.a.fz += dz * f; l.b.fx -= dx * f; l.b.fy -= dy * f; l.b.fz -= dz * f;
    }
    for (const n of nodes) for (const k of ['x', 'y', 'z']) n[k] += Math.max(-14, Math.min(14, n['f' + k])) * heat;
  }
}

// Turn and tilt a point, then shrink it by how far away it is.
function project(x, y, z, scale) {
  const cy = Math.cos(view.yaw), sy = Math.sin(view.yaw), cp = Math.cos(view.pitch), sp = Math.sin(view.pitch);
  const x1 = x * cy - z * sy, z1 = x * sy + z * cy, y2 = y * cp - z1 * sp, z2 = y * sp + z1 * cp;
  const near = 900 / Math.max(300, 900 + z2 * scale);
  return { x: W / 2 + x1 * scale * near, y: view.mid + y2 * scale * near, s: near * scale, z: z2 };
}

function draw(time) {
  if (!still && !picked && time - view.idle > 2500) view.yaw += 0.0016;
  ctx.clearRect(0, 0, W, H);
  for (const s of stars) {
    ctx.globalAlpha = still ? 0.5 : 0.3 + 0.3 * Math.sin(time / 900 + s.t);
    ctx.fillStyle = '#fff'; ctx.fillRect((s.x * W + view.yaw * 40) % W, s.y * H, s.r, s.r);
  }
  // on a narrow screen the card takes the bottom, so the web moves up out of its way
  const mid = picked && W < 600 ? H * 0.31 : H / 2;
  view.mid = view.mid && !still ? view.mid + (mid - view.mid) * 0.12 : mid;
  const reach = Math.max(120, ...nodes.map(n => Math.hypot(n.x, n.y, n.z)));
  const scale = view.zoom * Math.min(1.5, Math.min(W * 0.46, H * (picked && W < 600 ? 0.27 : 0.4)) / reach);
  const floor = Math.max(60, ...nodes.map(n => n.y)) + 40;
  // rings on the floor give the eye something to judge depth by
  ctx.strokeStyle = '#8b6bff'; ctx.lineWidth = 1;
  for (let ring = 1; ring <= 4; ring++) {
    ctx.globalAlpha = 0.22 - ring * 0.035; ctx.beginPath();
    for (let i = 0; i <= 64; i++) { const a = i / 64 * 6.2832, p = project(Math.cos(a) * reach * ring / 3.2, floor, Math.sin(a) * reach * ring / 3.2, scale); i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y); }
    ctx.stroke();
  }
  for (const n of nodes) n.at = project(n.x, n.y, n.z, scale);
  const mates = picked && new Set([picked, ...links.flatMap(l => (l.a === picked ? [l.b] : l.b === picked ? [l.a] : []))]);
  const lit = n => !mates || mates.has(n);

  ctx.lineCap = 'round';
  links.forEach((l, i) => {
    const a = l.a.at, b = l.b.at, on = !picked || l.a === picked || l.b === picked;
    const g = ctx.createLinearGradient(a.x, a.y, b.x, b.y);
    g.addColorStop(0, LOOKS.COLOURS[l.a.look.k]); g.addColorStop(1, LOOKS.COLOURS[l.b.look.k]);
    ctx.strokeStyle = g; ctx.globalAlpha = on ? Math.min(0.85, 0.28 + l.n * 0.1) : 0.06;
    ctx.lineWidth = Math.max(0.7, Math.min(7, 0.8 + l.n * 0.8) * (a.s + b.s) / 2);
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    if (on && !still) { // a spark running along the link
      const t = (time / 2600 + i * 0.37) % 1;
      ctx.globalAlpha = 0.9 * Math.sin(t * 3.1416); ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, Math.max(1, 1.8 * a.s), 0, 6.2832); ctx.fill();
    }
  });

  for (const n of [...nodes].sort((a, b) => b.at.z - a.at.z)) { // far ones first
    const p = n.at, r = Math.max(5, (13 + Math.min(14, Math.sqrt(n.games) * 3.5)) * p.s), colour = LOOKS.COLOURS[n.look.k];
    n.r = r;
    const depth = Math.max(0.45, Math.min(1, 0.8 - p.z / reach * 0.35));
    ctx.globalAlpha = lit(n) ? depth : 0.15;
    const glow = ctx.createRadialGradient(p.x, p.y, r * 0.8, p.x, p.y, r * 2.4);
    glow.addColorStop(0, colour + '66'); glow.addColorStop(1, colour + '00');
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(p.x, p.y, r * 2.4, 0, 6.2832); ctx.fill();
    ctx.save(); ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, 6.2832); ctx.clip();
    ctx.fillStyle = '#17142e'; ctx.fill();
    if (n.img.complete && n.img.naturalWidth) ctx.drawImage(n.img, p.x - r, p.y - r, r * 2, r * 2);
    const shine = ctx.createRadialGradient(p.x - r * 0.4, p.y - r * 0.5, 0, p.x, p.y, r * 1.15); // makes a ball of it
    shine.addColorStop(0, 'rgb(255 255 255 / .45)'); shine.addColorStop(0.45, 'rgb(255 255 255 / 0)'); shine.addColorStop(1, 'rgb(0 0 20 / .5)');
    ctx.fillStyle = shine; ctx.fillRect(p.x - r, p.y - r, r * 2, r * 2); ctx.restore();
    ctx.strokeStyle = n === picked ? '#fff' : colour; ctx.lineWidth = n === picked ? 3 : 1.5; ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, 6.2832); ctx.stroke();
    ctx.font = `600 ${Math.max(10, Math.min(16, 13 * p.s))}px Outfit, system-ui, sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'top'; ctx.fillStyle = '#fff'; ctx.shadowColor = '#000'; ctx.shadowBlur = 5;
    ctx.fillText(n.name, p.x, p.y + r + 4); ctx.shadowBlur = 0;
  }
  ctx.globalAlpha = 1;
  requestAnimationFrame(draw);
}

const times = n => (n === 1 ? '1 game' : `${n} games`);
function pick(n) {
  picked = n;
  const card = $('card'); card.hidden = !n; card.textContent = '';
  if (!n) return;
  const mates = links.flatMap(l => (l.a === n ? [[l.b, l.n]] : l.b === n ? [[l.a, l.n]] : [])).sort((a, b) => b[1] - a[1]);
  card.append(el('h2', n.name), el('div', [times(n.games), n.favourite && `mostly ${n.favourite}`, n.last && `last seen ${new Date(n.last).toLocaleDateString([], { day: 'numeric', month: 'short' })}`].filter(Boolean).join(' · '), 'muted'));
  if (!mates.length) card.append(el('div', 'No games with anyone yet.', 'muted'));
  for (const [other, count] of mates) {
    const b = el('button', null, 'mate');
    b.append(el('span', other.name), el('span', times(count) + ' together', 'muted'));
    b.onclick = () => pick(other);
    card.append(b);
  }
}

// drag to turn, pinch or scroll to zoom, tap a face to see their circle
const fingers = new Map(); let moved = 0, spread = 0;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
canvas.onpointerdown = e => { canvas.setPointerCapture(e.pointerId); fingers.set(e.pointerId, [e.clientX, e.clientY]); if (fingers.size === 1) moved = 0; spread = 0; };
canvas.onpointermove = e => {
  const was = fingers.get(e.pointerId); if (!was) return;
  fingers.set(e.pointerId, [e.clientX, e.clientY]); view.idle = performance.now();
  if (fingers.size > 1) {
    const [a, b] = [...fingers.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]);
    if (spread) view.zoom = clamp(view.zoom * d / spread, 0.4, 4);
    spread = d; moved = 99; return;
  }
  const dx = e.clientX - was[0], dy = e.clientY - was[1];
  moved += Math.abs(dx) + Math.abs(dy);
  view.yaw -= dx * 0.007; view.pitch = clamp(view.pitch - dy * 0.006, -1.3, 1.3);
};
canvas.onpointerup = e => {
  fingers.delete(e.pointerId); spread = 0;
  if (moved > 8 || fingers.size) return;
  const hit = nodes.filter(n => n.at && Math.hypot(n.at.x - e.offsetX, n.at.y - e.offsetY) < Math.max(22, n.r + 6)).sort((a, b) => a.at.z - b.at.z)[0];
  view.idle = performance.now(); pick(hit || null);
};
canvas.onpointercancel = e => { fingers.delete(e.pointerId); spread = 0; };
canvas.addEventListener('wheel', e => { e.preventDefault(); view.zoom = clamp(view.zoom * Math.exp(-e.deltaY * 0.0015), 0.4, 4); view.idle = performance.now(); }, { passive: false });
function size() {
  const d = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight;
  canvas.width = W * d; canvas.height = H * d; ctx.setTransform(d, 0, 0, d, 0, 0);
}
addEventListener('resize', size);

(async () => {
  const msg = $('msg');
  const fail = text => { msg.textContent = text; };
  const saved = k => { try { return localStorage.getItem(k) || ''; } catch { return ''; } };
  const key = saved('adminKey');
  if (!key) return fail('Open the admin page and enter the password first.');
  try {
    const res = await fetch('/api/room', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ op: 'admin', key, map: true }) });
    const out = await res.json();
    if (!res.ok) throw new Error(out.error);
    const { players, games } = out.map;
    nodes = players.map(p => { const h = hashOf(p.key), look = p.look || { c: h % LOOKS.CHARACTERS.length, k: h % LOOKS.COLOURS.length }; return { ...p, look, img: face(look) }; });
    const byKey = new Map(nodes.map(n => [n.key, n]));
    links = out.map.links.map(l => ({ a: byKey.get(l.a), b: byKey.get(l.b), n: l.n }));
    if (!nodes.length) return fail('Nobody has played yet.');
    msg.hidden = true;
    $('sum').textContent = `${nodes.length} players · ${times(games)} mapped · drag to turn`;
    arrange(); size(); requestAnimationFrame(draw);
  } catch (e) { fail(e.message); }
})();
