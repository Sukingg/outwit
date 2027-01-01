// Who has played with whom: for the admin's player map.
// A person is a name, as in the logins list.
const { list } = require('../games');
const highscores = require('./highscores');

// One line per game started: when, which game, and the names and characters at the table.
async function logPlay(store, game, players, at) {
  try { await store.addPlay(JSON.stringify({ at, game, players: players.map(p => [p.name, p.look.c, p.look.k]) })); }
  catch (e) { console.error('play not logged:', e.message); } // never in the way of playing
}

// One line per finished game: who sat down and who won (names only). Win rates are counted from the games finished since this was added.
async function logResult(store, game, players, won, at, extra = {}) {
  try { await store.addResult(JSON.stringify({ at, game, players, won, ...extra })); }
  catch (e) { console.error('result not logged:', e.message); }
}
// Before this moment Pattern Memory had two ways to score: "Hard" (−1 for wrong picks, now the only way) and a no-penalty "Standard" (retired).
const PATTERN_LEVELS = 1797397065000;
const legacy = r => {
  if (r.at >= PATTERN_LEVELS) return r;
  if (r.board === 'pattern-memory:5:hard') r = { ...r, board: 'pattern-memory:5' };
  else if (r.board === 'pattern-memory:5:standard') { r = { ...r }; delete r.board; }
  if (r.kind && /^pattern-memory:\d:hard$/.test(r.kind)) r = { ...r, kind: r.kind.replace(':hard', ':std') };
  return r;
};
const readResults = async store => (await store.results()).map(x => legacy(JSON.parse(x))).reverse();

const readPlays = async store => (await store.plays()).map(x => JSON.parse(x)).reverse(); // oldest first, so the newest spelling and look win

// People and the links between them. `known` adds people with no game yet.
function web(plays, known) {
  const people = new Map(), links = new Map();
  const person = (key, name) => {
    if (!people.has(key)) people.set(key, { key, name, look: null, games: 0, last: 0, played: {} });
    return people.get(key);
  };
  for (const { name, last } of known) { const p = person(name.toLowerCase(), name); p.last = Math.max(p.last, last); }
  for (const play of plays) {
    const table = new Map(); // by name, so the same name twice at a table is one person
    for (const [name, c, k] of play.players) {
      const key = name.toLowerCase(), p = person(key, name);
      p.name = name; p.look = { c, k };
      table.set(key, p);
    }
    const keys = [...table.keys()].sort();
    for (const p of table.values()) { p.games++; p.last = Math.max(p.last, play.at); p.played[play.game] = (p.played[play.game] || 0) + 1; }
    keys.forEach((a, i) => keys.slice(i + 1).forEach(b => {
      const id = a + '\n' + b;
      const l = links.get(id) || links.set(id, { a, b, n: 0 }).get(id);
      l.n++;
    }));
  }
  const names = Object.fromEntries(list.map(g => [g.id, g.name]));
  return {
    players: [...people.values()].map(({ played, ...p }) => {
      const top = Object.entries(played).filter(([id]) => names[id]).sort((a, b) => b[1] - a[1])[0];
      return { ...p, favourite: top ? names[top[0]] : null };
    }).sort((a, b) => b.games - a.games || b.last - a.last),
    links: [...links.values()],
    games: plays.length,
  };
}

// Everyone, for the admin.
async function socialMap(store) {
  const known = Object.values(await store.devices()).map(json => JSON.parse(json)).filter(d => d.names.length).map(d => ({ name: d.names[0], last: d.last }));
  return web(await readPlays(store), known);
}

const SKILL_DOUBT = 3;
// The six corners of the skill hexagon: what each game asks of the people playing it. A game weighs 1 (a little) to 3 (mostly) on each.
const SKILLS = ['Memory', 'Pattern', 'Logic', 'Words', 'Bluffing', 'Strategy'];
const SKILL_OF = {
  'lowest-unique': { Logic: 2, Bluffing: 2 }, 'memory-poker': { Memory: 3, Bluffing: 2 }, 'sniper-holdem': { Bluffing: 3, Strategy: 2 },
  'hit-stay': { Strategy: 2, Bluffing: 1, Logic: 1 }, 'sushi-go': { Strategy: 3, Pattern: 1, Memory: 1 }, scout: { Strategy: 3, Pattern: 2 }, bridge: { Strategy: 3, Logic: 2, Memory: 2 }, poker: { Bluffing: 3, Strategy: 2, Logic: 1 },
  'secret-hitler': { Bluffing: 3, Logic: 2 }, avalon: { Bluffing: 3, Logic: 2 },
  dixit: { Words: 3, Pattern: 1 }, 'code-names': { Words: 3, Logic: 1 }, 'word-clue': { Words: 3, Logic: 1 }, bananagrams: { Words: 3, Pattern: 2 },
  'flag-memory': { Memory: 3 }, 'pattern-memory': { Pattern: 3, Memory: 2 },
  splendor: { Strategy: 3, Pattern: 1 }, 'wall-go': { Strategy: 3, Logic: 2, Pattern: 1 },
  'equation-light': { Logic: 3 }, 'tower-of-equations': { Logic: 3, Pattern: 1 }, 'color-link': { Pattern: 3, Logic: 1 },
};

