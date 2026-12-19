// A temporary year-end touch: soft snow, a hat on the logo, a string of lights and a short greeting.
// It switches itself on from 15 December to 3 January, with a New Year's Eve greeting on the 31st and a New Year greeting from
// 1 to 3 January, each with a burst of confetti on the first visit (add ?festive=1 to the address to preview it, ?festive=nye or
// ?festive=ny for the two greetings, ?festive=0 to hide it),
// and anyone can turn it off with the snowflake button; that choice is remembered on their phone. To remove it for good,
// delete this file, festive.css and the two lines in index.html.
(() => {
  const q = new URLSearchParams(location.search).get('festive');
  const now = new Date(), m = now.getMonth(), d = now.getDate();
  const season = (m === 11 && d >= 15) || (m === 0 && d <= 3), nye = (m === 11 && d === 31) || q === 'nye', ny = (m === 0 && d <= 3) || q === 'ny';
  const year = m === 0 ? now.getFullYear() : now.getFullYear() + 1;
  let off = false; try { off = localStorage.getItem('festive') === 'off'; } catch {}
  if (q === '0' || (!season && q !== '1')) return;
  if (off && q !== '1') { addButton(true); return; }
  start();

  function addButton(isOff) {
    const slot = document.querySelector('.top-right'); if (!slot || document.getElementById('festive-btn')) return;
    const b = document.createElement('button');
    b.id = 'festive-btn'; b.className = 'link'; b.textContent = '❄️'; b.title = isOff ? 'Turn on the festive touch' : 'Turn off the festive touch'; b.setAttribute('aria-label', b.title);
    b.setAttribute('aria-pressed', String(!isOff));
    b.onclick = () => { try { localStorage.setItem('festive', isOff ? 'on' : 'off'); } catch {} location.reload(); };
    slot.append(b);
  }

  // a short shower of gold, pink and blue confetti, once per visit
  function burst() {
    const c = document.createElement('canvas'); c.className = 'festive-snow fx'; c.setAttribute('aria-hidden', 'true'); c.style.zIndex = 40; document.body.append(c);
    const g = c.getContext('2d'), r = devicePixelRatio || 1, w = innerWidth, h = innerHeight; c.width = w * r; c.height = h * r; g.setTransform(r, 0, 0, r, 0, 0);
    const cols = ['#ffd24a', '#ff5c8a', '#3d8bff', '#22c37a', '#ffffff', '#b28cff'];
    const bits = Array.from({ length: 130 }, () => ({ x: w / 2 + (Math.random() - .5) * w * .3, y: h * .25, vx: (Math.random() - .5) * 900, vy: -200 - Math.random() * 600, s: 4 + Math.random() * 5, a: Math.random() * 6, va: (Math.random() - .5) * 12, c: cols[Math.floor(Math.random() * cols.length)] }));
    let last = performance.now(), t0 = last;
    const tick = t => {
      const dt = Math.min(.05, (t - last) / 1000); last = t; g.clearRect(0, 0, w, h);
      for (const b of bits) { b.vy += 900 * dt; b.vx *= .99; b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.va * dt; g.save(); g.translate(b.x, b.y); g.rotate(b.a); g.fillStyle = b.c; g.globalAlpha = Math.max(0, 1 - (t - t0) / 3800); g.fillRect(-b.s / 2, -b.s / 4, b.s, b.s / 2); g.restore(); }
      if (t - t0 < 3800) requestAnimationFrame(tick); else c.remove();
    };
    requestAnimationFrame(tick);
  }

  function start() {
    document.documentElement.classList.add('festive');
    addButton(false);
    const bar = document.createElement('div'); bar.className = 'festive-greet';
    bar.innerHTML = ny ? `🎉 Happy New Year ${year}! Here’s to a year of great game nights.` : nye ? '🎆 Happy New Year’s Eve! One last game night of the year, then cheers to a great new one.' : '🎄 Happy holidays! Gather the family and friends for a game night.';
    if (nye || ny) bar.classList.add('nye');
    const x = document.createElement('button'); x.className = 'link'; x.textContent = '✕'; x.setAttribute('aria-label', 'Close'); x.onclick = () => bar.remove();
    bar.append(x);
    document.body.insertBefore(bar, document.getElementById('app'));
    if ((nye || ny) && !sessionStorage.getItem('nye-fx')) { try { sessionStorage.setItem('nye-fx', '1'); } catch {} if (!matchMedia('(prefers-reduced-motion: reduce)').matches) burst(); }
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return; // no falling snow for those who ask for less motion
    const c = document.createElement('canvas'); c.className = 'festive-snow'; c.setAttribute('aria-hidden', 'true'); document.body.append(c);
    const g = c.getContext('2d'); let w = 0, h = 0, flakes = [], last = 0, ink = '#fff', checked = -9999;
    // white flakes on a dark page, soft blue ones on a light page
    const dark = () => { const t = document.documentElement.dataset.theme; return t ? t === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches; };
    const size = () => { const r = devicePixelRatio || 1; w = innerWidth; h = innerHeight; c.width = w * r; c.height = h * r; g.setTransform(r, 0, 0, r, 0, 0); };
    size(); addEventListener('resize', size);
    const N = w < 600 ? 40 : 70;
    for (let i = 0; i < N; i++) flakes.push({ x: Math.random() * w, y: Math.random() * h, r: 4 + Math.random() * 6, rot: Math.random() * 6.28, spin: (Math.random() - .5) * 1.2, v: 18 + Math.random() * 32, s: Math.random() * 6.28, a: .5 + Math.random() * .45 });
    const frame = t => {
      requestAnimationFrame(frame);
      if (document.hidden) { last = t; return; }
      const dt = Math.min(.05, (t - last) / 1000 || 0); last = t;
      if (t - checked > 1000) { checked = t; ink = dark() ? '#fff' : '#8aa4e6'; }
      g.clearRect(0, 0, w, h);
      for (const f of flakes) {
        f.y += f.v * dt; f.s += dt; f.x += Math.sin(f.s) * 12 * dt; f.rot += f.spin * dt;
        if (f.y > h + 5) { f.y = -5; f.x = Math.random() * w; }
        // a six-armed snowflake, each arm with two small branches
        g.globalAlpha = f.a; g.strokeStyle = ink; g.lineWidth = Math.max(1, f.r / 5); g.lineCap = 'round';
        g.save(); g.translate(f.x, f.y); g.rotate(f.rot); g.beginPath();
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
