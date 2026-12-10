function shuffle(a) {
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
function assert(cond, msg) { if (!cond) throw new Error(msg); }

const RANKS = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
const SUITS = ['♠', '♥', '♦', '♣'];
function deck52() { const d = []; for (const s of SUITS) for (const r of RANKS) d.push({ r, s }); return shuffle(d); }

// Best 5-card hand out of 5-7 standard cards. Returns {score:[...], name}
const HAND_NAMES = ['High card', 'One pair', 'Two pair', 'Three of a kind', 'Straight', 'Flush', 'Full house', 'Four of a kind', 'Straight flush'];
function combos(arr, k) {
  const out = [];
  const rec = (start, cur) => { if (cur.length === k) { out.push(cur.slice()); return; } for (let i = start; i < arr.length; i++) { cur.push(arr[i]); rec(i + 1, cur); cur.pop(); } };
  rec(0, []); return out;
}
function cmp(a, b) { for (let i = 0; i < Math.max(a.length, b.length); i++) { const d = (a[i] || 0) - (b[i] || 0); if (d) return d; } return 0; }
function eval5(cards) {
  const v = cards.map(c => RANKS.indexOf(c.r) + 2).sort((a, b) => b - a);
  const flush = cards.every(c => c.s === cards[0].s);
  const uniq = [...new Set(v)];
  let straightHigh = 0;
  if (uniq.length === 5 && v[0] - v[4] === 4) straightHigh = v[0];
  if (uniq.length === 5 && v[0] === 14 && v[1] === 5) straightHigh = 5; // wheel
  const counts = {}; v.forEach(x => counts[x] = (counts[x] || 0) + 1);
  const groups = Object.entries(counts).map(([r, c]) => [c, +r]).sort((a, b) => b[0] - a[0] || b[1] - a[1]);
  const kick = groups.map(g => g[1]);
  if (straightHigh && flush) return [8, straightHigh];
  if (groups[0][0] === 4) return [7, ...kick];
  if (groups[0][0] === 3 && groups[1][0] === 2) return [6, ...kick];
  if (flush) return [5, ...v];
  if (straightHigh) return [4, straightHigh];
  if (groups[0][0] === 3) return [3, ...kick];
  if (groups[0][0] === 2 && groups[1][0] === 2) return [2, ...kick];
  if (groups[0][0] === 2) return [1, ...kick];
  return [0, ...v];
}
function bestHand(cards) {
  let best = null, bestCards = null;
  for (const c of cards.length > 5 ? combos(cards, 5) : [cards]) { const s = eval5(c); if (!best || cmp(s, best) > 0) { best = s; bestCards = c; } }
  return { score: best, name: HAND_NAMES[best[0]], cards: bestCards };
}

module.exports = { shuffle, assert, deck52, bestHand, cmp, combos, RANKS, SUITS };
