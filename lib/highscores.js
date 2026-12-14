// High scores for the memory games' 5-round games: one shared top ten per board, kept for good.
// A board is a game and its way of playing ("flag-memory:5", "pattern-memory:5:hard"); 3-round games don't count.
const KEEP = 10;
const NAMES = { 'flag-memory': 'Flag Memory', 'pattern-memory': 'Pattern Memory' };
const BOARDS = { 'flag-memory': ['flag-memory:5'], 'pattern-memory': ['pattern-memory:5:standard', 'pattern-memory:5:hard'] };

const label = key => { const [game, , mode] = key.split(':'); return NAMES[game] + (mode ? ' · ' + mode[0].toUpperCase() + mode.slice(1) : ''); };
const read = async store => { try { return JSON.parse((await store.highScores()) || '{}') || {}; } catch { return {}; } };

// Add one finished game: [{ name, score }] for everyone at the table. Returns the top five and which of these just got in.
async function record(store, key, entries, at) {
  return store.lock('highscores', async () => {
    const all = await read(store), names = entries.map(e => e.name);
    const board = (all[key] || []).concat(entries.filter(e => e.score > 0).map(e => ({ name: e.name, score: e.score, at, with: names.filter(n => n !== e.name) })));
    board.sort((a, b) => b.score - a.score || a.at - b.at);
    all[key] = board.slice(0, KEEP);
    await store.saveHighScores(JSON.stringify(all));
    const top = all[key].slice(0, 5);
    return { key, label: label(key), top, fresh: top.filter(t => t.at === at).map(t => t.name + '|' + t.at) };
  });
}

async function boards(store, game) {
  const all = await read(store);
  return (BOARDS[game] || []).map(key => ({ key, label: label(key), top: all[key] || [] }));
}

// Take a name off every board (the admin's "remove player").
async function forget(store, name) {
  const key = String(name).toLowerCase(), all = await read(store);
  for (const k of Object.keys(all)) all[k] = all[k].filter(e => e.name.toLowerCase() !== key).map(e => ({ ...e, with: e.with.filter(n => n.toLowerCase() !== key) }));
  await store.saveHighScores(JSON.stringify(all));
}

module.exports = { record, boards, forget, label };
