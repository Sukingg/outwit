// High scores for the memory games' 5-round games: one shared top ten per board, kept for good.
// A board is a game and its way of playing ("flag-memory:5", "pattern-memory:5"); 3-round games don't count.
// The public sees scores only, never names. Each entry keeps the name (for the admin's "remove player") and a one-way hash of the
// device that played it, so a phone can be shown its own entries and its own best. Neither leaves the server.
const crypto = require('crypto');
const KEEP = 10;
const NAMES = { 'flag-memory': 'Flag Memory', 'pattern-memory': 'Pattern Memory' };
const BOARDS = { 'flag-memory': ['flag-memory:5'], 'pattern-memory': ['pattern-memory:5'] };

const label = key => { const [game, , mode] = key.split(':'); return NAMES[game] + (mode ? ' · ' + mode[0].toUpperCase() + mode.slice(1) : ''); };
// Pattern Memory used to have two lists. Its old Hard list (−1 for wrong picks) is now its one list, and the old no-penalty
// Standard list is retired. The change is made when the data is first read, and saved with the next score.
const migrate = all => {
  if (all.levels2) return all;
  const b = all.bests || {};
  all['pattern-memory:5'] = all['pattern-memory:5:hard'] || []; delete all['pattern-memory:5:hard']; delete all['pattern-memory:5:standard'];
  b['pattern-memory:5'] = b['pattern-memory:5:hard'] || {}; delete b['pattern-memory:5:hard']; delete b['pattern-memory:5:standard'];
  all.bests = b; all.levels2 = true;
  return all;
};
const read = async store => { try { return migrate(JSON.parse((await store.highScores()) || '{}') || {}); } catch { return migrate({}); } };
// A short hash of the browser's random device id (null when there isn't a valid one).
const devHash = id => (/^[a-z0-9-]{8,40}$/i.test(String(id || '')) ? crypto.createHash('sha256').update('hs:' + id).digest('hex').slice(0, 16) : null);

// What a phone may see: scores and when, which are its own, and which just got in. No names.
const publicList = (top, dev, freshAt) => top.map(e => ({ score: e.score, at: e.at, mine: !!dev && e.dev === dev, fresh: e.at === freshAt }));

// Add one finished game: [{ name, score, dev }] for everyone at the table.
async function record(store, key, entries, at) {
  return store.lock('highscores', async () => {
    const all = await read(store), bests = ((all.bests ||= {})[key] ||= {});
    for (const e of entries) if (e.dev && e.score > (bests[e.dev] || 0)) bests[e.dev] = e.score;
    const board = (all[key] || []).concat(entries.filter(e => e.score > 0).map(e => ({ name: e.name, dev: e.dev, score: e.score, at })));
    board.sort((a, b) => b.score - a.score || a.at - b.at);
    all[key] = board.slice(0, KEEP);
    await store.saveHighScores(JSON.stringify(all));
    return { key, label: label(key), top: all[key].slice(0, 5), freshAt: at, bests: Object.fromEntries(entries.filter(e => e.dev).map(e => [e.dev, bests[e.dev] || 0])) };
  });
}

async function boards(store, game, dev) {
  const all = await read(store);
  return (BOARDS[game] || []).map(key => ({ key, label: label(key), top: publicList(all[key] || [], dev, null), best: (dev && ((all.bests || {})[key] || {})[dev]) || null }));
}

// Take a name off every board (the admin's "remove player").
async function forget(store, name) {
  const who = String(name).toLowerCase(), all = await read(store);
  for (const k of Object.keys(all)) {
    if (k === 'bests' || k === 'levels2') continue;
    for (const e of all[k].filter(e => e.name.toLowerCase() === who)) if (e.dev && all.bests && all.bests[k]) delete all.bests[k][e.dev];
    all[k] = all[k].filter(e => e.name.toLowerCase() !== who);
  }
  await store.saveHighScores(JSON.stringify(all));
}

module.exports = { record, boards, forget, label, devHash, publicList };
