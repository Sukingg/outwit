// Room logic shared by the local server and the Vercel function. Stateless per request:
// every call loads the room from the store, applies one change under a lock, and saves it.
const crypto = require('crypto');
const { GAMES, list } = require('../games');
const { getStore } = require('./store');
const ai = require('./judge');
const { winners } = require('./winners');
const { turnFor } = require('./turns');
const visits = require('./visits');
const highscores = require('./highscores');
const dailyPuzzle = require('./daily');
const { finalScores, INDIVIDUAL } = require('./scoring');
const { gallery } = require('./gallery');
const { logPlay, logResult, socialMap, playerStats, activity, removePlayer } = require('./social');

// A phone polls every couple of seconds but is only recorded as "still here" every TOUCH_MS, to save Redis commands.
// ONLINE_MS leaves room for that gap plus a brief switch to another app.
const ONLINE_MS = 35000, TOUCH_MS = 12000, MAX_PLAYERS = 100; // no real room limit: each game sets its own, and a game with too many people simply can't start. This only stops abuse.
const CHARACTERS = 48, COLOURS = 8; // must match public/avatars.js
const within = (x, n) => Number.isInteger(x) && x >= 0 && x < n;
// A player's character and colour; anything unexpected falls back to a spread-out default.
const cleanLook = (l, i = 0) => (l && within(l.c, CHARACTERS) && within(l.k, COLOURS) ? { c: l.c, k: l.k } : { c: (i * 7) % CHARACTERS, k: i % COLOURS }); // step by 7: a different style each
const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';

class HttpError extends Error { constructor(status, msg) { super(msg); this.status = status; } }
const fail = (msg, status = 400) => { throw new HttpError(status, msg); };

// ---- (de)serialisation: game instances are plain fields + a class prototype; Sets need tagging
const replacer = (k, v) => (v instanceof Set ? { __set: [...v] } : v);
const reviver = (k, v) => (v && typeof v === 'object' && Array.isArray(v.__set) ? new Set(v.__set) : v);
function serialize(room) {
  const { game, ...rest } = room;
  return JSON.stringify({ ...rest, game: game && { id: game.id, playerIds: game.playerIds, state: game.inst } }, replacer);
}
function deserialize(json) {
  if (!json) return null;
  const r = JSON.parse(typeof json === 'string' ? json : JSON.stringify(json), reviver);
  if (!GAMES[r.selected]) r.selected = list[0].id;
  if (r.game && !GAMES[r.game.id]) r.game = null; // a game that has since been renamed or removed
  if (r.game) r.game = { id: r.game.id, playerIds: r.game.playerIds, inst: Object.assign(Object.create(GAMES[r.game.id].Class.prototype), r.game.state) };
  return r;
}

function catalog() {
  return list.map(g => ({ id: g.id, name: g.name, minPlayers: g.minPlayers, maxPlayers: g.maxPlayers, blurb: g.blurb, rules: g.rules, options: g.options, options2: g.options2, tag: g.tag }));
}

function online(room, presence, now) { return room.players.filter(p => now - (presence[p.id] || 0) < ONLINE_MS).map(p => p.id); }
function hostOf(room, on) { return on.includes(room.hostId) ? room.hostId : on[0] || room.hostId; }

function snapshot(room, pid, presence, now) {
  const on = online(room, presence, now);
  const hostId = hostOf(room, on);
  let view = null;
  if (room.game) {
    try { view = room.game.inst.view(pid); } catch (e) { view = { error: e.message }; }
  }
  if (view && !view.error && room.high && room.high.n === room.games && room.game.inst.phase === 'over') { const me = (room.players.find(p => p.id === pid) || {}).dev; view = { ...view, high: { label: room.high.label, top: highscores.publicList(room.high.top, me, room.high.freshAt), best: (room.high.bests || {})[me] || null } }; }
  return {
    etag: room.v + ':' + on.join(','),
    room: { code: room.code, hostId, selected: room.selected, ai: ai.enabled(), options: room.options || {}, choice: choiceInfo(room),
      players: room.players.map((p, i) => ({ id: p.id, name: p.name, look: cleanLook(p.look, i), connected: on.includes(p.id), inGame: !!(room.game && room.game.playerIds.includes(p.id)), wins: ((room.board || {})[p.id] || {}).w || 0, played: ((room.board || {})[p.id] || {}).p || 0 })) },
    you: pid,
    game: room.game ? { id: room.game.id, n: room.games || 0, view, winners: room.game.inst.phase === 'over' ? winners(room.game.id, room.game.inst) : null, turn: view && !view.error ? turnFor(room.game.id, room.game.inst, pid) : null } : null,
  };
}

