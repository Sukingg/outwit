// The daily Equation Traffic Light puzzle: one true 8-character equation per calendar day, the same for everyone, worked out from the
// date (and a private salt) so nothing has to be stored. Six guesses. The server checks guesses and only reveals the answer once the
// game is over; each player's history and streak live on their own phone.
const crypto = require('crypto');
const eq = require('../games/equation-light');

const TRIES = 6, LEN = 8;
const seeded = seed => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const puzzle = day => eq._generate(LEN, seeded(crypto.createHash('sha256').update((process.env.DAILY_SALT || 'outwit-daily') + day).digest().readUInt32BE(0)));

// The date is the player's own (so the puzzle changes at their midnight); anything far from the server's clock is refused.
function validDay(day, now) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day || '')) return false;
  const t = Date.parse(day + 'T12:00:00Z');
  return Number.isFinite(t) && Math.abs(t - now) < 2.5 * 86400000;
}

// `guesses` is everything the player has tried so far; the answer comes back only when the game is over.
function check(day, guesses, now = Date.now()) {
  if (!validDay(day, now)) throw Object.assign(new Error('Check your clock: that date looks wrong'), { status: 400 });
  if (!Array.isArray(guesses) || guesses.length < 1 || guesses.length > TRIES) throw Object.assign(new Error(`You get ${TRIES} guesses`), { status: 400 });
  const secret = puzzle(day), results = [];
  for (const g of guesses) {
    const clean = eq._validate(g, LEN); // throws a plain Error in the player's words: "That doesn't add up…"
    results.push({ eq: clean, fb: eq._feedback(clean, secret) });
  }
  const won = results.some(r => r.fb === 'g'.repeat(LEN)), over = won || results.length >= TRIES;
  return { results, won, over, tries: TRIES, answer: over ? secret : null };
}

// For the admin page only: the answers around today, since each player's "today" follows their own clock.
function answers(now = Date.now()) {
  const label = ['Yesterday', 'Today', 'Tomorrow'];
  return [-1, 0, 1].map((n, i) => { const day = new Date(now + n * 86400000).toISOString().slice(0, 10); return { label: label[i], day, answer: puzzle(day) }; });
}

module.exports = { check, puzzle, validDay, answers, TRIES };
