// Admin's gallery of what every game is played with, drawn with the same styles the games use.
const $ = id => document.getElementById(id);
function h(tag, cls, ...kids) {
  const e = document.createElement(tag); if (cls) e.className = cls;
  e.append(...kids.flat(Infinity).filter(k => k != null && k !== ''));
  return e;
}
const img = (src, alt) => Object.assign(document.createElement('img'), { src, alt, loading: 'lazy' });
const dixit = n => `/dixit/${n}.jpg?v=2`; // same address the game uses
function zoom(src) {
  const z = h('div', 'zoom', img(src, '')); z.onclick = () => z.remove();
  document.body.append(z);
}
const times = (card, count) => (count ? h('div', 'times', card, '×' + count) : card);
const pcard = (r, s) => h('div', 'pcard' + (s === '♥' || s === '♦' ? ' red' : '') + (r < 0 ? ' neg' : ''), h('span', 'rk', r < 0 ? '−1' : String(r)), s ? h('span', 'st', s) : null);

const DRAW = {
  blocks: items => h('div', 'row', items.map(b => h('div', 'te-block ' + BLOCK.kind(b), BLOCK.text(b)))),
  flags: items => h('div', 'fm-gallery', items.map(f => h('figure', 'fm-named', h('span', 'fm-flag', img('/flags/' + f.code + '.svg', f.name)), h('figcaption', null, f.name)))),
  patterns: items => h('div', 'fm-gallery pm', items.map(code => h('figure', 'fm-named', (() => { const s = h('span', 'fm-flag fm-pat'); s.innerHTML = PatternArt.svg(code); return s; })()))),
  tiles: items => h('div', 'row', items.map(t => times(h('div', 'bg-tile', t.letter), t.count))),
  ncard: items => h('div', 'row', items.map(c => h('div', 'ncard', String(c.n)))),
  pcard: items => h('div', 'row', items.map(c => times(pcard(c.r), c.count))),
  suits: suits => suits.map(cards => h('div', 'row', cards.map(c => pcard(c.r, c.s)))),
  words: items => h('div', 'words', items.map(w => h('span', null, w))),
  keys: items => h('div', 'row', items.map(k => h('div', 'key', k))),
  art: items => h('div', 'row art', items.map(c => {
    const card = ROLE_ART.img(c.art);
    card.onclick = () => zoom(card.src);
    return h('figure', null, card, c.text ? h('figcaption', null, c.text) : null);
  })),
  roles: items => h('div', 'row', items.map(r => times(h('div', 'role ' + r.side, h('b', null, r.name), r.text ? h('small', null, r.text) : null), r.count))),
  table: rows => h('div', 'scroll', h('table', null, rows.map((row, i) => h('tr', null, row.map(c => h(i ? 'td' : 'th', null, String(c))))))),
  sushi: items => h('div', 'row', items.map(({ card, count }) => times(h('button', 'sg-card', h('span', 'sg-pic', SUSHI[card][0]), h('b', null, SUSHI[card][1]), h('small', null, SUSHI[card][2])), count))),
  gems: items => h('div', 'row', items.map(c => SplendorArt.card(c))),
  nobles: items => h('div', 'row', items.map(n => SplendorArt.noble(n))),
  scout: items => h('div', 'row', items.map(c => h('div', 'sc-card', h('b', null, String(c[0])), h('small', null, String(c[1]))))),
  images: items => h('div', 'pics', items.map(n => {
    const b = h('button', null, img(dixit(n), 'Card ' + n), h('em', null, String(n)));
    b.onclick = () => zoom(dixit(n));
    return b;
  })),
};

function section(game) {
  // how it looks mid-game; games without a deck are mostly this
  const play = h('div', 'play', [1, 2].map(i => {
    const p = img(`/guide/${game.id}-${i}.jpg`, `${game.name} in play`);
    p.onerror = () => p.remove(); p.onclick = () => zoom(p.src);
    return p;
  }));
  const blocks = game.groups.map(g => h('div', 'gblock', h('h3', null, g.title), DRAW[g.type](g.items), g.note ? h('p', 'muted small', g.note) : null));
  // several packs: one button per pack so you can flip between them (or see all)
  let picker = null;
  if (blocks.length > 1) {
    const btns = [];
    const show = i => { blocks.forEach((b, j) => { b.hidden = i !== -1 && i !== j; }); btns.forEach((b, j) => b.classList.toggle('on', j - 1 === i)); };
    ['All', ...game.groups.map(g => g.title.replace(/:.*$/, '').replace(/ pack$/, ''))].forEach((t, j) => {
      const b = h('button', 'chip small', t); b.type = 'button'; b.onclick = () => show(j - 1); btns.push(b);
    });
    picker = h('div', 'chips packpick', btns);
    show(0);
  }
  const s = h('section', 'card', h('h2', null, game.name), picker, blocks,
    h('h3', null, game.groups.length ? 'In play' : 'In play (drawn on a board, no cards)'), play);
  s.id = game.id;
  return s;
}

(async () => {
  let key = ''; try { key = localStorage.getItem('adminKey') || ''; } catch {}
  if (!key) { $('msg').textContent = 'Open the admin page and enter the password first.'; return; }
  try {
    const res = await fetch('/api/room', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ op: 'admin', key, gallery: true }) });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error);
    for (const game of data.gallery) {
      $('jump').append(Object.assign(h('a', null, game.name), { href: '#' + game.id }));
      $('out').append(section(game));
    }
    $('msg').textContent = 'Tap a picture to see it bigger.';
  } catch (e) { $('msg').textContent = e.message; }
})();
