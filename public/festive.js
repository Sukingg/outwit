// A festive touch that follows the Singapore calendar: a greeting bar, a string of lights, a badge on the logo, a short burst of
// confetti (some themes) and light falling decorations (snow, glyphs, or fireworks for New Year). Each theme switches itself on for its holiday (see THEMES and windows()).
// Fixed dates repeat every year. Lunar and religious holidays are listed per year in MOVING (2027 from the MOM list), so add
// the next year's dates there when MOM publishes them; until then those themes simply stay off.
// Preview any theme with ?festive=<id> (christmas, nye, ny, cny, valentines, fools, goodfriday, puasa, labour, mothers, vesak, haji,
// fathers, national, halloween, deepavali), ?festive=1 for the current season or Christmas, ?festive=0 to hide it.
// Anyone can turn it off with the snowflake button; that choice is remembered on their phone.
// To remove it for good, delete this file, festive.css and the two lines in index.html.
(() => {
  const GOLD = '#ffd24a';
  // greeting, banner (css), ink on the banner, badge on the logo, lights (4 colours), falling glyph (or 'snow'), confetti colours (or none)
  const THEMES = {
    christmas: { msg: '🎄 Happy holidays! Gather the family and friends for a game night.', bg: 'linear-gradient(90deg,#c8102e,#0b7a43)', ink: '#fff', badge: '', lights: ['#ff4d5e', '#ffc83d', '#22c37a', '#3d8bff'], fall: 'snow' },
    nye: { msg: '🎆 Happy New Year’s Eve! One last game night of the year, then cheers to a great new one.', bg: 'linear-gradient(90deg,#1b1740,#6a2cc8 50%,#e8336b)', ink: '#fff', badge: '🥂', lights: [GOLD, '#ff5c8a', '#3d8bff', '#22c37a'], fall: 'fireworks', confetti: [GOLD, '#ff5c8a', '#3d8bff', '#22c37a', '#fff', '#b28cff'] },
    ny: { msg: y => `🎉 Happy New Year ${y}! Here’s to a year of great game nights.`, bg: 'linear-gradient(90deg,#1b1740,#6a2cc8 50%,#e8336b)', ink: '#fff', badge: '🎉', lights: [GOLD, '#ff5c8a', '#3d8bff', '#22c37a'], fall: 'fireworks', confetti: [GOLD, '#ff5c8a', '#3d8bff', '#22c37a', '#fff', '#b28cff'] },
    cny: { msg: '🧧 Gong Xi Fa Cai! Gather the family for a game night.', bg: 'linear-gradient(90deg,#b3001b,#e8352b 50%,#b3001b)', ink: '#fff3c4', badge: '🏮', lights: ['#e8352b', GOLD, '#e8352b', GOLD], fall: { glyph: '●', cols: [GOLD, '#ffb300'] }, confetti: ['#e8352b', GOLD, '#fff3c4', '#ff7a45'] },
    valentines: { msg: '💌 Happy Valentine’s Day! Challenge your favourite person to a game.', bg: 'linear-gradient(90deg,#c2185b,#ff5c8a 50%,#c2185b)', ink: '#fff', badge: '💖', lights: ['#ff5c8a', '#ffffff', '#ff8fb3', '#c2185b'], fall: { glyph: '♥', cols: ['#ff5c8a', '#ff8fb3', '#ffb3cc'] } },
    fools: { msg: '🤡 Happy April Fools’ Day! Nothing here is rigged. Probably.', bg: 'linear-gradient(90deg,#6a2cc8,#22c37a 50%,#ffb300)', ink: '#fff', badge: '🤪', lights: ['#ff5c8a', '#ffd24a', '#22c37a', '#3d8bff'], fall: { glyph: '?', cols: ['#ffd24a', '#22c37a', '#ff5c8a'] } },
    goodfriday: { msg: 'Wishing you a peaceful long weekend. Time for a quiet game night.', bg: 'linear-gradient(90deg,#2a2748,#4a4478 50%,#2a2748)', ink: '#e8e4ff', badge: '🕊️', lights: ['#8f89c9', '#c9c4e6', '#8f89c9', '#c9c4e6'] },
    puasa: { msg: '🌙 Selamat Hari Raya Aidilfitri! Maaf zahir dan batin.', bg: 'linear-gradient(90deg,#0b6b4a,#14a06b 50%,#0b6b4a)', ink: '#fff', badge: '🌙', lights: ['#22c37a', GOLD, '#ffffff', GOLD], fall: { glyph: '✦', cols: [GOLD, '#fff'] } },
    labour: { msg: 'Happy Labour Day! You earned a game night.', bg: 'linear-gradient(90deg,#1f5fbf,#3d8bff 50%,#1f5fbf)', ink: '#fff', badge: '⭐', lights: ['#3d8bff', '#ffffff', GOLD, '#3d8bff'] },
    mothers: { msg: '💐 Happy Mother’s Day! Treat Mum to a game night.', bg: 'linear-gradient(90deg,#d63a7a,#ff8fb3 50%,#d63a7a)', ink: '#fff', badge: '💐', lights: ['#ff8fb3', '#ffffff', '#ffd24a', '#ff5c8a'], fall: { glyph: '✿', cols: ['#ff8fb3', '#ffffff'] } },
    vesak: { msg: '🪷 Happy Vesak Day! Wishing you peace and joy.', bg: 'linear-gradient(90deg,#b86a00,#f5a623 50%,#b86a00)', ink: '#1f1300', badge: '🪷', lights: ['#f5a623', '#ffe08a', '#ffffff', '#f5a623'], fall: { glyph: '✿', cols: ['#ffe08a', '#ffffff', '#f5a623'] } },
    haji: { msg: '🌙 Selamat Hari Raya Haji! Wishing you and your family a blessed day.', bg: 'linear-gradient(90deg,#0a5c5c,#13908f 50%,#0a5c5c)', ink: '#fff', badge: '🌙', lights: ['#13908f', '#ffffff', GOLD, '#13908f'], fall: { glyph: '✦', cols: [GOLD, '#fff'] } },
    fathers: { msg: '👔 Happy Father’s Day! Dad picks the game today.', bg: 'linear-gradient(90deg,#1f4e8c,#3d8bff 50%,#1f4e8c)', ink: '#fff', badge: '👔', lights: ['#3d8bff', '#ffffff', '#8fb8ff', GOLD] },
    national: { msg: '🇸🇬 Happy National Day, Singapore! Majulah Singapura.', bg: 'linear-gradient(90deg,#d6182f,#ef3347 50%,#d6182f)', ink: '#fff', badge: '🇸🇬', lights: ['#ef3347', '#ffffff', '#ef3347', '#ffffff'], fall: { glyph: '★', cols: ['#ffffff', '#ff8794'] }, confetti: ['#ef3347', '#ffffff', '#ff8794'] },
    halloween: { msg: '🎃 Happy Halloween! Trick or treat, then a spooky game night.', bg: 'linear-gradient(90deg,#d35400,#ff8a00 50%,#4b1d7a)', ink: '#fff', badge: '🎃', lights: ['#ff8a00', '#8e44ad', '#ffd24a', '#ff8a00'], fall: { glyph: '🦇', cols: ['#b28cff'] } },
    deepavali: { msg: '🪔 Happy Deepavali! May your game nights be bright.', bg: 'linear-gradient(90deg,#7a1fa2,#e8336b 50%,#f5a623)', ink: '#fff', badge: '🪔', lights: ['#f5a623', '#e8336b', GOLD, '#b28cff'], fall: { glyph: '✦', cols: [GOLD, '#ff9ecb'] }, confetti: [GOLD, '#e8336b', '#f5a623', '#b28cff'] },
  };

  // Lunar and religious holidays (MOM gazette). Each is [first day, last day] shown, as MM-DD, for that year only.
  const MOVING = {
    2027: { cny: ['02-05', '02-08'], puasa: ['03-09', '03-11'], goodfriday: ['03-26', '03-28'], haji: ['05-16', '05-17'], vesak: ['05-19', '05-20'], deepavali: ['10-27', '10-29'] },
  };

  const pad = n => String(n).padStart(2, '0');
  // the nth Sunday of a month (month is 0-based), as MM-DD
  const nthSunday = (y, m, n) => { const first = new Date(y, m, 1).getDay(); return `${pad(m + 1)}-${pad(1 + ((7 - first) % 7) + 7 * (n - 1))}`; };

  // the theme for a date; the first match wins, so list the specific ones before the wide ones
  function themeFor(now) {
    const y = now.getFullYear(), md = `${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
    const within = (a, b) => md >= a && md <= b;
    const mv = MOVING[y] || {};
    for (const id of Object.keys(mv)) if (within(mv[id][0], mv[id][1])) return id;
    const mother = nthSunday(y, 4, 2), father = nthSunday(y, 5, 3);
    if (within('02-13', '02-14')) return 'valentines';
    if (md === '04-01') return 'fools';
    if (md === '05-01') return 'labour';
    if (within(`${mother.slice(0, 3)}${pad(+mother.slice(3) - 1)}`, mother)) return 'mothers';
    if (within(`${father.slice(0, 3)}${pad(+father.slice(3) - 1)}`, father)) return 'fathers';
    if (within('08-05', '08-09')) return 'national';
    if (within('10-29', '10-31')) return 'halloween';
    if (within('12-15', '12-30')) return 'christmas';
    if (md === '12-31') return 'nye';
    if (within('01-01', '01-03')) return 'ny';
    return null;
  }

  const q = new URLSearchParams(location.search).get('festive');
  const now = new Date();
  let id = q === '1' ? (themeFor(now) || 'christmas') : (q && THEMES[q]) ? q : q === '0' ? null : themeFor(now);
  if (!id) return;
  const theme = THEMES[id];
  const year = now.getMonth() === 0 ? now.getFullYear() : now.getFullYear() + 1;
  let off = false; try { off = localStorage.getItem('festive') === 'off'; } catch {}
  if (off && q !== '1' && !(q && THEMES[q])) { addButton(true); return; }
  start();

  function addButton(isOff) {
    const slot = document.querySelector('.top-right'); if (!slot || document.getElementById('festive-btn')) return;
    const b = document.createElement('button');
    b.id = 'festive-btn'; b.className = 'link'; b.textContent = id === 'christmas' ? '❄️' : id === 'nye' || id === 'ny' ? '🎆' : '🎉'; b.title = isOff ? 'Turn on the festive touch' : 'Turn off the festive touch'; b.setAttribute('aria-label', b.title);
    b.setAttribute('aria-pressed', String(!isOff));
    b.onclick = () => { try { localStorage.setItem('festive', isOff ? 'on' : 'off'); } catch {} location.reload(); };
    slot.append(b);
  }

  // a short shower of confetti, once per visit
  function burst(cols) {
    const c = document.createElement('canvas'); c.className = 'festive-snow fx'; c.setAttribute('aria-hidden', 'true'); c.style.zIndex = 40; document.body.append(c);
    const g = c.getContext('2d'), r = devicePixelRatio || 1, w = innerWidth, h = innerHeight; c.width = w * r; c.height = h * r; g.setTransform(r, 0, 0, r, 0, 0);
    const bits = Array.from({ length: 130 }, () => ({ x: w / 2 + (Math.random() - .5) * w * .3, y: h * .25, vx: (Math.random() - .5) * 900, vy: -200 - Math.random() * 600, s: 4 + Math.random() * 5, a: Math.random() * 6, va: (Math.random() - .5) * 12, c: cols[Math.floor(Math.random() * cols.length)] }));
    let last = performance.now(), t0 = last;
    const tick = t => {
      const dt = Math.min(.05, (t - last) / 1000); last = t; g.clearRect(0, 0, w, h);
      for (const b of bits) { b.vy += 900 * dt; b.vx *= .99; b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.va * dt; g.save(); g.translate(b.x, b.y); g.rotate(b.a); g.fillStyle = b.c; g.globalAlpha = Math.max(0, 1 - (t - t0) / 3800); g.fillRect(-b.s / 2, -b.s / 4, b.s, b.s / 2); g.restore(); }
      if (t - t0 < 3800) requestAnimationFrame(tick); else c.remove();
    };
    requestAnimationFrame(tick);
  }

  // Fireworks: a rocket climbs, bursts into sparks that fall and fade, every second or so. No trails, so it stays light.
  function fireworks(c) {
    const g = c.getContext('2d'); let w = 0, h = 0, last = 0, next = 0;
    const cols = [GOLD, '#ff5c8a', '#3d8bff', '#22c37a', '#ffffff', '#b28cff', '#ff8a00'];
    const size = () => { const r = devicePixelRatio || 1; w = innerWidth; h = innerHeight; c.width = w * r; c.height = h * r; g.setTransform(r, 0, 0, r, 0, 0); };
    size(); addEventListener('resize', size);
    const rockets = [], sparks = [];
    const launch = () => { const x = w * (.12 + Math.random() * .76), top = h * (.12 + Math.random() * .3); rockets.push({ x, y: h + 10, ty: top, v: 520 + Math.random() * 160, col: cols[Math.floor(Math.random() * cols.length)] }); };
    const explode = r => {
      const n = 44, col2 = cols[Math.floor(Math.random() * cols.length)];
      for (let i = 0; i < n; i++) { const a = i / n * 6.283 + Math.random() * .2, sp = 90 + Math.random() * 150; sparks.push({ x: r.x, y: r.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0, ttl: 1.1 + Math.random() * .7, col: i % 3 ? r.col : col2 }); }
    };
    const frame = t => {
      requestAnimationFrame(frame);
      if (document.hidden) { last = t; return; }
      const dt = Math.min(.05, (t - last) / 1000 || 0); last = t;
      if (t > next) { launch(); next = t + 900 + Math.random() * 900; }
      g.clearRect(0, 0, w, h);
      for (let i = rockets.length - 1; i >= 0; i--) {
        const r = rockets[i]; r.y -= r.v * dt; r.v *= .99;
        g.globalAlpha = 1; g.fillStyle = r.col; g.fillRect(r.x - 1, r.y, 2, 8);
        if (r.y <= r.ty) { explode(r); rockets.splice(i, 1); }
      }
      for (let i = sparks.length - 1; i >= 0; i--) {
        const p = sparks[i]; p.life += dt; if (p.life > p.ttl) { sparks.splice(i, 1); continue; }
        p.vy += 140 * dt; p.vx *= .985; p.x += p.vx * dt; p.y += p.vy * dt;
        g.globalAlpha = Math.max(0, 1 - p.life / p.ttl); g.fillStyle = p.col; g.beginPath(); g.arc(p.x, p.y, 2.2, 0, 6.283); g.fill();
      }
    };
    requestAnimationFrame(frame);
  }

  function start() {
    const root = document.documentElement, L = theme.lights;
    root.classList.add('festive'); root.dataset.festive = id;
    root.style.setProperty('--f-bg', theme.bg); root.style.setProperty('--f-ink', theme.ink);
    L.forEach((c, i) => root.style.setProperty('--f-l' + (i + 1), c));
    if (theme.badge) root.style.setProperty('--f-badge', `"${theme.badge}"`);
    addButton(false);
    const bar = document.createElement('div'); bar.className = 'festive-greet';
    bar.append(document.createTextNode(typeof theme.msg === 'function' ? theme.msg(year) : theme.msg));
    const x = document.createElement('button'); x.className = 'link'; x.textContent = '✕'; x.setAttribute('aria-label', 'Close'); x.onclick = () => bar.remove();
    bar.append(x);
    document.body.insertBefore(bar, document.getElementById('app'));
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (theme.confetti && !calm && !sessionStorage.getItem('fx-' + id)) { try { sessionStorage.setItem('fx-' + id, '1'); } catch {} burst(theme.confetti); }
    if (calm || !theme.fall) return; // no falling decorations for those who ask for less motion
    const c = document.createElement('canvas'); c.className = 'festive-snow'; c.setAttribute('aria-hidden', 'true'); document.body.append(c);
    if (theme.fall === 'fireworks') return fireworks(c);
    const g = c.getContext('2d'); let w = 0, h = 0, flakes = [], last = 0, ink = '#fff', checked = -9999;
    const snow = theme.fall === 'snow', glyph = !snow && theme.fall;
    // white flakes on a dark page, soft blue ones on a light page
    const dark = () => { const t = document.documentElement.dataset.theme; return t ? t === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches; };
    const size = () => { const r = devicePixelRatio || 1; w = innerWidth; h = innerHeight; c.width = w * r; c.height = h * r; g.setTransform(r, 0, 0, r, 0, 0); };
    size(); addEventListener('resize', size);
    const N = w < 600 ? 28 : 50;
    for (let i = 0; i < N; i++) flakes.push({ x: Math.random() * w, y: Math.random() * h, r: snow ? 4 + Math.random() * 6 : 8 + Math.random() * 8, rot: Math.random() * 6.28, spin: (Math.random() - .5) * 1.2, v: 18 + Math.random() * 32, s: Math.random() * 6.28, a: .5 + Math.random() * .45, col: glyph ? glyph.cols[i % glyph.cols.length] : '' });
    const frame = t => {
      requestAnimationFrame(frame);
      if (document.hidden) { last = t; return; }
      const dt = Math.min(.05, (t - last) / 1000 || 0); last = t;
      if (t - checked > 1000) { checked = t; ink = dark() ? '#fff' : '#8aa4e6'; }
      g.clearRect(0, 0, w, h);
      for (const f of flakes) {
        f.y += f.v * dt; f.s += dt; f.x += Math.sin(f.s) * 12 * dt; f.rot += f.spin * dt;
        if (f.y > h + 12) { f.y = -12; f.x = Math.random() * w; }
        g.globalAlpha = f.a; g.save(); g.translate(f.x, f.y); g.rotate(f.rot);
        if (glyph) { g.font = `${f.r}px system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = f.col; g.fillText(glyph.glyph, 0, 0); g.restore(); continue; }
        // a six-armed snowflake, each arm with two small branches
        g.strokeStyle = ink; g.lineWidth = Math.max(1, f.r / 5); g.lineCap = 'round'; g.beginPath();
        for (let k = 0; k < 6; k++) {
          g.rotate(Math.PI / 3); g.moveTo(0, 0); g.lineTo(f.r, 0);
          g.moveTo(f.r * .55, 0); g.lineTo(f.r * .8, f.r * .25); g.moveTo(f.r * .55, 0); g.lineTo(f.r * .8, -f.r * .25);
        }
        g.stroke(); g.restore();
      }
    };
    requestAnimationFrame(frame);
  }
})();
