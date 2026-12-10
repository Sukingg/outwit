// Player characters: original drawings in SVG, six to a style. A "look" is {c: character, k: colour}.
// The player's colour fills part of each drawing (class "av-me") and rings it.
// Add new characters at the end of SETS_IN_ORDER: a character's position is how it is saved.
const LOOKS = (() => {
  const K = '#1c1822', C = '#fbf3e4';
  const p = (d, fill = 'none', w = 2.6, stroke = K) => `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const f = (d, fill) => `<path d="${d}" fill="${fill}"/>`;
  const mine = (d, w = 0) => `<path class="av-me" d="${d}" ${w ? `stroke="${K}" stroke-width="${w}" stroke-linejoin="round"` : ''}/>`;
  const o = (x, y, r, fill = K, w = 0) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${w ? `stroke="${K}" stroke-width="${w}"` : ''}/>`;
  const bg = '<rect class="av-me" width="100" height="100"/>';
  const dark = fill => `<rect width="100" height="100" fill="${fill}"/>`;

  // 1. Deadpan doodles: loose ink portraits of people who have seen things
  const lids = (x, y) => p(`M${x - 6} ${y} H${x + 6}`, 'none', 2.8) + p(`M${x - 5} ${y} Q${x} ${y + 8} ${x + 5} ${y}`, '#fff', 2) + o(x + 1, y + 2.5, 2.2);
  const doodles = [
    ['The Skeptic', bg + p('M30 104 V78 Q22 20 52 18 Q80 20 72 78 V104', C) + p('M30 40 Q28 12 54 14 Q78 14 73 36 Q60 22 30 40Z', K) + lids(40, 46) + lids(62, 46) + p('M33 37 L47 40') + p('M56 35 Q63 30 71 35') + p('M52 46 Q50 62 45 66 Q50 70 55 66') + p('M42 80 H60')],
    ['Monsieur', bg + p('M24 104 Q20 24 50 24 Q80 24 76 104', C) + p('M22 34 Q26 8 56 12 Q84 14 76 32 Q50 24 22 34Z', K) + o(57, 11, 3) + o(39, 47, 3) + o(61, 47, 3) + p('M33 40 Q39 36 45 40') + p('M55 40 Q61 36 67 40') + p('M50 46 L46 62 H53') + p('M50 69 Q38 62 28 70 Q22 76 18 68 Q22 86 38 80 Q46 78 50 73 Q54 78 62 80 Q78 86 82 68 Q78 76 72 70 Q62 62 50 69Z', K, 1.5)],
    ['Auntie', bg + p('M22 52 Q8 6 50 4 Q92 6 78 52 Q82 70 70 66 L30 66 Q18 70 22 52Z', K) + p('M28 104 Q30 40 50 34 Q72 40 72 104', C) + p('M30 50 L24 42 Q40 42 46 48 Q46 60 36 59 Q29 58 30 50Z', '#fff') + p('M70 50 L76 42 Q60 42 54 48 Q54 60 64 59 Q71 58 70 50Z', '#fff') + p('M46 49 H54') + o(39, 52, 2.2) + o(61, 52, 2.2) + p('M50 55 Q47 66 52 67') + p('M42 76 Q50 71 58 76 Q50 84 42 76Z', '#d8344f', 2) + o(26, 70, 3.5, '#ffd24a', 2) + o(74, 70, 3.5, '#ffd24a', 2)],
    ['Side-Eye', bg + p('M26 104 Q14 26 52 22 Q86 26 74 104', C) + p('M20 46 Q16 14 52 14 Q92 16 80 52 Q74 24 46 34 Q30 38 20 46Z', K) + o(40, 50, 7, '#fff', 2.4) + o(64, 50, 7, '#fff', 2.4) + o(45, 51, 3) + o(69, 51, 3) + p('M32 39 L47 41') + p('M57 36 Q65 32 74 38') + p('M52 52 L56 66 L50 67') + p('M40 80 Q54 82 64 73')],
    ['No Sleep', bg + p('M28 104 Q18 30 50 26 Q82 30 72 104', C) + p('M24 40 L16 18 L33 26 L36 6 L48 22 L62 4 L66 24 L84 16 L76 42 Q50 24 24 40Z', K) + o(39, 50, 8, '#fff', 2.4) + o(62, 50, 8, '#fff', 2.4) + o(39, 50, 1.8) + o(62, 50, 1.8) + p('M31 62 Q39 67 47 62', 'none', 1.8) + p('M54 62 Q62 67 70 62', 'none', 1.8) + p('M42 80 Q46 76 50 80 Q54 84 58 79')],
    ['The Poet', bg + p('M28 104 Q22 30 50 28 Q80 30 72 104', C) + p('M20 40 Q14 18 46 14 Q84 6 84 28 Q72 38 20 40Z', K) + p('M48 14 L52 6') + lids(40, 48) + lids(61, 48) + p('M50 50 Q56 66 49 66') + p('M43 75 H58') + p('M45 83 Q50 94 56 83Z', K) + p('M24 104 Q50 82 76 104', K)],
  ];

  // 2. Shady suspects: animals who are definitely lying to you
  const suit = (shirt = '#fff') => mine('M10 104 Q14 74 38 72 L62 72 Q86 74 90 104Z', 2.6) + p('M40 72 L50 90 L60 72Z', shirt, 2.2);
  const paper = dark('#e9dfca') + p('M0 30 H100 M0 52 H100 M0 74 H100', 'none', 1, '#c9bc9e');
  const animals = [
    ['Pigeon, CFO', paper + suit() + p('M50 82 L45 104 H55Z', K) + p('M32 74 Q26 22 52 18 Q78 20 70 74 Z', '#9aa3b5') + p('M32 62 Q50 74 70 62 L70 74 H32Z', '#5fae96', 2) + o(40, 38, 7, '#ff9f2e', 2) + o(64, 38, 7, '#ff9f2e', 2) + o(41, 38, 3) + o(63, 38, 3) + p('M32 33 H48 M56 33 H72') + p('M44 46 Q52 42 60 46 L52 62Z', '#4a4553') + p('M45 46 Q52 49 59 46', '#fff', 1.6)],
    ['Dr. Frog', paper + suit() + p('M50 76 L38 70 V84Z M50 76 L62 70 V84Z', '#c0334a', 2) + p('M18 52 Q18 30 34 32 Q50 24 66 32 Q82 30 82 52 Q80 74 50 74 Q20 74 18 52Z', '#7fb46a') + o(34, 30, 12, '#7fb46a', 2.6) + o(66, 30, 12, '#7fb46a', 2.6) + o(34, 30, 7, '#fff', 2) + o(66, 30, 7, '#fff', 2) + p('M29 30 H39 M61 30 H71', 'none', 3.4) + `<circle cx="66" cy="30" r="11" fill="none" stroke="#c99a1d" stroke-width="2.6"/>` + p('M75 37 Q84 56 74 72', 'none', 1.4, '#c99a1d') + p('M28 56 Q50 66 72 56')],
    ['Cat Burglar', paper + mine('M10 104 Q14 74 38 70 H62 Q86 74 90 104Z', 2.6) + p('M36 70 Q50 80 64 70 L64 80 Q50 88 36 80Z', K) + p('M22 46 L20 12 L40 28 Q50 25 60 28 L80 12 L78 46 Q82 72 50 72 Q18 72 22 46Z', '#3d3846') + p('M20 44 Q35 34 50 44 Q65 34 80 44 Q80 60 64 56 Q56 52 50 50 Q44 52 36 56 Q20 60 20 44Z', K) + p('M29 46 Q36 40 43 47 Q36 52 29 46Z', '#e9e15a', 1.6) + p('M57 47 Q64 40 71 46 Q64 52 57 47Z', '#e9e15a', 1.6) + p('M36 44 V50 M64 44 V50', 'none', 2.2) + p('M46 60 H54 L50 64Z', '#f08aa0', 1.6) + p('M50 64 Q46 70 40 66 M50 64 Q56 68 62 62', 'none', 2, C)],
    ['Goat, Retired', paper + mine('M10 104 Q14 74 38 72 H62 Q86 74 90 104Z', 2.6) + p('M50 76 V104 M42 74 L50 84 L58 74') + p('M34 30 Q16 4 6 24 Q16 16 28 38Z', '#c8a86a') + p('M66 30 Q84 4 94 24 Q84 16 72 38Z', '#c8a86a') + p('M30 42 L8 48 L30 56Z M70 42 L92 48 L70 56Z', '#d9d2c3') + p('M30 34 Q50 20 70 34 L62 70 Q50 80 38 70Z', '#f2ece0') + o(40, 44, 6, '#f5c542', 2) + o(60, 44, 6, '#f5c542', 2) + p('M36 44 H44 M56 44 H64', 'none', 3.2) + p('M44 62 Q50 58 56 62 M50 62 V68') + p('M44 74 Q50 98 56 74', '#fff', 2.2)],
    ['Crow & Gold', paper + mine('M8 104 Q12 72 38 70 H62 Q88 72 92 104Z', 2.6) + p('M30 74 Q50 96 70 74', 'none', 3.4, '#e0b030') + o(50, 87, 5, '#e0b030', 2) + p('M26 70 Q16 20 52 16 Q80 18 76 52 L72 72 Z', '#2b2735') + p('M38 18 L34 4 L46 14 L50 2 L56 16', '#2b2735') + o(46, 36, 8, '#fff', 2) + o(48, 36, 3.4) + p('M36 29 L56 33', 'none', 3) + p('M54 44 Q82 40 96 56 Q78 54 74 66 Q66 56 52 56Z', '#8d8797') + p('M54 50 Q74 50 92 55') + o(30, 52, 4, 'none', 0) + `<circle cx="28" cy="55" r="5" fill="none" stroke="#e0b030" stroke-width="2.4"/>`],
    ['Mr. Trout', paper + suit('#fff') + p('M50 80 L46 86 L50 104 L54 86Z', '#2f6fb5', 2) + p('M28 74 Q14 36 40 18 Q66 6 78 34 Q86 52 70 74Z', '#e8927c') + p('M40 18 Q56 -2 70 20', '#c96a58') + o(36, 38, 11, '#fff', 2.6) + o(68, 40, 9, '#fff', 2.6) + o(33, 40, 3.5) + o(71, 41, 3) + p('M42 60 Q52 52 62 60 Q52 70 42 60Z', '#a8423c') + p('M22 50 Q28 54 22 60 M78 52 Q72 56 78 62', 'none', 2)],
  ];

  // 3. Mid-century cut-outs: faces built from bold shapes, like a 1950s poster
  const cuts = [
    ['Half Moon', bg + f('M50 12 A38 38 0 0 0 50 88Z', C) + f('M50 12 A38 38 0 0 1 50 88Z', K) + o(36, 40, 6) + o(64, 40, 6, C) + f('M50 38 L38 62 H50Z', '#e2572b') + f('M34 70 A16 10 0 0 0 66 70Z', '#f2b01e')],
    ['The Arch', bg + f('M20 100 V46 A30 30 0 0 1 80 46 V100Z', K) + f('M20 46 A30 30 0 0 1 50 16 V46Z', '#f2b01e') + o(38, 50, 11, C) + o(41, 52, 5) + f('M56 50 H74 A9 9 0 0 1 56 50Z', C) + f('M48 54 L58 74 H48Z', '#e2572b') + f('M30 82 H70 V88 H30Z', C)],
    ['Split', bg + f('M16 18 H50 V82 H16Z', '#1f5c58') + f('M50 18 A32 32 0 0 1 50 82Z', C) + o(32, 40, 10, C) + o(32, 40, 4) + o(63, 36, 4) + f('M44 40 L50 66 H38Z', '#f2b01e') + f('M30 72 H66 L58 80 H38Z', '#e2572b')],
    ['Big Hat', bg + f('M24 56 A26 30 0 0 0 76 56Z', C) + f('M30 56 H70 V40 H30Z', C) + f('M8 40 H92 V48 H8Z', K) + f('M30 8 H70 V40 H30Z', K) + f('M30 32 H70 V40 H30Z', '#e2572b') + o(40, 56, 4) + o(62, 56, 4) + f('M26 66 Q38 60 50 68 Q62 60 74 66 Q62 80 50 72 Q38 80 26 66Z', K)],
    ['Triangle', bg + f('M50 8 L92 88 H8Z', '#f2b01e') + f('M50 8 L92 88 H50Z', '#e2572b') + o(40, 54, 12, C) + o(62, 54, 8, K) + o(43, 54, 5) + o(62, 54, 3, C) + f('M36 72 H66 A15 12 0 0 1 36 72Z', K) + f('M44 72 H50 V78 H44Z', C)],
    ['Pinwheel', bg + o(50, 50, 36, C) + f('M50 14 A36 36 0 0 1 86 50 H50Z', K) + f('M50 86 A36 36 0 0 1 14 50 H50Z', '#1f5c58') + o(34, 36, 5) + o(66, 36, 5, C) + o(66, 66, 11, '#e2572b') + f('M24 62 H44 A10 10 0 0 1 24 62Z', C)],
  ];

  // 4. Fortune teller: little omens in gold and cream on midnight
  const G = '#e8c46a';
  const night = dark('#1b1838') + [[14, 22], [84, 18], [90, 62], [10, 70], [28, 90], [72, 90]].map(([x, y]) => o(x, y, 1.4, G)).join('');
  const eyeAt = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})">${f('M-20 0 Q0 -17 20 0 Q0 17 -20 0Z', C)}<circle r="9" class="av-me"/><circle r="4" fill="${K}"/><circle cx="3" cy="-3" r="2" fill="#fff"/></g>`;
  const omens = [
    ['The Eye', night + p('M50 14 L86 76 H14Z', 'none', 2.4, G) + eyeAt(50, 54) + [[50, 4, 50, 10], [26, 14, 31, 20], [74, 14, 69, 20], [12, 42, 20, 44], [88, 42, 80, 44]].map(([a, b, c, d]) => p(`M${a} ${b} L${c} ${d}`, 'none', 2.2, G)).join('')],
    ['The Moon', night + mine('M62 12 A40 40 0 1 0 62 88 A32 38 0 0 1 62 12Z') + p('M26 42 Q32 48 39 43', 'none', 2.6) + p('M40 50 Q46 58 38 60') + p('M30 70 Q36 74 43 68') + o(72, 40, 3, G) + o(68, 62, 2, G) + p('M76 22 L79 30 L87 33 L79 36 L76 44 L73 36 L65 33 L73 30Z', G, 1, G)],
    ['The Moth', night + mine('M48 40 Q18 8 10 30 Q6 50 46 54Z', 0) + mine('M52 40 Q82 8 90 30 Q94 50 54 54Z', 0) + f('M46 54 Q16 56 22 76 Q34 90 48 62Z', C) + f('M54 54 Q84 56 78 76 Q66 90 52 62Z', C) + o(27, 34, 6, C) + o(27, 34, 2.5) + o(73, 34, 6, C) + o(73, 34, 2.5) + f('M50 32 Q58 50 50 78 Q42 50 50 32Z', G) + p('M47 34 Q40 16 30 14 M53 34 Q60 16 70 14', 'none', 2, G)],
    ['The Hand', night + p('M34 90 V62 L20 46 Q22 38 30 44 L36 52 V20 Q40 14 44 20 V44 V12 Q49 6 53 12 V44 V16 Q58 10 62 16 V48 V28 Q67 22 71 28 V62 Q70 78 66 90Z', C, 2.2, G) + eyeAt(52, 64, .7)],
    ['The Toadstool', night + f('M38 54 Q36 76 30 86 H70 Q64 76 62 54Z', C) + mine('M10 56 Q12 14 50 12 Q88 14 90 56 Q50 46 10 56Z') + o(30, 34, 6, C) + o(54, 24, 4.5, C) + o(70, 40, 7, C) + eyeAt(50, 68, .55) + p('M44 80 Q50 76 56 80')],
    ['The Serpent', night + `<path d="M26 82 Q72 92 72 70 Q72 54 46 56 Q22 56 28 38 Q34 22 62 28" fill="none" class="mestroke" stroke="${G}" stroke-width="11" stroke-linecap="round"/>` + `<ellipse class="av-me" cx="68" cy="28" rx="15" ry="11"/>` + o(70, 24, 4, C) + o(71, 24, 1.8) + p('M82 31 L92 34 M92 34 L97 31 M92 34 L96 39', 'none', 1.8, '#ff5a6e')],
  ];

  // 5. Object heads: sharply dressed people with something else where the head should be
  const torso = (shirt = C) => mine('M12 104 Q16 70 40 68 H60 Q84 70 88 104Z', 2.4) + p('M40 68 L50 88 L60 68Z', shirt, 2) + p('M40 68 L34 80 L44 82 M60 68 L66 80 L56 82', 'none', 2);
  const wall = c => dark(c) + p('M0 74 H100', 'none', 1.4, 'rgba(0,0,0,.18)');
  const objects = [
    ['The Apple', wall('#a9c8d8') + torso() + p('M50 82 L46 104 H54Z', '#a02f3c', 1.8) + p('M50 22 Q70 10 74 32 Q78 58 60 66 Q54 62 50 65 Q46 62 40 66 Q22 58 26 32 Q30 10 50 22Z', '#7fae4a') + p('M50 22 Q48 12 54 6') + p('M52 14 Q66 4 72 14 Q62 22 52 14Z', '#4d7f3a', 2)],
    ['Bright Idea', wall('#2b2a3a') + torso() + p('M38 58 H62 V70 H38Z', '#b9b4c4') + p('M38 62 H62 M38 66 H62', 'none', 1.6) + p('M38 58 Q22 44 24 28 Q28 6 50 6 Q72 6 76 28 Q78 44 62 58Z', '#ffe57a') + p('M42 58 L40 34 Q45 26 50 34 Q55 26 60 34 L58 58', 'none', 2, '#c9781a') + p('M8 30 H16 M84 30 H92 M14 10 L21 16 M86 10 L79 16', 'none', 2.4, '#ffe57a')],
    ['Channel 9', wall('#d9c3a5') + torso() + p('M50 78 L38 72 V86Z M50 78 L62 72 V86Z', K, 1.5) + p('M38 14 L30 2 M62 14 L72 2') + p('M20 14 H80 Q86 14 86 22 V60 Q86 68 78 68 H22 Q14 68 14 60 V22 Q14 14 20 14Z', '#8a5636') + p('M22 22 H66 V60 H22Z', '#bfe8d8') + `<ellipse cx="44" cy="40" rx="17" ry="10" fill="#fff" stroke="${K}" stroke-width="2"/>` + o(44, 40, 7) + o(47, 37, 2.2, '#fff') + o(76, 30, 4, C, 2) + o(76, 45, 4, C, 2)],
    ['Head in Clouds', wall('#5c7fb8') + torso() + p('M50 80 L46 88 L50 104 L54 88Z', '#f2b01e', 1.8) + p('M26 62 C6 62 6 36 26 36 C20 14 48 8 54 24 C64 8 90 18 82 36 C98 40 94 62 76 62 Z', '#fff') + p('M34 70 V74 M44 68 V78 M58 68 V76 M68 70 V80', 'none', 2.4, '#bfe0ff') + p('M36 44 Q42 40 48 44 M56 44 Q62 40 68 44', 'none', 2.2)],
    ['Fishbowl', wall('#c9566a') + torso() + p('M34 66 H66 Q86 52 80 30 Q74 10 62 10 H38 Q26 10 20 30 Q14 52 34 66Z', 'rgba(220,246,255,.9)') + p('M22 32 Q36 26 50 32 Q64 38 78 32 Q86 52 66 66 H34 Q14 52 22 32Z', '#78c4e6', 0, 'none') + p('M38 46 Q50 34 62 46 Q50 58 38 46Z', '#ff8a2a', 2) + p('M38 46 L28 38 V54Z', '#ff8a2a', 2) + o(56, 44, 2) + o(70, 40, 2.2, '#fff') + o(66, 32, 1.4, '#fff') + p('M38 10 H62', 'none', 4)],
    ['Teatime', wall('#4f7d6b') + torso() + p('M44 8 Q38 0 44 -4 M56 10 Q50 2 56 -2', 'none', 2.2, '#fff') + p('M24 22 H72 Q72 66 48 66 Q24 66 24 22Z', C) + p('M71 30 Q90 28 86 44 Q82 54 68 52', 'none', 5) + p('M27 38 H69', 'none', 5, '#2f6fb5') + o(40, 48, 2.6) + o(56, 48, 2.6) + p('M44 56 H52') + `<ellipse cx="48" cy="22" rx="24" ry="6" fill="#8a4b24" stroke="${K}" stroke-width="2.4"/>`],
  ];

  // 6. One line: a face drawn without lifting the pen, over a loose blob of your colour
  const line = (blob, d) => dark('#fbf7ef') + mine(blob) + p(d, 'none', 3.4);
  const lines = [
    ['Daydreamer', line('M30 22 Q66 6 80 36 Q92 70 58 80 Q22 86 18 56 Q14 32 30 22Z', 'M20 96 Q38 82 36 66 Q18 40 38 22 Q62 6 74 30 Q80 42 70 46 Q58 42 66 40 Q74 40 72 44 M70 46 Q66 36 54 38 Q42 40 48 44 Q56 46 58 40 Q52 30 54 52 Q56 62 48 62 Q44 62 48 58 Q56 66 62 68 Q52 76 42 68 Q50 70 62 68 Q70 74 58 86 Q54 94 62 100')],
    ['The Profile', line('M50 14 Q84 20 78 52 Q72 88 44 78 Q16 68 26 42 Q30 16 50 14Z', 'M72 100 Q60 82 66 74 Q50 80 44 70 Q50 68 46 64 Q38 66 42 60 Q50 58 42 56 Q30 56 40 40 Q42 30 38 26 Q52 8 70 20 Q88 38 74 62 Q66 70 62 58 Q70 50 72 58 M40 40 Q46 36 56 40 Q50 46 44 41 Q50 38 52 41')],
    ['Wink', line('M22 30 Q50 2 76 28 Q96 56 70 78 Q40 96 22 70 Q8 50 22 30Z', 'M14 60 Q4 20 46 14 Q90 12 82 56 Q76 90 50 88 Q22 86 24 56 Q28 38 44 44 Q36 52 32 46 Q40 38 48 46 Q50 60 44 64 Q50 68 56 62 Q56 44 62 42 Q72 40 74 48 Q68 46 62 48 M36 72 Q50 82 66 70 Q62 74 62 68')],
    ['Big Nose', line('M26 20 Q70 12 76 44 Q86 84 50 84 Q14 82 20 52 Q14 28 26 20Z', 'M30 100 Q36 80 28 70 Q14 30 36 20 Q50 6 68 22 Q84 38 70 40 Q56 36 64 34 Q70 36 66 38 M70 40 Q56 28 48 36 Q40 42 36 36 Q42 32 44 38 M48 36 Q50 52 62 60 Q64 70 52 66 Q50 62 46 66 M40 76 Q54 72 62 78 Q58 90 74 96')],
    ['Specs', line('M18 34 Q40 14 70 22 Q92 36 82 64 Q66 88 38 80 Q12 70 18 34Z', 'M8 46 H22 Q22 34 36 34 Q48 36 46 46 Q44 58 34 56 Q22 56 22 46 M46 46 Q50 40 54 46 Q54 34 68 34 Q80 36 78 46 Q76 58 64 56 Q54 56 54 46 M78 46 H92 M50 44 Q44 66 52 66 M36 76 Q44 70 50 74 Q58 70 66 76 Q50 82 36 76')],
    ['Curls', line('M30 18 Q60 8 78 30 Q90 62 66 80 Q36 92 22 66 Q10 36 30 18Z', 'M22 70 Q8 66 16 56 Q24 52 22 60 M16 56 Q6 40 22 38 Q30 40 24 46 M22 38 Q16 18 36 20 Q44 24 36 28 M36 20 Q44 4 60 14 Q66 22 56 22 M60 14 Q82 10 80 30 Q76 38 72 30 M80 30 Q96 36 84 52 Q76 54 78 46 M32 44 Q38 40 44 44 M58 44 Q64 40 70 44 M50 44 Q46 62 54 60 M38 70 Q50 80 64 68 M36 82 Q36 92 28 100 M66 80 Q68 92 76 100')],
  ];

  // 7. Carved masks: bold, symmetrical and a bit eerie
  const both = art => art + `<g transform="matrix(-1 0 0 1 100 0)">${art}</g>`;
  const masks = [
    ['The Grin', dark('#231a16') + p('M16 18 Q50 4 84 18 Q86 62 50 96 Q14 62 16 18Z', '#d9a066') + both(p('M24 34 Q34 24 44 36 Q34 44 24 34Z', K) + o(34, 35, 2.5, C) + mine('M22 52 L34 56 L24 64Z') + p('M22 22 Q34 16 46 24', 'none', 3)) + p('M50 30 L44 56 H56Z', '#b77a42') + p('M30 68 Q50 62 70 68 Q50 92 30 68Z', K) + p('M36 68 L40 74 L45 68 L50 75 L55 68 L60 74 L64 68Z', C, 1)],
    ['Sun King', dark('#10303a') + Array.from({ length: 12 }, (_, i) => `<g transform="rotate(${i * 30} 50 50)">${mine('M44 18 L50 0 L56 18Z', 1.6)}</g>`).join('') + o(50, 50, 32, '#f2b01e', 2.4) + both(p('M30 44 Q38 36 46 44', 'none', 3.4) + p('M32 48 Q38 54 44 48 Z', K) + o(30, 60, 4, '#e2572b')) + p('M50 42 V60 H44') + p('M38 68 Q50 76 62 68 Q50 70 38 68Z', K)],
    ['Long Face', dark('#e9dfca') + p('M30 6 Q50 0 70 6 L66 74 Q62 96 50 98 Q38 96 34 74Z', '#2b2735') + mine('M46 6 H54 L53 52 H47Z') + both(`<ellipse cx="39" cy="40" rx="5.5" ry="11" fill="${C}"/>` + o(39, 44, 3) + p('M32 22 L45 28', 'none', 2.4, C) + p('M33 58 H44 M34 64 H43', 'none', 1.8, G)) + p('M47 52 H53 L55 66 H45Z', G, 1.4) + o(50, 80, 7, C, 2)],
    ['Horned', dark('#3a1620') + both(p('M30 30 Q4 28 8 4 Q18 18 36 18Z', C) + p('M14 15 L20 12 M18 22 L26 18', 'none', 1.4)) + mine('M18 34 Q50 8 82 34 Q80 78 50 94 Q20 78 18 34Z', 2.4) + both(p('M24 40 L46 48 Q36 60 24 40Z', '#ffe57a') + o(35, 47, 3) + p('M22 34 L48 44', 'none', 4) + p('M24 62 Q30 70 40 68', 'none', 2.4)) + p('M34 74 Q50 66 66 74 Q58 86 50 86 Q42 86 34 74Z', K) + both(p('M38 73 L42 84 L45 72Z', C, 1))],
    ['Owl Spirit', dark('#1e2a22') + p('M14 14 L34 22 Q50 16 66 22 L86 14 L82 50 Q80 86 50 94 Q20 86 18 50Z', '#8a9a6a') + both(o(35, 44, 14, C, 2.4) + o(35, 44, 9, 'none', 2) + mine('M29 44 A6 6 0 1 0 41 44 A6 6 0 1 0 29 44Z') + o(35, 44, 2.6) + p('M24 68 Q30 72 36 68 M28 76 Q34 80 40 76', 'none', 2)) + p('M43 52 H57 L50 72Z', '#f2b01e') + o(50, 26, 4, '#e2572b', 1.6)],
    ['Stone', dark('#c9b79a') + p('M22 12 H78 L84 40 L76 90 H24 L16 40Z', '#9b9a94') + p('M22 28 H78', 'none', 3) + both(p('M26 38 H44 V50 H26Z', K) + mine('M32 40 H38 V48 H32Z') + p('M24 62 H36 M24 70 H34', 'none', 1.8)) + p('M44 36 H56 L60 66 H40Z', '#84837d') + p('M32 74 H68 V84 H32Z', K) + p('M41 74 V84 M50 74 V84 M59 74 V84', 'none', 2, C) + p('M60 12 L56 24 L62 28', 'none', 1.6)],
  ];

  // 8. Misprints: overlapping inks slightly out of line, like a hand-pulled print
  const ink = (body, mis) => dark('#f4eedf') + `<g style="mix-blend-mode:multiply">${mine(body)}</g><g style="mix-blend-mode:multiply">${mis}</g>`;
  const B = '#2f4bd8', Y = '#ffc928';
  const prints = [
    ['Three Eyes', ink('M20 80 Q8 30 46 20 Q86 14 82 58 Q80 88 54 86 Q30 92 20 80Z', f('M30 88 Q18 40 56 30 Q92 28 88 66 Q82 96 30 88Z', Y)) + o(36, 46, 8, B) + o(58, 38, 11, B) + o(72, 56, 6, B) + o(58, 38, 4, '#fff') + p('M34 68 Q52 78 68 68', 'none', 4, B)],
    ['Tall Tale', ink('M32 96 V30 Q34 6 54 8 Q72 10 70 34 V96Z', f('M42 96 V40 Q46 20 62 22 Q80 24 78 48 V96Z', B)) + o(46, 32, 9, '#fff') + o(48, 34, 4) + o(66, 36, 6, '#fff') + o(65, 37, 2.8) + p('M44 56 H70', 'none', 3.4) + p('M52 56 V64 H62 V56', Y, 2)],
    ['Static', ink('M16 52 L28 24 L40 34 L52 10 L62 32 L84 22 L74 48 L92 64 L70 68 L72 90 L50 78 L30 92 L30 70 L8 68Z', f('M26 56 L48 26 L76 40 L82 68 L56 86 L30 76Z', Y)) + p('M34 46 L46 52 L34 58 M70 46 L58 52 L70 58', 'none', 4, B) + p('M36 70 L44 66 L52 72 L60 66 L68 70', 'none', 3.4, B)],
    ['Stacked', ink('M18 92 Q14 62 40 62 H66 Q88 64 84 92Z M30 60 Q24 36 50 36 Q74 38 70 60Z M38 36 Q34 12 52 12 Q68 14 64 36Z', f('M26 96 Q22 70 48 68 H72 Q92 72 90 96Z M40 38 Q38 18 56 18 Q72 20 68 40Z', B)) + o(46, 24, 3) + o(58, 24, 3) + p('M42 48 Q52 54 62 48', 'none', 3, K) + o(40, 76, 5, '#fff') + o(40, 76, 2) + o(64, 76, 5, '#fff') + o(64, 76, 2)],
    ['Loop', ink('M50 10 A40 40 0 1 0 50 90 A40 40 0 1 0 50 10Z M50 36 A14 14 0 1 1 50 64 A14 14 0 1 1 50 36Z', `<circle cx="58" cy="54" r="30" fill="none" stroke="${Y}" stroke-width="16"/>`) + o(36, 28, 6, B) + o(62, 24, 6, B) + p('M30 70 Q50 86 74 66', 'none', 4, B) + o(50, 50, 5)],
    ['Bean', ink('M34 12 Q72 4 76 36 Q76 48 66 54 Q86 70 68 86 Q44 98 26 76 Q10 54 22 30 Q26 16 34 12Z', f('M44 20 Q80 14 84 46 Q80 58 74 62 Q92 80 72 94 Q50 100 38 86Z', Y)) + p('M34 34 H50', 'none', 5, B) + o(60, 32, 7, B) + o(61, 31, 2.4, '#fff') + p('M48 38 Q42 56 52 54', 'none', 3, K) + `<ellipse cx="46" cy="70" rx="9" ry="6" fill="${B}"/>`],
  ];

  // thicker lines so the fine gold drawings survive at roster size
  const bold = set => set.map(([name, a]) => [name, a.replace(/stroke-width="([\d.]+)"/g, (m, w) => `stroke-width="${w < 5 ? (w * 1.4).toFixed(1) : w}"`)]);
  const SETS_IN_ORDER = [['Object heads', objects], ['Suspects', animals], ['Doodles', doodles], ['Masks', masks], ['Misprints', prints], ['One line', lines], ['Cut-outs', cuts], ['Omens', bold(omens)]];
  const SETS = SETS_IN_ORDER.map(([name]) => name);
  const PER_SET = 6;
  const CHARACTERS = SETS_IN_ORDER.flatMap(([, set]) => set);
  const COLOURS = ['#ff5c8a', '#ffb23e', '#ffe14d', '#46c98b', '#35cfd0', '#4ea8ff', '#a779ff', '#ff7a59'];
  return { SETS, PER_SET, CHARACTERS, COLOURS };
})();

function avatar(look, cls = '') {
  const l = look || { c: 0, k: 0 };
  const [name, art] = LOOKS.CHARACTERS[l.c] || LOOKS.CHARACTERS[0];
  const el = h('span', { class: 'avatar ' + cls, role: 'img', 'aria-label': name });
  el.innerHTML = `<svg class="char" viewBox="0 0 100 100" aria-hidden="true">${art}</svg>`;
  el.style.setProperty('--me', LOOKS.COLOURS[l.k] || LOOKS.COLOURS[0]);
  return el;
}