const aiCtx = { judgeClue: (...a) => ai.judgeClue(...a), aiClue: (...a) => ai.aiClue(...a) };
function tickGame(room, now) { const g = room.game && room.game.inst; return !!(g && g.tick && g.tick(now)); }
// Async follow-ups a game owes after a move or timer (e.g. the AI's own clue). Loops in case one step leads to another.
async function settleGame(room) {
  const def = room.game && GAMES[room.game.id];
  let changed = false;
  for (let i = 0; i < 3 && def && def.settle; i++) { if (!(await def.settle(room.game.inst, aiCtx))) break; changed = true; tickGame(room, Date.now()); }
  return changed;
}
function needsTick(room, now) { const g = room.game && room.game.inst; const d = g && g.nextDeadline && g.nextDeadline(); return d != null && now >= d; }

// Games played: one per game from start to finish, however many hands or rounds it has.
const finished = inst => inst.phase === 'over' || !!(inst.result && inst.result.final);
async function countGame(store, field) {
  try { await store.countGame(field); } catch (e) { console.error('game not counted:', e.message); } // never in the way of playing
}
async function countIfFinished(store, room) {
  if (!room.game || room.counted === room.games || !finished(room.game.inst)) return;
  room.counted = room.games;
  await countGame(store, room.game.id + ':finished');
  const names = Object.fromEntries(room.players.map(p => [p.id, p.name]));
  let won = []; try { won = winners(room.game.id, room.game.inst); } catch {}
  room.board = room.board || {}; // this room's running score: games played and games won, by player
  for (const id of room.game.playerIds || []) { const b = room.board[id] || (room.board[id] = { w: 0, p: 0 }); b.p++; if (won.includes(id)) b.w++; }
  const inst = room.game.inst, key = inst.highKey && inst.highKey(), ids = (room.game.playerIds || []).filter(id => names[id]);
  const fs = finalScores(room.game.id, inst), extra = {};
  if (fs) {
    extra.scores = Object.fromEntries(ids.filter(id => id in fs).map(id => [names[id], fs[id]]));
    if (INDIVIDUAL.has(room.game.id)) extra.kind = room.game.id + ':' + inst.rounds + (room.game.id === 'pattern-memory' ? ':std' : ''); // scores of the same kind can be compared
  }
  if (key) { extra.board = key; extra.rounds = inst.rounds; }
  await logResult(store, room.game.id, (room.game.playerIds || []).map(id => names[id]).filter(Boolean), won.map(id => names[id]).filter(Boolean), Date.now(), extra);
  if (key) { try { room.high = { n: room.games, ...(await highscores.record(store, key, ids.map(id => ({ name: names[id], score: inst.score[id], dev: (room.players.find(p => p.id === id) || {}).dev })), Date.now())) }; } catch (e) { console.error('high score not saved:', e.message); } }
}

// What the admin page shows about rooms: names and progress only, never player ids or anything hidden in a game.
async function roomList(store, now) {
  const codes = (await store.roomCodes()).slice(0, 200);
  const rooms = await Promise.all(codes.map(async code => {
    const room = deserialize(await store.get(code));
    if (!room) return null;
    const seen = await store.presence(code);
    const game = room.game && GAMES[room.game.id];
    return {
      code, players: room.players.map(p => p.name), online: online(room, seen, now).length,
      game: game ? game.name : null, over: !!game && finished(room.game.inst),
      lastSeen: Math.max(0, ...Object.values(seen)),
    };
  }));
  return rooms.filter(Boolean).sort((a, b) => b.lastSeen - a.lastSeen);
}
async function gameStats(store) {
  const counts = await store.gameCounts();
  return list.map(g => ({ name: g.name, started: Number(counts[g.id + ':started'] || 0), finished: Number(counts[g.id + ':finished'] || 0) }))
    .sort((a, b) => b.finished - a.finished || b.started - a.started);
}

