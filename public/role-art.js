// Original role and loyalty cards for Secret Hitler and Avalon, drawn here as SVG.
// They travel with the page, so showing your role never fetches a picture that would give it away.
// Within a game every card uses the same colours and frame, so a glance across the table tells nothing.
const ROLE_ART = (() => {
  const INK = '#141022', CREAM = '#f3ead6', GOLD = '#dfae4c', SHADE = '#b9ab92';
  const el = (tag, at) => `<${tag} ${Object.entries(at).map(([k, v]) => `${k}="${v}"`).join(' ')}/>`;
  const path = (d, fill = 'none', more = {}) => el('path', { d, fill, ...more });
  const line = (d, colour, width = 4) => path(d, 'none', { stroke: colour, 'stroke-width': width, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
  const circle = (cx, cy, r, fill, more = {}) => el('circle', { cx, cy, r, fill, ...more });
  const oval = (cx, cy, rx, ry, fill, more = {}) => el('ellipse', { cx, cy, rx, ry, fill, ...more });
  const star = (x, y, r, fill = GOLD) => path(`M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}Z`, fill);
  const both = shape => shape + `<g transform="matrix(-1 0 0 1 200 0)">${shape}</g>`; // faces and crests are mirrored

  // ---------- Secret Hitler: a night-time political menagerie ----------
  const liberal = () => // an owl keeping watch with a lantern
    both(path('M62 66L58 40L84 58Z', CREAM)) + path('M100 52C56 52 48 96 50 136C52 184 72 214 100 214S148 184 150 136C152 96 144 52 100 52Z', CREAM)
    + both(circle(78, 100, 24, INK) + circle(78, 100, 18, GOLD) + circle(79, 101, 8, INK) + circle(83, 96, 3, CREAM))
    + path('M92 118L108 118L100 136Z', GOLD)
    + both(path('M52 128C40 160 52 192 76 202C66 178 64 152 70 134Z', SHADE))
    + [150, 166, 182].map((y, i) => line(`M${84 + i * 3} ${y}q8 8 16 0q8 8 ${16 - i * 6} 0`, SHADE, 3)).join('')
    + line('M34 214H166', GOLD, 5) + both(line('M82 208v10', GOLD, 5))
    + line('M156 132v18', GOLD, 3) + path('M143 150H169L166 184H146Z', GOLD) + oval(156, 167, 6, 11, CREAM) + line('M142 150h28M145 186h22', CREAM, 3);
  const fascist = () => // a fox in a collar and tie, holding a smiling mask
    both(path('M52 92L46 32L90 64Z', CREAM) + path('M58 76L55 48L76 63Z', INK))
    + path('M100 52C68 52 52 72 48 100L30 126L62 130C74 150 88 168 100 172C112 168 126 150 138 130L170 126L152 100C148 72 132 52 100 52Z', CREAM)
    + both(path('M66 98Q80 90 90 104Q76 108 66 98Z', INK) + line('M62 86L90 94', INK, 4))
    + path('M70 122Q100 112 130 122C118 144 108 160 100 164C92 160 82 144 70 122Z', SHADE)
    + oval(100, 156, 10, 7, INK) + line('M86 140q14 10 28 -2', INK, 3)
    + path('M58 218C60 188 78 176 100 176S140 188 142 218Z', SHADE) + path('M82 178L100 192L118 178L112 218H88Z', CREAM) + path('M94 192h12l4 26h-20Z', GOLD)
    + `<g transform="rotate(14 156 190)">${oval(156, 190, 22, 26, GOLD) + path('M145 184q5-7 11 0M160 184q5-7 11 0', 'none', { stroke: INK, 'stroke-width': 3 }) + line('M145 198q11 12 23 0', INK, 3)}</g>`;
  const hitler = () => // a wolf wearing a sheep's fleece
    [[56, 92, 24], [66, 62, 24], [94, 48, 26], [124, 54, 24], [142, 78, 24], [150, 112, 22], [146, 144, 20], [50, 124, 22], [54, 154, 20], [66, 180, 22], [134, 178, 22], [100, 196, 26]]
      .map(([x, y, r]) => circle(x, y, r, CREAM, { stroke: SHADE, 'stroke-width': 3 })).join('')
    + oval(100, 122, 50, 66, CREAM) + both(oval(36, 100, 20, 10, CREAM, { stroke: SHADE, 'stroke-width': 3, transform: 'rotate(24 36 100)' }))
    + both(path('M66 96L62 62L88 84Z', SHADE))
    + path('M100 78C76 78 62 96 62 118L58 130L72 134C78 156 90 178 100 182C110 178 122 156 128 134L142 130L138 118C138 96 124 78 100 78Z', INK)
    + both(path('M70 112Q86 106 92 124Q74 124 70 112Z', GOLD) + circle(84, 118, 3, INK))
    + oval(100, 156, 11, 8, SHADE) + line('M82 168q18 12 36 0', CREAM, 3) + both(path('M85 170l3 9l4 -7Z', CREAM));
  const partyLiberal = () => // a dove with an olive branch
    circle(100, 128, 66, 'none', { stroke: GOLD, 'stroke-width': 5 })
    + path('M52 132C72 130 84 120 92 108C84 82 96 60 122 50C116 68 122 82 132 90C142 84 156 86 160 96L172 102L158 108C154 134 134 152 108 152C92 160 74 168 54 168L70 150Z', CREAM)
    + circle(148, 97, 3.5, INK) + line('M108 92q10 18 28 22M104 108q10 12 24 14', SHADE, 3)
    + line('M166 106q-6 26 -30 44', GOLD, 4) + [[166, 124, 30], [150, 128, -40], [155, 143, 40], [138, 142, -30]].map(([x, y, a]) => oval(x, y, 11, 5, GOLD, { transform: `rotate(${a} ${x} ${y})` })).join('');
  const partyFascist = () => // a mask on puppet strings
    circle(100, 128, 66, 'none', { stroke: GOLD, 'stroke-width': 5 })
    + line('M70 34L78 90M100 30V74M130 34L122 90', SHADE, 2) + line('M58 36h84', GOLD, 6)
    + path('M58 92Q100 62 142 92C142 138 124 176 100 182C76 176 58 138 58 92Z', CREAM)
    + both(path('M70 108Q82 98 93 112Q82 120 70 108Z', INK) + line('M68 96l24 6', INK, 4))
    + line('M100 118v22l-7 5', SHADE, 4) + line('M80 158q20 -10 40 0', INK, 4);

  // ---------- Avalon: moonlit heraldry ----------
  const merlin = () =>
    path('M100 22C112 54 128 74 134 98H66C74 72 82 44 126 30Z', CREAM) + star(100, 68, 10) + star(88, 88, 6) + star(116, 86, 5)
    + oval(100, 100, 56, 10, GOLD) + path('M70 106h60v24c0 14-14 24-30 24s-30-10-30-24Z', SHADE)
    + both(circle(86, 118, 4, INK) + line('M76 110q10 -7 18 1', CREAM, 5))
    + path('M100 124c-8 0-10 14 0 16c10-2 8-16 0-16Z', GOLD)
    + path('M68 126C60 176 80 214 100 226C120 214 140 176 132 126C124 150 114 142 100 142S76 150 68 126Z', CREAM)
    + line('M84 166q4 24 14 40M116 166q-4 24 -14 40M100 160v34', SHADE, 3) + star(40, 62, 12) + star(162, 140, 9) + star(44, 168, 7);
  const percival = () => // a plumed helm
    path('M104 56C112 18 160 22 172 62C152 46 134 52 126 66C120 56 112 54 104 56Z', GOLD)
    + path('M56 108C56 70 76 52 100 52S144 70 144 108V170L100 196L56 170Z', CREAM)
    + path('M56 108H144V124H56Z', SHADE) + line('M68 116h22M110 116h22', INK, 6) + line('M100 54V194', GOLD, 5)
    + both(line('M70 138v20M80 142v22M90 146v22', INK, 3))
    + path('M44 190L100 218L156 190L160 220H40Z', SHADE) + star(36, 74, 9) + star(168, 130, 7);
  const servant = () => // shield and sword
    line('M100 34V214', CREAM, 10) + line('M74 56h52', GOLD, 9) + circle(100, 30, 8, GOLD)
    + path('M52 82H148V132C148 176 124 200 100 212C76 200 52 176 52 132Z', CREAM)
    + path('M62 92H138V132C138 168 120 188 100 199C80 188 62 168 62 132Z', SHADE)
    + path('M100 106l9 22 24 2-18 16 6 24-21-13-21 13 6-24-18-16 24-2Z', GOLD);
  const assassin = () => // a hood and a raised dagger
    path('M100 40C58 46 46 96 48 134L34 222H166L152 134C154 96 142 46 100 40Z', SHADE)
    + path('M100 62C74 66 66 96 68 122C70 150 86 166 100 172C114 166 130 150 132 122C134 96 126 66 100 62Z', INK)
    + both(path('M76 112Q86 108 94 118Q82 121 76 112Z', GOLD))
    + path('M82 140Q100 134 118 140L100 166Z', SHADE)
    + `<g transform="rotate(24 142 160)">${path('M142 78L153 160H131Z', CREAM) + line('M142 90v66', SHADE, 2) + line('M122 164h40', GOLD, 8) + line('M142 168v26', GOLD, 9) + circle(142, 200, 7, GOLD)}</g>`
    + circle(134, 186, 11, CREAM);
  const morgana = () => // a sorceress under a crescent moon
    path('M100 60C56 60 46 108 50 148C52 180 34 196 28 222H172C166 196 148 180 150 148C154 108 144 60 100 60Z', INK, { stroke: SHADE, 'stroke-width': 4 })
    + path('M72 104C72 84 84 76 100 76S128 84 128 104C128 136 114 160 100 160S72 136 72 104Z', CREAM)
    + path('M70 108C72 76 116 70 132 112C112 108 98 96 94 86C90 98 80 106 70 108Z', INK)
    + both(path('M80 118q8 -6 15 1q-8 6 -15 -1Z', INK) + line('M78 112q8 -7 17 -2', INK, 2)) + line('M90 140q10 7 20 0', GOLD, 5)
    + path('M100 20C72 22 62 54 80 68C80 46 92 34 112 34C108 26 106 21 100 20Z', GOLD)
    + line('M60 170q40 30 80 0', GOLD, 3) + circle(100, 190, 9, GOLD) + star(40, 66, 10) + star(162, 82, 12) + star(152, 38, 6);
  const mordred = () => // a spiked crown over a closed helm
    path('M54 92L46 34L76 66L100 24L124 66L154 34L146 92Z', GOLD) + circle(76, 80, 5, INK) + circle(100, 76, 6, INK) + circle(124, 80, 5, INK)
    + path('M58 94H142L136 166L100 202L64 166Z', SHADE) + path('M66 112L100 126L134 112L130 126L106 136V184L100 190L94 184V136L70 126Z', INK)
    + both(path('M74 120L92 128L76 128Z', CREAM))
    + both(path('M58 150L24 134L38 176L20 192L70 214L72 182Z', CREAM))
    + path('M70 216L100 202L130 216L126 226H74Z', CREAM);
  const oberon = () => // a lone antlered king of the woods
    both(line('M78 84C56 70 50 48 52 26M60 62L34 52M52 44L34 26M68 76L40 86', CREAM, 7))
    + path('M100 70C76 70 68 90 70 112C72 146 88 178 100 190C112 178 128 146 130 112C132 90 124 70 100 70Z', CREAM)
    + both(path('M76 108Q88 100 95 116Q82 118 76 108Z', INK) + path('M70 100L42 108L68 120Z', SHADE))
    + line('M100 112v34', SHADE, 4) + line('M90 162q10 -5 20 0', INK, 3)
    + both(path('M70 140C46 156 44 190 30 214C62 206 82 190 90 176C76 170 70 156 70 140Z', SHADE))
    + path('M100 78l7 10-7 10-7-10Z', GOLD) + circle(100, 212, 8, GOLD) + star(164, 160, 8) + star(34, 130, 6);
  const minion = () => // a raven that carries messages for Mordred
    path('M58 98C58 66 82 50 106 54C130 58 140 78 140 94L180 108L140 118C142 130 150 150 150 172L168 214L128 198L108 212C76 204 52 176 50 144C48 124 52 108 58 98Z', SHADE)
    + path('M140 94L180 108L140 118L128 106Z', GOLD) + line('M130 107h46', INK, 2)
    + circle(112, 90, 11, CREAM) + circle(115, 91, 5, INK)
    + path('M60 128C90 128 124 152 134 192C100 190 68 170 60 128Z', INK) + line('M76 140q26 14 40 40M70 154q14 16 32 24', SHADE, 3)
    + line('M90 206v14M112 208v12M78 222h76', GOLD, 5) + path('M146 132h28v20h-28Z', CREAM) + line('M146 132l14 11 14 -11', INK, 2);
  const good = () => // a bright chalice
    [-60, -30, 0, 30, 60].map(a => line(`M100 ${44}v18`, GOLD, 5).replace('/>', ` transform="rotate(${a} 100 108)"/>`)).join('')
    + path('M58 88H142C142 126 124 148 108 152V184H132L138 200H62L68 184H92V152C76 148 58 126 58 88Z', CREAM)
    + oval(100, 88, 42, 8, SHADE) + circle(100, 118, 10, GOLD) + line('M82 192h36', GOLD, 4);
  const evil = () => // a broken blade wound with thorns
    path('M90 26L100 14L110 26V92L98 104L104 112L90 122Z', CREAM) + path('M110 106L98 120L104 126L90 136V176H110Z', CREAM)
    + line('M64 178h72', GOLD, 10) + line('M100 182v30', GOLD, 12) + circle(100, 218, 9, GOLD)
    + line('M56 60C140 66 156 106 100 118S48 168 142 164', SHADE, 6)
    + line('M82 63l-4 -14M120 72l10 -12M136 96l15 -1M70 128l-15 -3M66 148l-12 10M118 168l5 14', SHADE, 4);

  const HOUSE = { sh: ['#33243f', '#1a1226'], av: ['#1f2f5c', '#0d1430'] };
  const CARDS = {
    'sh-liberal': ['Liberal', liberal], 'sh-fascist': ['Fascist', fascist], 'sh-hitler': ['Hitler', hitler],
    'sh-party-liberal': ['Liberal party', partyLiberal], 'sh-party-fascist': ['Fascist party', partyFascist],
    'av-merlin': ['Merlin', merlin], 'av-percival': ['Percival', percival], 'av-servant': ['Loyal Servant', servant],
    'av-assassin': ['Assassin', assassin], 'av-morgana': ['Morgana', morgana], 'av-mordred': ['Mordred', mordred],
    'av-oberon': ['Oberon', oberon], 'av-minion': ['Minion of Mordred', minion], 'av-good': ['Good', good], 'av-evil': ['Evil', evil],
  };

  const made = {};
  function src(key) {
    if (made[key]) return made[key];
    const [name, draw] = CARDS[key];
    const [top, bottom] = HOUSE[key.slice(0, 2)];
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="560" viewBox="0 0 200 280">'
      + `<defs><linearGradient id="b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${top}"/><stop offset="1" stop-color="${bottom}"/></linearGradient></defs>`
      + el('rect', { width: 200, height: 280, rx: 16, fill: 'url(#b)' })
      + el('rect', { x: 8, y: 8, width: 184, height: 264, rx: 10, fill: 'none', stroke: GOLD, 'stroke-width': 2.5 })
      + circle(100, 120, 84, CREAM, { opacity: .07 }) + draw()
      + line('M30 234H170', GOLD, 1.5)
      + `<text x="100" y="257" text-anchor="middle" font-family="Georgia, serif" font-weight="bold" font-size="${name.length > 13 ? 15 : 19}" fill="${CREAM}">${name}</text></svg>`;
    return (made[key] = 'data:image/svg+xml,' + encodeURIComponent(svg));
  }
  const img = (key, cls = '') => Object.assign(document.createElement('img'), { src: src(key), alt: CARDS[key][0] + ' card', className: 'role-card ' + cls });
  return { keys: Object.keys(CARDS), src, img };
})();
