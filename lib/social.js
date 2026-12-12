// Who has played with whom: for the admin's player map.
// A person is a name, as in the logins list.
const { list } = require('../games');

// One line per game started: when, which game, and the names and characters at the table.
async function logPlay(store, game, players, at) {
  try { await store.addPlay(JSON.stringify({ at, game, players: players.map(p => [p.name, p.look.c, p.look.k]) })); }
  catch (e) { console.error('play not logged:', e.message); } // never in the way of playing
}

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

// How many games each name has started, and which ones, for the admin's login list. Keyed by lowercase name.
async function playerStats(store) {
  const names = Object.fromEntries(list.map(g => [g.id, g.name])), out = {};
  for (const play of await readPlays(store)) {
    if (!names[play.game]) continue;
    for (const key of new Set(play.players.map(p => p[0].toLowerCase()))) {
      const p = out[key] ||= { games: 0, byGame: {} };
      p.games++; p.byGame[play.game] = (p.byGame[play.game] || 0) + 1;
    }
  }
  for (const p of Object.values(out)) p.byGame = Object.entries(p.byGame).sort((a, b) => b[1] - a[1]).map(([id, n]) => ({ name: names[id], n }));
  return out;
}

module.exports = { logPlay, socialMap, playerStats };