// Per name (lowercase): games started and which, win rate (from finished games with at least two people), the play-style
// hexagon, favourite and best game, and who they play with most. Keyed by lowercase name.
async function playerStats(store) {
  const names = Object.fromEntries(list.map(g => [g.id, g.name])), out = {}, mates = {};
  const finishedGames = await readResults(store), pending = new Map(); // results waiting to be matched to the game that started them
  const sig = (game, keys) => game + '|' + keys.slice().sort().join(',');
  for (const r of finishedGames) { const s = sig(r.game, [...new Set(r.players.map(n => n.toLowerCase()))]); (pending.get(s) || pending.set(s, []).get(s)).push(r); }
  // which games set a record when they were played: a score above everything before it on that board
  const top = {};
  for (const r of finishedGames) {
    if (!r.board || !r.scores) continue;
    const before = top[r.board] || 0, best = Math.max(0, ...Object.values(r.scores));
    r.rec = Object.entries(r.scores).filter(([, v]) => v > before && v === best).map(([n]) => n.toLowerCase());
    top[r.board] = Math.max(before, best);
  }
  const get = key => out[key] ||= { games: 0, byGame: {}, finished: 0, wins: 0, history: [], skills: {}, skillWon: {}, skillExp: {}, skillWt: {}, sizes: 0, winBy: {} };
  for (const play of await readPlays(store)) {
    if (!names[play.game]) continue;
    const keys = [...new Set(play.players.map(p => p[0].toLowerCase()))], shown = new Map(play.players.map(p => [p[0].toLowerCase(), p[0]]));
    const queue = pending.get(sig(play.game, keys)) || [], at = queue.findIndex(r => r.at >= play.at), res = at >= 0 ? queue.splice(at, 1)[0] : null;
    for (const key of keys) {
      const p = get(key); p.display = shown.get(key);
      // how that game went for them: won, lost, a draw, played alone, or no result (still going, ended early, or from before results were saved)
      const outcome = !res ? null : keys.length < 2 ? 'solo' : !res.won.length ? 'draw' : res.won.some(n => n.toLowerCase() === key) ? 'won' : 'lost';
      const mine = res && res.scores ? Object.entries(res.scores).find(([n]) => n.toLowerCase() === key) : null;
      p.history.push({ at: play.at, game: names[play.game], with: keys.filter(k => k !== key).map(k => shown.get(k)), outcome, score: mine && res.kind ? mine[1] : null, rec: !!(mine && res.rec && res.rec.includes(key)), mode: res && res.board ? highscores.label(res.board).split(' · ')[1] || null : null });
      p.games++; p.sizes += keys.length; p.byGame[play.game] = (p.byGame[play.game] || 0) + 1;
      for (const [t, w] of Object.entries(SKILL_OF[play.game] || {})) p.skills[t] = (p.skills[t] || 0) + w;
      const m = mates[key] ||= {};
      for (const other of keys) if (other !== key) m[other] = (m[other] || 0) + 1;
    }
  }
  // How a score compares with everyone's scores of the same kind (a game and its way of playing), 0 to 1, the median being 0.5.
  const field = {};
  for (const r of finishedGames) if (r.kind && r.scores) (field[r.kind] ||= []).push(...Object.values(r.scores));
  const MIN_FIELD = 8; // fewer scores than this say little about what a good score is
  const percentile = (kind, v) => {
    const all = field[kind]; if (!all || all.length < MIN_FIELD) return null;
    let below = 0, same = 0; for (const x of all) { if (x < v) below++; else if (x === v) same++; }
    return (below + same / 2) / all.length;
  };
  for (const r of finishedGames) {
    if (!names[r.game]) continue;
    const keys = [...new Set(r.players.map(n => n.toLowerCase()))], won = new Set(r.won.map(n => n.toLowerCase()));
    const sc = r.scores ? Object.fromEntries(Object.entries(r.scores).map(([n, v]) => [n.toLowerCase(), v])) : null, vals = sc ? Object.values(sc) : [];
    // Performance and what chance would give, both 0 to 1: a score against everyone's scores for games played on your own, a
    // placement among the table for games with scores, and win or lose against the table's chance for the rest.
    const perform = key => {
      if (sc && key in sc) {
        const q = r.kind ? percentile(r.kind, sc[key]) : null;
        if (q !== null) return [q, 0.5];
        if (vals.length >= 2) { const above = vals.filter(v => v > sc[key]).length, same = vals.filter(v => v === sc[key]).length; return [(vals.length - (1 + above + (same - 1) / 2)) / (vals.length - 1), 0.5]; }
      }
      return keys.length >= 2 ? [won.has(key) ? 1 : 0, Math.min(1, won.size / keys.length)] : null;
    };
    for (const key of keys) {
      const pe = perform(key); if (!pe) continue;
      const p = get(key);
      for (const [t, wt] of Object.entries(SKILL_OF[r.game] || {})) { p.skillWt[t] = (p.skillWt[t] || 0) + wt; p.skillExp[t] = (p.skillExp[t] || 0) + wt * pe[1]; p.skillWon[t] = (p.skillWon[t] || 0) + wt * pe[0]; }
    }
    if (r.board && r.scores) for (const [n, v] of Object.entries(r.scores)) { const b = (get(n.toLowerCase()).bests ||= {}); b[r.board] = Math.max(b[r.board] || 0, v); }
    if (keys.length < 2) continue; // playing alone is not a win
    for (const key of keys) {
      const p = get(key), w = p.winBy[r.game] ||= { played: 0, wins: 0 };
      p.finished++; w.played++;
      if (won.has(key)) { p.wins++; w.wins++; }
    }
  }
  const rate = (w, n) => (n ? Math.round(100 * w / n) : null);
  for (const [key, p] of Object.entries(out)) {
    const entries = Object.entries(p.byGame).sort((a, b) => b[1] - a[1]);
    p.byGame = entries.map(([id, n]) => ({ name: names[id], n, played: (p.winBy[id] || {}).played || 0, wins: (p.winBy[id] || {}).wins || 0 }));
    p.favourite = entries.length ? names[entries[0][0]] : null;
    const best = Object.entries(p.winBy).filter(([, w]) => w.played >= 3).sort((a, b) => b[1].wins / b[1].played - a[1].wins / a[1].played || b[1].played - a[1].played)[0];
    p.best = best ? { name: names[best[0]], rate: rate(best[1].wins, best[1].played), played: best[1].played } : null;
    p.rate = rate(p.wins, p.finished);
    p.bests = Object.entries(p.bests || {}).map(([k, score]) => ({ label: highscores.label(k), score })).sort((a, b) => b.score - a.score);
    // How good: wins against what chance would give, per skill. 50 is average, 100 is twice as good as chance. A few games count for little (it
    // is pulled towards average by SKILL_DOUBT of weighted games), and a skill with no finished game yet is left empty.
    const top = Math.max(1, ...SKILLS.map(k => p.skills[k] || 0)); // how much they play it: the skill they play most is the full corner
    p.radar = SKILLS.map(label => {
      const seen = p.skillWt[label] || 0, ratio = (p.skillWon[label] || 0) + SKILL_DOUBT, luck = (p.skillExp[label] || 0) + SKILL_DOUBT;
      return { label, value: seen ? Math.min(100, Math.round(50 * ratio / luck)) : null, played: Math.round(100 * (p.skills[label] || 0) / top) };
    });
    p.avgTable = p.games ? Math.round(10 * p.sizes / p.games) / 10 : 0;
    p.mates = Object.entries(mates[key] || {}).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([n, c]) => ({ name: (out[n] && out[n].display) || n, n: c }));
    p.history = p.history.sort((x, y) => x.at - y.at).slice(-20).reverse(); // their latest twenty, newest first
    delete p.skills; delete p.skillWon; delete p.skillExp; delete p.skillWt; delete p.sizes; delete p.winBy;
  }
  return out;
}

