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

// The admin can choose a day's equation by hand; those are kept as { "2026-12-25": "12+35=47" } and win over the worked-out one.
const readSet = async store => { try { return JSON.parse((await store.dailySet()) || '{}') || {}; } catch { return {}; } };
const forDay = (day, set) => (set && set[day]) || puzzle(day);

// `guesses` is everything the player has tried so far; the answer comes back only when the game is over.
const START = '2026-12-18'; // puzzle #1
const validPast = (day, now) => /^\d{4}-\d{2}-\d{2}$/.test(day || '') && day >= START && Number.isFinite(Date.parse(day + 'T12:00:00Z')) && Date.parse(day + 'T00:00:00Z') < now + 86400000;
// `extra`: { practice: 'abc123' } for an endless random puzzle, or { past: true } to replay an earlier day. Neither is logged.
function check(day, guesses, now = Date.now(), set = {}, extra = {}) {
  const practice = /^[a-z0-9]{4,12}$/i.test(String(extra.practice || '')) ? String(extra.practice) : '';
  if (!practice && !(extra.past ? validPast(day, now) : validDay(day, now))) throw Object.assign(new Error('Check your clock: that date looks wrong'), { status: 400 });
  if (!Array.isArray(guesses) || guesses.length < 1 || guesses.length > TRIES) throw Object.assign(new Error(`You get ${TRIES} guesses`), { status: 400 });
  const secret = practice ? puzzle('practice:' + practice) : forDay(day, set), results = [];
  for (const g of guesses) {
    const clean = eq._validate(g, LEN); // throws a plain Error in the player's words: "That doesn't add up…"
    results.push({ eq: clean, fb: eq._feedback(clean, secret) });
  }
  const won = results.some(r => r.fb === 'g'.repeat(LEN)), over = won || results.length >= TRIES;
  return { results, won, over, tries: TRIES, answer: over ? secret : null };
}

// For the admin page only: yesterday, today and the next five days (each player's "today" follows their own clock), and which are hand-picked.
function answers(now = Date.now(), set = {}) {
  const names = { '-1': 'Yesterday', 0: 'Today', 1: 'Tomorrow' };
  return [-1, 0, 1, 2, 3, 4, 5].map(n => { const day = new Date(now + n * 86400000).toISOString().slice(0, 10); return { label: names[n] || day.slice(5), day, answer: forDay(day, set), custom: !!(set && set[day]) }; });
}
// Admin: choose a day's equation (a true 8-character one), or clear it to go back to the automatic one.
async function setDay(store, day, equation, now = Date.now()) {
  const t = Date.parse(day + 'T12:00:00Z');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day || '') || !Number.isFinite(t) || t < now - 2 * 86400000 || t > now + 31 * 86400000) throw Object.assign(new Error('Pick a day from yesterday to a month ahead'), { status: 400 });
  const clean = equation ? eq._validate(equation, LEN) : null; // a plain Error in words: "That doesn't add up…"
  return store.lock('daily-set', async () => {
    const set = await readSet(store); if (clean) set[day] = clean; else delete set[day];
    await store.saveDailySet(JSON.stringify(set));
  });
}

// Who finished each day's puzzle: one line per device (the first finish counts), kept for two weeks. Names are whatever the player typed.
async function logResult(store, day, device, name, out, now = Date.now()) {
  if (!out.over || !/^[a-z0-9-]{8,40}$/i.test(String(device || '')) || !validDay(day, now)) return;
  const id = crypto.createHash('sha256').update('dl:' + device).digest('hex').slice(0, 12);
  await store.lock('daily-log', async () => {
    let log = {}; try { log = JSON.parse((await store.dailyLog()) || '{}') || {}; } catch {}
    const d = (log[day] ||= {}); if (d[id]) return;
    d[id] = { name: String(name || '').replace(/[<>]/g, '').trim().slice(0, 16), won: !!out.won, tries: out.tries, at: Date.now() };
    for (const k of Object.keys(log).sort().slice(0, -14)) delete log[k];
    await store.saveDailyLog(JSON.stringify(log));
  });
}
async function players(store) {
  let log = {}; try { log = JSON.parse((await store.dailyLog()) || '{}') || {}; } catch {}
  return Object.keys(log).sort().reverse().slice(0, 7).map(day => ({ day, list: Object.values(log[day]).sort((a, b) => a.at - b.at) }));
}

module.exports = { logResult, players, check, puzzle, validDay, answers, setDay, readSet, TRIES };
