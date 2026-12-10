// Player characters: original drawings in SVG. A "look" is {c: character, k: colour}; the body takes the colour.
const LOOKS = (() => {
  const K = '#1b1b1b';
  const eye = (x, y, r = 8) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" stroke="${K}" stroke-width="2.5"/><circle cx="${x + 1.5}" cy="${y + 1}" r="${r * .48}" fill="${K}"/><circle cx="${x + 3}" cy="${y - 1}" r="${r * .17}" fill="#fff"/>`;
  const line = (d, w = 3.5) => `<path d="${d}" fill="none" stroke="${K}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const body = d => `<path class="body" d="${d}" stroke="${K}" stroke-width="3.5" stroke-linejoin="round"/>`;
  const shape = (d, fill) => `<path d="${d}" fill="${fill}" stroke="${K}" stroke-width="3" stroke-linejoin="round"/>`;
  const cheeks = (y = 66) => `<ellipse cx="27" cy="${y}" rx="6" ry="3.5" fill="#ff2d6f" opacity=".35"/><ellipse cx="73" cy="${y}" rx="6" ry="3.5" fill="#ff2d6f" opacity=".35"/>`;
  const CHARACTERS = [
    ['Blip', line('M50 24 V10') + `<circle cx="50" cy="9" r="6" fill="#ffd84d" stroke="${K}" stroke-width="3"/>` + body('M50 22 C78 22 90 42 90 62 C90 84 72 92 50 92 C28 92 10 84 10 62 C10 42 22 22 50 22Z') + eye(37, 52, 10) + eye(63, 52, 10) + line('M40 71 Q50 80 60 71') + cheeks()],
    ['Mochi', body('M14 70 C14 40 30 30 50 30 C70 30 86 40 86 70 C86 88 70 90 50 90 C30 90 14 88 14 70Z') + line('M30 58 Q37 51 44 58') + line('M56 58 Q63 51 70 58') + line('M44 71 Q47 75 50 71 Q53 75 56 71') + cheeks()],
    ['Sprout', shape('M50 26 C40 4 20 8 22 14 C28 28 42 28 50 26Z', '#5fd37a') + shape('M50 26 C58 6 78 8 76 15 C72 28 60 28 50 26Z', '#7ee08f') + body('M50 25 C74 25 84 48 84 66 C84 84 68 92 50 92 C32 92 16 84 16 66 C16 48 26 25 50 25Z') + eye(38, 55) + eye(62, 55) + shape('M42 70 Q50 84 58 70Z', '#7a1f3d') + cheeks()],
    ['Zap', body('M50 8 L60 24 L78 14 L76 34 L94 40 L80 54 L90 72 L72 72 L70 92 L55 82 L42 94 L34 78 L14 82 L22 62 L6 50 L24 42 L18 22 L38 28Z') + eye(39, 50) + eye(62, 50) + line('M30 39 L45 43') + line('M71 39 L56 43') + line('M38 68 L44 63 L50 68 L56 63 L62 68')],
    ['Boo', body('M16 92 V48 C16 24 32 10 50 10 C68 10 84 24 84 48 V92 L73 82 L61 92 L50 82 L39 92 L27 82Z') + eye(38, 45, 9) + eye(63, 45, 9) + `<ellipse cx="50" cy="64" rx="7" ry="9" fill="${K}"/>` + cheeks(60)],
    ['Chomp', body('M12 52 C12 28 30 18 50 18 C70 18 88 28 88 52 V70 C88 86 70 92 50 92 C30 92 12 86 12 70Z') + eye(33, 24, 11) + eye(67, 24, 11) + shape('M24 55 H76 C74 76 64 82 50 82 C36 82 26 76 24 55Z', '#7a1f3d') + shape('M30 55 L36 66 L42 55Z', '#fff') + shape('M58 55 L64 66 L70 55Z', '#fff')],
    ['Pip', line('M42 90 V96 M58 90 V96') + line('M46 20 Q44 8 52 8 M54 20 Q60 10 66 14') + body('M50 18 C74 18 86 38 86 58 C86 80 70 92 50 92 C30 92 14 80 14 58 C14 38 26 18 50 18Z') + eye(35, 44) + eye(65, 44) + shape('M40 56 Q50 50 60 56 L50 70Z', '#ffa826') + line('M16 60 Q28 68 24 78') + line('M84 60 Q72 68 76 78')],
    ['Mono', shape('M24 30 L14 8 L38 22Z', '#fff1c2') + shape('M76 30 L86 8 L62 22Z', '#fff1c2') + body('M50 20 C76 20 88 40 88 60 C88 82 72 92 50 92 C28 92 12 82 12 60 C12 40 24 20 50 20Z') + eye(50, 49, 18) + line('M36 76 Q50 84 64 76') + shape('M42 78 L46 85 L50 80Z', '#fff')],
    ['Nimbus', body('M24 84 C6 84 4 58 22 55 C14 36 36 24 47 36 C52 16 82 20 80 44 C98 42 100 84 76 84Z') + eye(39, 58, 7) + eye(63, 58, 7) + line('M44 72 Q51 77 58 72') + cheeks(68)],
    ['Kit', body('M18 44 L16 10 L40 26 Q50 23 60 26 L84 10 L82 44 C90 56 90 66 86 72 C80 86 66 92 50 92 C34 92 20 86 14 72 C10 66 10 56 18 44Z') + eye(35, 52) + eye(65, 52) + shape('M45 64 H55 L50 70Z', '#ff2d6f') + line('M50 70 Q46 78 40 74 M50 70 Q54 78 60 74', 3) + line('M8 62 L26 66 M8 74 L26 72 M92 62 L74 66 M92 74 L74 72', 2)],
    ['Waffle', body('M26 16 H74 Q86 16 86 28 V78 Q86 90 74 90 H26 Q14 90 14 78 V28 Q14 16 26 16Z') + shape('M30 16 Q44 4 66 10 L72 16Z', '#8a5a2b') + eye(35, 47) + eye(65, 47) + `<g fill="none" stroke="${K}" stroke-width="3.5"><circle cx="35" cy="47" r="13"/><circle cx="65" cy="47" r="13"/></g>` + line('M48 46 H52') + line('M40 73 H60')],
    ['Noodle', body('M50 8 C68 8 74 24 74 44 V76 C74 88 64 94 50 94 C36 94 26 88 26 76 V44 C26 24 32 8 50 8Z') + eye(41, 36, 8) + eye(60, 36, 8) + line('M42 55 Q50 62 58 54') + shape('M50 76 L32 66 V86Z', '#ff5c8a') + shape('M50 76 L68 66 V86Z', '#ff5c8a') + `<circle cx="50" cy="76" r="5" fill="#ffd84d" stroke="${K}" stroke-width="2.5"/>`],
  ];
  const COLOURS = ['#ff5c8a', '#ffb23e', '#ffe14d', '#46c98b', '#35cfd0', '#4ea8ff', '#a779ff', '#ff7a59'];
  return { CHARACTERS, COLOURS };
})();

function avatar(look, cls = '') {
  const l = look || { c: 0, k: 0 };
  const [name, art] = LOOKS.CHARACTERS[l.c] || LOOKS.CHARACTERS[0];
  const el = h('span', { class: 'avatar ' + cls, role: 'img', 'aria-label': name });
  el.innerHTML = `<svg class="char" viewBox="0 0 100 100" aria-hidden="true">${art}</svg>`;
  el.style.setProperty('--me', LOOKS.COLOURS[l.k] || LOOKS.COLOURS[0]);
  return el;
}
