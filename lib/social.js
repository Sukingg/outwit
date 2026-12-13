// Who has played with whom: for the admin's player map.
// A person is a name, as in the logins list.
const { list } = require('../games');

// One line per game started: when, which game, and the names and characters at the table.
async function logPlay(store, game, players, at) {
  try { await store.addPlay(JSON.stringify({ at, game, players: players.map(p => [p.name, p.look.c, p.look.k]) })); }
  catch (e) { console.error('play not logged:', e.message); } // never in the way of playing
}

// One line per finished game: who sat down and who won (names only). Win rates are counted from the games finished since this was added.
async function logResult(store, game, players, won, at) {
  try { await store.addResult(JSON.stringify({ at, game, players, won })); }
  catch (e) { console.error('result not logged:', e.message); }
}
const readResults = async store => (await store.results()).map(x => JSON.parse(x)).reverse();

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

// The six sides of the "play style" hexagon: which kinds of game a person plays. A game can count towards two.
const TRAITS = ['Bluffing', 'Memory', 'Words', 'Logic', 'Strategy', 'Social'];
const TRAIT_OF = {
  'lowest-unique': ['Bluffing', 'Logic'], 'memory-poker': ['Memory', 'Bluffing'], 'sniper-holdem': ['Bluffing', 'Strategy'], 'hit-stay': ['Bluffing'],
  'sushi-go': ['Strategy'], scout: ['Strategy'], 'secret-hitler': ['Social', 'Bluffing'], avalon: ['Social', 'Bluffing'],
  dixit: ['Words', 'Social'], 'code-names': ['Words', 'Social'], 'word-clue': ['Words', 'Social'], bananagrams: ['Words'],
  'flag-memory': ['Memory'], 'pattern-memory': ['Memory'], splendor: ['Strategy'], 'wall-go': ['Strategy', 'Logic'],
  'equation-light': ['Logic'], 'tower-of-equations': ['Logic'], 'color-link': ['Logic'],
};

// Per name (lowercase): games started and which, win rate (from finished games with at least two people), the play-style
// hexagon, favourite and best game, and who they play with most. Keyed by lowercase name.
async function playerStats(store) {
  const names = Object.fromEntries(list.map(g => [g.id, g.name])), out = {}, mates = {};
  const get = key => out[key] ||= { games: 0, byGame: {}, finished: 0, wins: 0, traits: {}, sizes: 0, winBy: {} };
  for (const play of await readPlays(store)) {
    if (!names[play.game]) continue;
    const keys = [...new Set(play.players.map(p => p[0].toLowerCase()))], shown = new Map(play.players.map(p => [p[0].toLowerCase(), p[0]]));
    for (const key of keys) {
      const p = get(key); p.display = shown.get(key);
      p.games++; p.sizes += keys.length; p.byGame[play.game] = (p.byGame[play.game] || 0) + 1;
      for (const t of TRAIT_OF[play.game] || []) p.traits[t] = (p.traits[t] || 0) + 1;
      const m = mates[key] ||= {};
      for (const other of keys) if (other !== key) m[other] = (m[other] || 0) + 1;
    }
  }
  for (const r of await readResults(store)) {
    if (!names[r.game]) continue;
    const keys = [...new Set(r.players.map(n => n.toLowerCase()))], won = new Set(r.won.map(n => n.toLowerCase()));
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
    p.radar = TRAITS.map(label => ({ label, value: p.games ? Math.round(100 * (p.traits[label] || 0) / p.games) : 0 }));
    p.avgTable = p.games ? Math.round(10 * p.sizes / p.games) / 10 : 0;
    p.mates = Object.entries(mates[key] || {}).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([n, c]) => ({ name: (out[n] && out[n].display) || n, n: c }));
    delete p.traits; delete p.sizes; delete p.winBy;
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

module.exports = { logPlay, logResult, socialMap, playerStats, activity };
