// Flag Memory: ten flags flash past, one second each, twice over. Then a grid of 30 appears with only five of them in it,
// and everyone taps the five they remember. Everyone plays at once on their own phone.
// Inspired by a country-flag memory challenge in a TV game show; the rules here are our own.
// Flag pictures: flag-icons (MIT), see public/flags/LICENSE.txt.
const { shuffle } = require('./_util');
const { MemoryGame, SHOWN, KEPT, GRID, LEAD_MS, FLAG_MS, PICK_MS, REVEAL_MS } = require('./_memory');

// The flags we use: sovereign countries whose pictures are simple enough to be quick to load (public/flags/<code>.svg).
const NAMES = {
  af: "Afghanistan", al: "Albania", dz: "Algeria", ad: "Andorra", ao: "Angola", ag: "Antigua and Barbuda",
  ar: "Argentina", am: "Armenia", au: "Australia", at: "Austria", az: "Azerbaijan", bs: "Bahamas", bh: "Bahrain",
  bd: "Bangladesh", bb: "Barbados", by: "Belarus", be: "Belgium", bj: "Benin", bt: "Bhutan",
  ba: "Bosnia and Herzegovina", bw: "Botswana", br: "Brazil", bn: "Brunei", bg: "Bulgaria", bf: "Burkina Faso",
  bi: "Burundi", cv: "Cape Verde", kh: "Cambodia", cm: "Cameroon", ca: "Canada", cf: "Central African Republic",
  td: "Chad", cl: "Chile", cn: "China", co: "Colombia", km: "Comoros", cg: "Congo", cd: "DR Congo", cr: "Costa Rica",
  ci: "Ivory Coast", hr: "Croatia", cu: "Cuba", cy: "Cyprus", cz: "Czechia", dk: "Denmark", dj: "Djibouti",
  dm: "Dominica", ec: "Ecuador", eg: "Egypt", gq: "Equatorial Guinea", er: "Eritrea", ee: "Estonia", sz: "Eswatini",
  et: "Ethiopia", fj: "Fiji", fi: "Finland", fr: "France", ga: "Gabon", gm: "Gambia", ge: "Georgia", de: "Germany",
  gh: "Ghana", gr: "Greece", gd: "Grenada", gt: "Guatemala", gn: "Guinea", gw: "Guinea-Bissau", gy: "Guyana",
  ht: "Haiti", hn: "Honduras", hu: "Hungary", is: "Iceland", in: "India", id: "Indonesia", ir: "Iran", iq: "Iraq",
  ie: "Ireland", il: "Israel", it: "Italy", jm: "Jamaica", jp: "Japan", jo: "Jordan", kz: "Kazakhstan", ke: "Kenya",
  ki: "Kiribati", kp: "North Korea", kr: "South Korea", kw: "Kuwait", kg: "Kyrgyzstan", la: "Laos", lv: "Latvia",
  lb: "Lebanon", ls: "Lesotho", lr: "Liberia", ly: "Libya", li: "Liechtenstein", lt: "Lithuania", lu: "Luxembourg",
  mg: "Madagascar", mw: "Malawi", my: "Malaysia", mv: "Maldives", ml: "Mali", mt: "Malta", mh: "Marshall Islands",
  mr: "Mauritania", mu: "Mauritius", fm: "Micronesia", md: "Moldova", mc: "Monaco", mn: "Mongolia", ma: "Morocco",
  mz: "Mozambique", mm: "Myanmar", na: "Namibia", nr: "Nauru", np: "Nepal", nl: "Netherlands", nz: "New Zealand",
  ni: "Nicaragua", ne: "Niger", ng: "Nigeria", mk: "North Macedonia", no: "Norway", om: "Oman", pk: "Pakistan",
  pw: "Palau", pa: "Panama", pg: "Papua New Guinea", py: "Paraguay", pe: "Peru", ph: "Philippines", pl: "Poland",
  pt: "Portugal", qa: "Qatar", ro: "Romania", ru: "Russia", rw: "Rwanda", kn: "Saint Kitts and Nevis",
  lc: "Saint Lucia", vc: "Saint Vincent and the Grenadines", ws: "Samoa", sm: "San Marino",
  st: "São Tomé and Príncipe", sa: "Saudi Arabia", sn: "Senegal", sc: "Seychelles", sl: "Sierra Leone",
  sg: "Singapore", sk: "Slovakia", si: "Slovenia", sb: "Solomon Islands", so: "Somalia", za: "South Africa",
  ss: "South Sudan", lk: "Sri Lanka", sd: "Sudan", sr: "Suriname", se: "Sweden", ch: "Switzerland", sy: "Syria",
  tj: "Tajikistan", tz: "Tanzania", th: "Thailand", tl: "Timor-Leste", tg: "Togo", to: "Tonga",
  tt: "Trinidad and Tobago", tn: "Tunisia", tr: "Turkey", tm: "Turkmenistan", tv: "Tuvalu", ug: "Uganda",
  ua: "Ukraine", ae: "United Arab Emirates", gb: "United Kingdom", us: "United States", uy: "Uruguay",
  uz: "Uzbekistan", vu: "Vanuatu", ve: "Venezuela", vn: "Vietnam", ye: "Yemen", zm: "Zambia", zw: "Zimbabwe",
};
const ALL = Object.keys(NAMES);
// Flags that are easy to mix up. When a flag is in play, these make good wrong answers in the grid.
const LOOKALIKES = [
  ['ro', 'td', 'ad', 'md'], ['id', 'mc', 'pl'], ['ie', 'ci', 'it', 'mx'], ['nl', 'lu', 'hr', 'ru'], ['au', 'nz', 'fj', 'tv'],
  ['no', 'is', 'dk', 'se', 'fi'], ['sk', 'si', 'ru', 'cz'], ['co', 'ec', 've'], ['sn', 'ml', 'gn', 'gh'], ['bd', 'jp', 'pw'],
  ['ar', 'uy', 'gt', 'sv', 'hn', 'ni'], ['sy', 'ye', 'iq', 'eg', 'sd'], ['at', 'lv', 'pe'], ['th', 'cr'], ['us', 'lr', 'my'],
  ['gb', 'au', 'nz'], ['ae', 'kw', 'jo', 'ps'], ['bg', 'hu', 'ee', 'de'], ['be', 'de', 'ug'], ['cn', 'vn', 'ma'], ['pk', 'tr', 'tn', 'dz'],
  ['sa', 'pk'], ['ng', 'it', 'ci'], ['bo', 'gh', 'et', 'lt'], ['ca', 'at', 'pe'], ['cu', 'pr', 'cz', 'ph'], ['kr', 'jp'], ['ke', 'za'],
].map(g => g.filter(c => NAMES[c]));
const BUDDIES = {};
for (const group of LOOKALIKES) for (const c of group) BUDDIES[c] = [...new Set([...(BUDDIES[c] || []), ...group.filter(x => x !== c)])];