async function newCode(store) {
  for (let i = 0; i < 20; i++) {
    const code = Array.from({ length: 4 }, () => LETTERS[crypto.randomInt(LETTERS.length)]).join('');
    if (!(await store.exists(code))) return code;
  }
  fail('Could not make a room code, try again', 503);
}
const cleanName = n => String(n || '').trim().replace(/\s+/g, ' ').slice(0, 16) || fail('Enter a name');
const cleanCode = c => String(c || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4);

// What the host's pick comes to for the selected game: name, size note and seat limit (shown in the lobby).
function choiceInfo(room) {
  const def = GAMES[room.selected], c = def && chosen(def, room);
  return c ? { name: c.name, note: c.note, maxPlayers: c.maxPlayers || null } : null;
}
// The host's pick for a game with options, or its first choice.
const chosen = (def, room) => def.options && (def.options.combine ? def.options.combine((room.options || {})[def.id]) : (def.options.choices.find(c => c.id === (room.options || {})[def.id]) || def.options.choices[0]));

// One request = one op. Returns the caller's snapshot.
async function handle(input) {
  const store = getStore();
  const op = String(input.op || 'state');
  const now = Date.now();

  if (op === 'catalog') return { games: catalog() };
  if (op === 'daily') { try { const out = dailyPuzzle.check(String(input.day || ''), input.guesses, now, await dailyPuzzle.readSet(store), { practice: input.practice, past: !!input.past }); if (!input.practice && !input.past) await dailyPuzzle.logResult(store, String(input.day || ''), input.device, input.name, out, now); return out; } catch (e) { fail(e.message, e.status || 400); } }
  if (op === 'highscores') return { boards: await highscores.boards(store, String(input.game || ''), highscores.devHash(input.device)) };
  if (op === 'visit' || op === 'admin') {
    const who = crypto.createHash('sha256').update(String(input.ip || '')).digest('hex').slice(0, 16);
    if (op === 'visit') {
      if ((await store.count('visit:' + who)) <= 60) await visits.record(store, 'view', input, now);
      return { ok: true };
    }
    if (!process.env.ADMIN_KEY) fail('The admin page isn’t set up here.', 404);
    if (!visits.passwordOk(input.key, process.env.ADMIN_KEY)) {
      // only wrong guesses count towards the limit
      if ((await store.count('admin:' + who)) > 10) fail('Too many wrong passwords. Try again in an hour.', 429);
      fail('Wrong password', 403);
    }
    if (input.gallery) return { gallery: gallery() };
    if (input.map) return { map: await socialMap(store) };
    if (input.remove) {
      const target = cleanCode(input.remove);
      if (target.length === 4) await store.lock(target, () => store.remove(target)); // locked, so a move in flight can't bring it back
    }
    if (input.clearSuggestions) await store.replaceFeedback([]);
    if (input.deleteSuggestion) { // one note, found by when it was written and what it says
      const { at, text } = input.deleteSuggestion;
      await store.replaceFeedback((await store.feedback()).filter(x => { const s = JSON.parse(x); return !(s.at === at && s.text === text); }));
    }
    if (input.setDaily) { try { await dailyPuzzle.setDay(store, String(input.setDaily.day || ''), String(input.setDaily.equation || '').trim(), now); } catch (e) { fail(e.message, e.status || 400); } }
    if (input.removePlayer) await removePlayer(store, input.removePlayer);
    return { ...(await visits.report(store)), rooms: await roomList(store, now), games: await gameStats(store), playerStats: await playerStats(store), daily: dailyPuzzle.answers(now, await dailyPuzzle.readSet(store)), dailyPlayers: await dailyPuzzle.players(store), activity: await activity(store, Number(input.tz) || 0) };
  }
  if (op === 'feedback') {
    const text = String(input.text || '').trim().slice(0, 500);
    if (!text) fail('Write your suggestion first');
    // 5 an hour per address; only a short hash of the address is kept, and it expires with the counter
    const who = crypto.createHash('sha256').update(String(input.ip || '')).digest('hex').slice(0, 16);
    if ((await store.count('feedback:' + who)) > 5) fail('That’s plenty for now. Try again in an hour.', 429);
    await store.addFeedback(JSON.stringify({ at: new Date(now).toISOString(), name: String(input.name || '').trim().slice(0, 30), text }));
    return { thanks: true };
  }

  if (op === 'create') {
    const name = cleanName(input.name);
    const code = await newCode(store);
    const pid = crypto.randomBytes(12).toString('base64url');
    const room = { code, v: 1, hostId: pid, selected: list[0].id, players: [{ id: pid, name, look: cleanLook(input.look), dev: highscores.devHash(input.device) }], game: null };
    await store.set(code, serialize(room));
    await store.touch(code, pid);
    await visits.record(store, 'host', { ...input, name }, now);
    return { joined: { code, playerId: pid }, ...snapshot(room, pid, { [pid]: now }, now) };
  }

  const code = cleanCode(input.code);
  if (code.length !== 4) fail('Room codes are 4 letters');

  if (op === 'join') {
    const name = cleanName(input.name);
    const out = await store.lock(code, async () => {
      const room = deserialize(await store.get(code));
      if (!room) fail('No room with that code.', 404);
      let p = input.playerId && room.players.find(q => q.id === input.playerId);
      if (p) { p.name = name; if (input.look) p.look = cleanLook(input.look); if (highscores.devHash(input.device)) p.dev = highscores.devHash(input.device); }
      else {
        if (room.players.length >= MAX_PLAYERS) fail('Room is full.');
        p = { id: crypto.randomBytes(12).toString('base64url'), name, look: cleanLook(input.look, room.players.length), dev: highscores.devHash(input.device) };
        room.players.push(p);
      }
      room.v++; await store.set(code, serialize(room));
      return { room, pid: p.id, back: p.id === input.playerId };
    });
    if (!out.back) await visits.record(store, 'join', { ...input, name }, now); // a refresh isn't a new join
    await store.touch(code, out.pid);
    const presence = await store.presence(code);
    return { joined: { code, playerId: out.pid }, ...snapshot(out.room, out.pid, presence, now) };
  }

  const pid = String(input.playerId || '');
  if (op === 'state') {
    let room = deserialize(await store.get(code));
    if (!room) fail('This room has closed.', 404);
    if (!room.players.some(p => p.id === pid)) fail('You are not in this room.', 403);
    const presence = await store.presence(code);
    if (!(now - presence[pid] < TOUCH_MS)) await store.touch(code, pid); // also true the first time
    presence[pid] = now;
    if (needsTick(room, now)) {
      room = await store.lock(code, async () => {
        const r = deserialize(await store.get(code));
        if (!r) fail('This room has closed.', 404);
        const t = tickGame(r, Date.now()); const st = await settleGame(r);
        if (t || st) { await countIfFinished(store, r); r.v++; await store.set(code, serialize(r)); }
        return r;
      });
    }
    const snap = snapshot(room, pid, presence, now);
    return input.etag && input.etag === snap.etag ? { same: true } : snap;
  }

  if (op === 'leave') {
    await store.lock(code, async () => {
      const room = deserialize(await store.get(code));
      if (!room || !room.players.some(p => p.id === pid)) return; // already gone
      room.players = room.players.filter(p => p.id !== pid);
      if (!room.players.length) { await store.remove(code); return; } // nobody left: the room closes straight away
      // A running game can't carry on without one of its players, so everyone goes back to the lobby.
      if (room.game && room.game.playerIds.includes(pid) && room.game.inst.phase !== 'over') room.game = null;
      if (room.hostId === pid && room.players.length) {
        const on = online(room, await store.presence(code), now);
        room.hostId = on[0] || room.players[0].id;
      }
      room.v++; await store.set(code, serialize(room));
    });
    return { left: true };
  }

  // Writes
  let room;
  await store.lock(code, async () => {
    room = deserialize(await store.get(code));
    if (!room) fail('This room has closed.', 404);
    if (!room.players.some(p => p.id === pid)) fail('You are not in this room.', 403);
    const presence = await store.presence(code); presence[pid] = now;
    const on = online(room, presence, now);
    const isHost = hostOf(room, on) === pid;
    tickGame(room, now);
    switch (op) {
      case 'look':
        { const me = room.players.find(p => p.id === pid);
          if (input.look) me.look = cleanLook(input.look);
          if (input.name != null) me.name = cleanName(input.name); } // your name and character can be changed at any time, even mid-game
        break;
      case 'select':
        if (!isHost) fail('Only the host can pick the game', 403);
        if (!GAMES[input.gameId]) fail('Unknown game');
        room.selected = input.gameId; break;
      case 'option': {
        if (!isHost) fail('Only the host can change this', 403);
        const def = GAMES[room.selected];
        if (input.second) { // a game's second choice (Pattern Memory's scoring), stored under its own key
          if (!def.options2 || !def.options2.choices.some(c => c.id === input.choice)) fail('Unknown choice');
          room.options = { ...room.options, [def.id + ':2']: input.choice }; break;
        }
        if (!def.options) fail('Unknown choice');
        if (def.options.multi) { // a list of choices, each a real one, no repeats, at least one
          const ids = [].concat(input.choice == null ? [] : input.choice);
          if (!ids.length || ids.length > def.options.choices.length || ids.some(id => !def.options.choices.some(c => c.id === id))) fail('Unknown choice');
          const one = [...new Set(ids)];
          room.options = { ...room.options, [def.id]: one.length === 1 ? one[0] : one }; break;
        }
        if (!def.options.choices.some(c => c.id === input.choice)) fail('Unknown choice');
        room.options = { ...room.options, [def.id]: input.choice }; break;
      }
      case 'restart':
      case 'start': {
        if (!isHost) fail('Only the host can start', 403);
        if (op === 'restart') { if (!room.game) fail('No game to restart'); room.selected = room.game.id; }
        const def = GAMES[room.selected];
        const players = room.players.filter(p => on.includes(p.id));
        if (players.length < def.minPlayers) fail(`${def.name} needs at least ${def.minPlayers} players`);
        if (players.length > def.maxPlayers) fail(`${def.name} allows at most ${def.maxPlayers} players`);
        const choice = chosen(def, room);
        if (choice && choice.maxPlayers && players.length > choice.maxPlayers) fail(`The ${choice.name} ${def.options.label.toLowerCase()} is for up to ${choice.maxPlayers} players`);
        room.hostId = pid;
        room.games = (room.games || 0) + 1;
        room.game = { id: def.id, playerIds: players.map(p => p.id), inst: def.create(players.map(p => ({ id: p.id, name: p.name })), { ai: ai.enabled(), option: choice && choice.id, option2: def.options2 && (def.options2.choices.find(c => c.id === (room.options || {})[def.id + ':2']) || def.options2.choices[0]).id }) };
        await countGame(store, def.id + ':started');
        await logPlay(store, def.id, players.map((p, i) => ({ name: p.name, look: cleanLook(p.look, i) })), now);
        break;
      }
      case 'end':
        if (!isHost) fail('Only the host can end the game', 403);
        room.game = null; break;
      case 'kick': {
        if (!isHost || input.target === pid || on.includes(input.target)) fail('Can only remove players who are away', 403);
        room.players = room.players.filter(p => p.id !== input.target); break;
      }
      case 'action': {
        if (!room.game || !room.game.playerIds.includes(pid)) fail('You are not in this game', 403);
        const def = GAMES[room.game.id];
        let data = { ...(input.data || {}) };
        if (def.prepareAction) data = await def.prepareAction(room.game.inst, pid, data, aiCtx);
        room.game.inst.action(pid, data); // throws a plain Error on an illegal move
        break;
      }
      default: fail('Unknown request');
    }
    await settleGame(room);
    await countIfFinished(store, room);
    room.v++;
    await store.set(code, serialize(room));
  });
  return snapshot(room, pid, await store.presence(code), Date.now());
}

// Shared HTTP glue (Node req/res), used by server.js and api/room.js
async function httpHandler(req, res) {
  const url = new URL(req.url, 'http://x');
  let input = Object.fromEntries(url.searchParams);
  if (req.method === 'POST') {
    if (req.body && typeof req.body === 'object') input = { ...input, ...req.body };
    else {
      const raw = await new Promise((ok, bad) => { let d = ''; req.on('data', c => { d += c; if (d.length > 1e5) req.destroy(); }); req.on('end', () => ok(d)); req.on('error', bad); });
      try { input = { ...input, ...JSON.parse(raw || '{}') }; } catch { input = {}; }
    }
  }
  // set from the connection, never from what the client sent
  input.ua = String(req.headers['user-agent'] || '').slice(0, 300);
  input.ip = String(req.headers['x-forwarded-for'] || (req.socket && req.socket.remoteAddress) || '').split(',')[0].trim();
  let status = 200, body;
  try { body = await handle(input); }
  catch (e) { status = e.status || 400; body = { error: e.message || 'Something went wrong' }; if (!e.status && !(e instanceof Error)) console.error(e); }
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(body));
}

module.exports = { handle, httpHandler, serialize, deserialize, catalog };