// People and games over time, by day in the admin's own time zone (`tz` is the browser's getTimezoneOffset, in minutes).
async function activity(store, tz = 0) {
  const days = new Map(), DAY = 86400000, shift = tz * 60000;
  for (const play of await readPlays(store)) {
    const day = Math.floor((play.at - shift) / DAY), d = days.get(day) || { day, games: 0, people: new Set() };
    d.games++; for (const [name] of play.players) d.people.add(name.toLowerCase());
    days.set(day, d);
  }
  if (!days.size) return [];
  const first = Math.min(...days.keys()), last = Math.floor((Date.now() - shift) / DAY), out = [];
  for (let day = Math.max(first, last - 29); day <= last; day++) { // the last 30 days, empty days included
    const d = days.get(day);
    out.push({ at: day * DAY + shift, games: d ? d.games : 0, players: d ? d.people.size : 0 });
  }
  return out;
}

// Take a person out of the admin's records: their logins, and their name in every logged game (a game left with nobody is dropped).
async function removePlayer(store, name) {
  const key = String(name || '').trim().toLowerCase();
  if (!key) return 0;
  let gone = 0;
  for (const [id, json] of Object.entries(await store.devices())) {
    const d = JSON.parse(json);
    if (d.names.length && d.names[0].toLowerCase() === key) { await store.removeDevice(id); gone++; }
  }
  const keep = list => list.filter(x => x.players.length);
  await store.replacePlays(keep((await store.plays()).map(x => JSON.parse(x)).map(p => ({ ...p, players: p.players.filter(q => q[0].toLowerCase() !== key) }))).map(x => JSON.stringify(x)));
  await store.replaceResults(keep((await store.results()).map(x => JSON.parse(x)).map(r => ({ ...r, players: r.players.filter(n => n.toLowerCase() !== key), won: r.won.filter(n => n.toLowerCase() !== key), ...(r.scores ? { scores: Object.fromEntries(Object.entries(r.scores).filter(([n]) => n.toLowerCase() !== key)) } : {}) }))).map(x => JSON.stringify(x)));
  await highscores.forget(store, key);
  return gone;
}

module.exports = { removePlayer, logPlay, logResult, socialMap, playerStats, activity };