// Deal one round. `used` holds the flags already seen in this game, so they only come back once the pool runs low.
function deal(used) {
  const fresh = shuffle(ALL.filter(c => !used.includes(c))), stale = shuffle(ALL.filter(c => used.includes(c)));
  const pool = [...fresh, ...stale];
  const shown = pool.slice(0, SHOWN);
  const kept = shuffle(shown.slice()).slice(0, KEPT);
  // Wrong answers: a few look-alikes of the flags that were shown, then the rest from flags that never appeared.
  const notShown = c => !shown.includes(c);
  const buddies = shuffle([...new Set(shown.flatMap(c => BUDDIES[c] || []))].filter(notShown));
  // new flags only, while there are plenty left, so nothing comes round twice in a game
  const lookalikes = (fresh.length >= SHOWN + GRID - KEPT ? buddies.filter(c => !used.includes(c)) : buddies).slice(0, 6);
  const decoys = [...lookalikes];
  for (const c of pool.slice(SHOWN)) { if (decoys.length >= GRID - KEPT) break; if (!decoys.includes(c)) decoys.push(c); }
  // Two passes, the second in a different order (and never starting on the flag the first pass ended on).
  const first = shuffle(shown.slice());
  let second; do second = shuffle(shown.slice()); while (second[0] === first[SHOWN - 1] || second.every((c, i) => c === first[i]));
  return { shown, kept, seq: [...first, ...second], grid: shuffle([...kept, ...decoys]), seen: [...shown, ...decoys] };
}

module.exports = {
  id: 'flag-memory', order: 8.5,
  name: 'Flag Memory',
  minPlayers: 1, maxPlayers: 50,
  options: { label: 'Rounds', choices: [
    { id: '5', name: '5 rounds', note: 'About 7 minutes' },
    { id: '3', name: '3 rounds', note: 'About 4 minutes' },
  ] },
  tag: { text: 'Easy', kind: 'easy' },
  blurb: 'Ten flags flash by, twice. Then spot the five that were among them in a grid of thirty.',
  rules: `<p>Each round, <b>10 country flags</b> flash by on everyone’s phone, <b>one second each</b>. Then it all happens <b>again</b> with the same ten in a different order.</p>
<p>Next, a grid of <b>30 flags</b> appears. Only <b>5</b> of the ten you saw are in it; the other 25 are new. Tap the <b>5 you remember</b> and press Submit. You have 30 seconds, and everyone plays at once.</p>
<p><b>Scoring:</b> one point for each correct flag, so up to 5 a round. Wrong taps cost nothing, but you only have 5 taps. Flags you picked but didn’t submit still count when time runs out.</p>
<p><b>Perfect round bonus:</b> find <b>all 5</b> and you earn <b>1 extra point</b>, so a perfect round is worth 6. A sparkling ring appears around you, and there’s confetti for everyone.</p>
<p>After the last round, the highest total wins. The flags are the real ones (every country, not just the famous ones), so some of the look-alikes are cruel.</p>
<p><b>On your own?</b> You can play solo too: your goal is a high score out of 30 (5 rounds) or 18 (3 rounds), and the best one on your phone is kept.</p>
<p><b>High scores:</b> every finished <b>5-round</b> game can get on the shared top-ten list (tap <b>High scores</b> in the rules, or look at the end of a game). Only scores are shown, never names; your own entries say “You”.</p>`,
  create(players, opts = {}) { return new FlagMemory(players, Number(opts.option) === 3 ? 3 : 5); },
  _data: { NAMES, SHOWN, KEPT, GRID, LEAD_MS, FLAG_MS, PICK_MS, REVEAL_MS }, _deal: deal,
};

class FlagMemory extends MemoryGame {
  get noun() { return 'flag'; }
  get board() { return 'flag-memory:5'; }
  dealRound(used) { return deal(used); }
  revealExtra() { // names only come out with the answers
    const names = {}; for (const c of [...this.shown, ...this.grid]) names[c] = NAMES[c];
    return { names };
  }
}

module.exports.Class = FlagMemory;
