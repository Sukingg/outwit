// Splendor artwork, drawn here as inline SVG (original to Outwit; no image files). Shared by the game screen and the
// Cards & pieces page. Every gem is a different SHAPE as well as a different colour, so none relies on colour alone:
// white = diamond, blue = round brilliant, green = step-cut rectangle, red = heart, black = hexagon, gold = star coin.
const SplendorArt = (() => {
  const NS = 'http://www.w3.org/2000/svg';
  const NAME = { w: 'Diamond', u: 'Sapphire', g: 'Emerald', r: 'Ruby', k: 'Onyx', o: 'Gold' };
  const GRAD = { w: ['#ffffff', '#c9dcf7'], u: ['#6aa6ff', '#1b48bd'], g: ['#47dca2', '#08724a'], r: ['#ff7685', '#b01a33'], k: ['#7a748c', '#15131c'], o: ['#ffe680', '#d18f00'] };
  const star = (cx, cy, R, r) => Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + i * Math.PI / 5, d = i % 2 ? r : R; return (cx + d * Math.cos(a)).toFixed(1) + ',' + (cy + d * Math.sin(a)).toFixed(1); }).join(' ');
  const wire = 'fill="none" stroke="#fff" stroke-width=".9" stroke-linejoin="round"';

  // one sprite per page: gem shapes (32 x 32), tier motifs and noble crests (48 x 48 / 32 x 32)
  const SPRITE = `<svg id="sp-sprite" width="0" height="0" style="position:absolute;overflow:hidden" aria-hidden="true"><defs>
${Object.entries(GRAD).map(([k, [a, b]]) => `<linearGradient id="spg-${k}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`).join('')}
<linearGradient id="spg-gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff2b8"/><stop offset="1" stop-color="#d9a21b"/></linearGradient>
</defs>
<symbol id="spgem-w" viewBox="0 0 32 32"><path d="M8 5h16l7 8-15 17L1 13z" fill="url(#spg-w)" stroke="#7283ab" stroke-width="1.3" stroke-linejoin="round"/><path d="M1 13h30M8 5l3 8 5 17 5-17 3-8M11 13l5-8 5 8" fill="none" stroke="#8fa1cb" stroke-width=".9" stroke-linejoin="round"/><path d="M8 5h6l-3 8H1z" fill="#fff" opacity=".65"/></symbol>
<symbol id="spgem-u" viewBox="0 0 32 32"><circle cx="16" cy="16" r="14" fill="url(#spg-u)" stroke="#143a96" stroke-width="1.3"/><circle cx="16" cy="16" r="6.2" ${wire} opacity=".75"/><path d="M16 2v7.8M16 22.2V30M2 16h7.8M22.2 16H30M6.1 6.1l4.4 4.4M21.5 21.5l4.4 4.4M25.9 6.1l-4.4 4.4M10.5 21.5l-4.4 4.4" ${wire} opacity=".55"/><ellipse cx="11" cy="9" rx="5" ry="3" transform="rotate(-35 11 9)" fill="#fff" opacity=".5"/></symbol>
<symbol id="spgem-g" viewBox="0 0 32 32"><path d="M9 2h14l5 5v18l-5 5H9l-5-5V7z" fill="url(#spg-g)" stroke="#05583a" stroke-width="1.3" stroke-linejoin="round"/><path d="M11 6.5h10l3.5 3.5v12L21 25.5H11L7.5 22V10z" ${wire} opacity=".7"/><path d="M13.5 11h5l2 2v6l-2 2h-5l-2-2v-6z" ${wire} opacity=".6"/><path d="M9 2h6L4 13V7z" fill="#fff" opacity=".5"/></symbol>
<symbol id="spgem-r" viewBox="0 0 32 32"><path d="M16 29C4 20 1.5 13 5.5 8.2 9.2 3.8 14.6 5.6 16 9.6 17.4 5.6 22.8 3.8 26.5 8.2 30.5 13 28 20 16 29z" fill="url(#spg-r)" stroke="#8a1226" stroke-width="1.3" stroke-linejoin="round"/><path d="M6 9l5 4.4 5-3.4 5 3.4 5-4.4M11 13.4L16 28.5M21 13.4L16 28.5M11 13.4l5 3.2 5-3.2" ${wire} opacity=".6"/><ellipse cx="9.5" cy="9" rx="3.4" ry="2" transform="rotate(-40 9.5 9)" fill="#fff" opacity=".55"/></symbol>
<symbol id="spgem-k" viewBox="0 0 32 32"><path d="M9 4h14l8 12-8 12H9L1 16z" fill="url(#spg-k)" stroke="#0a0910" stroke-width="1.3" stroke-linejoin="round"/><path d="M11.5 9h9l5 7-5 7h-9l-5-7z" ${wire} opacity=".5"/><path d="M9 4h8L7 16H1z" fill="#fff" opacity=".28"/></symbol>
<symbol id="spgem-o" viewBox="0 0 32 32"><circle cx="16" cy="16" r="14" fill="url(#spg-o)" stroke="#9a6a00" stroke-width="1.3"/><circle cx="16" cy="16" r="10.8" fill="none" stroke="#a87300" stroke-width="1" stroke-dasharray="1.6 1.6" opacity=".8"/><polygon points="${star(16, 16.6, 8.6, 3.6)}" fill="#fff4bd" stroke="#a87300" stroke-width="1" stroke-linejoin="round"/><ellipse cx="10.5" cy="8.5" rx="4.4" ry="2.4" transform="rotate(-35 10.5 8.5)" fill="#fff" opacity=".5"/></symbol>
<symbol id="spm-0" viewBox="0 0 48 48"><path d="M6 44C8 28 20 16 42 8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M13 35c-6-1-9-5-9-9 5 0 9 3 9 9zM19 28c-1-6 2-10 7-12 1 6-2 10-7 12zM27 21c0-6 4-9 9-9 0 5-3 8-9 9zM9 40c4-1 8 0 10 3-4 2-8 1-10-3z" fill="currentColor" opacity=".8"/></symbol>
<symbol id="spm-1" viewBox="0 0 48 48"><g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 44c0-12 8-14 12-10s-2 9-6 6M16 34c4-8 12-8 14-14s-4-9-8-6M30 20c4-2 8 0 10-6M26 44c0-6 5-7 8-5s0 6-3 4M36 40c3-3 6-2 8-6"/></g><circle cx="42" cy="12" r="2.5" fill="currentColor"/><circle cx="22" cy="14" r="2" fill="currentColor"/></symbol>
<symbol id="spm-2" viewBox="0 0 48 48"><path d="M5 38l3-20 9 10 7-14 7 14 9-10 3 20z" fill="currentColor" opacity=".35" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M5 43h38" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/><circle cx="8" cy="17" r="2.4" fill="currentColor"/><circle cx="24" cy="12" r="2.6" fill="currentColor"/><circle cx="40" cy="17" r="2.4" fill="currentColor"/></symbol>
<symbol id="spc-0" viewBox="0 0 32 32"><path d="M6 4h20v13c0 6-5 9-10 12C11 26 6 23 6 17z" fill="#c1272d" stroke="#6d1217" stroke-width="1.5" stroke-linejoin="round"/><path d="M16 4v25M6 14h20" stroke="#ffe08a" stroke-width="2"/></symbol>
<symbol id="spc-1" viewBox="0 0 32 32"><path d="M3 25l2-14 7 7 4-10 4 10 7-7 2 14z" fill="#ffd25c" stroke="#8a5a00" stroke-width="1.5" stroke-linejoin="round"/><path d="M3 29h26" stroke="#8a5a00" stroke-width="2.4" stroke-linecap="round"/><circle cx="5" cy="10" r="2" fill="#c1272d"/><circle cx="16" cy="7" r="2.2" fill="#2f6fe4"/><circle cx="27" cy="10" r="2" fill="#c1272d"/></symbol>
<symbol id="spc-2" viewBox="0 0 32 32"><path d="M5 29V12h4v3h3v-3h3v3h3v-3h4v3h3v-3h3v17z" transform="translate(-1.5 -3)" fill="#a8a2b8" stroke="#4a4560" stroke-width="1.5" stroke-linejoin="round"/><path d="M13 29v-8a3 3 0 0 1 6 0v8z" transform="translate(-1.5 -3)" fill="#4a4560"/><path d="M15 2v7l7-2.5z" fill="#c1272d" stroke="#6d1217" stroke-width="1"/><path d="M15 2v10" stroke="#4a4560" stroke-width="1.5"/></symbol>
<symbol id="spc-3" viewBox="0 0 32 32"><circle cx="16" cy="16" r="12" fill="none" stroke="#2c8a54" stroke-width="2.4" stroke-dasharray="4 2.4"/><polygon points="${star(16, 16.5, 8, 3.4)}" fill="#ffd25c" stroke="#8a5a00" stroke-width="1.4" stroke-linejoin="round"/></symbol>
</svg>`;
  const ensure = () => { if (!document.getElementById('sp-sprite')) document.body.insertAdjacentHTML('afterbegin', SPRITE); };

  const mk = (tag, cls, attrs, ...kids) => {
    if (attrs && (attrs.nodeType || typeof attrs !== 'object' || Array.isArray(attrs))) { kids.unshift(attrs); attrs = null; } // attrs is optional
    const e = document.createElement(tag); if (cls) e.className = cls;
    for (const [k, v] of Object.entries(attrs || {})) { if (k.startsWith('on')) e[k] = v; else e.setAttribute(k, v); }
    for (const k of kids.flat()) if (k != null) e.append(k.nodeType ? k : document.createTextNode(String(k)));
    return e;
  };
  const svg = (id, cls) => { const s = document.createElementNS(NS, 'svg'), u = document.createElementNS(NS, 'use'); s.setAttribute('class', cls); s.setAttribute('aria-hidden', 'true'); u.setAttribute('href', '#' + id); s.append(u); return s; };

  // a gem or token; `n` is the number on it ('' for none)
  const gem = (g, n, attrs = {}) => {
    ensure();
    const { onclick, class: extra = '' } = attrs;
    const e = mk(onclick ? 'button' : 'span', 'gem ' + g + extra, { title: NAME[g], 'aria-label': `${NAME[g]} ${n}`.trim(), ...(onclick ? { onclick } : {}) });
    e.append(svg('spgem-' + g, 'gem-art'));
    if (n !== '' && n != null) e.append(mk('span', 'n', String(n)));
    return e;
  };
  const costs = cost => mk('span', 'sp-cost', Object.entries(cost).map(([g, n]) => gem(g, n)));
  const motif = tier => svg('spm-' + tier, 'sp-motif');
  const marks = n => mk('span', 'sp-marks', Array.from({ length: n }, () => svg('spgem-w', 'sp-mark')));

  // a development card: tinted face, points top left, gem bonus top right, cost chips bottom left, a motif per level
  const card = (c, o = {}) => {
    ensure();
    const e = mk(o.tag || 'div', `sp-card c-${c.gem} t${c.tier}` + (o.on ? ' on' : '') + (o.can ? ' can' : ''),
      { 'aria-label': `Level ${c.tier + 1} card, ${c.points || 'no'} points, gives ${NAME[c.gem]}` });
    e.append(motif(c.tier), mk('span', 'sp-top', mk('b', null, null, c.points || ''), gem(c.gem, '')), costs(c.cost), mk('i', 'sp-shine'));
    return e;
  };
  // the back of a card (a deck, or a reserved card you can't see)
  const back = (tier, cls = 'sp-card', text) => { ensure(); return mk('div', `${cls} back t${tier}`, { 'aria-label': `Level ${tier + 1} card, face down` }, marks(tier + 1), text ? mk('small', null, null, text) : null); };
  // a noble: parchment with a crest, 3 points, and the cards it asks for
  const noble = n => {
    ensure();
    const k = Object.entries(n).map(([g, v]) => g + v).join(''), crest = [...k].reduce((s, ch) => s + ch.charCodeAt(0), 0) % 4;
    return mk('div', 'sp-noble', { 'aria-label': 'Noble, 3 points' }, mk('span', 'sp-top', mk('b', null, null, '3'), svg('spc-' + crest, 'sp-crest')), costs(n), mk('i', 'sp-shine'));
  };
  return { gem, costs, card, back, noble, marks, NAME };
})();
