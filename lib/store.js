// Room storage. In memory for local play; Upstash Redis (REST) when its env vars are set, e.g. on Vercel.
const TTL_S = 6 * 60 * 60; // rooms expire after 6 idle hours
const RESULTS_KEEP = 3000; // newest finished games kept for win rates
const FEEDBACK_KEEP = 500; // newest suggestions kept
const PLAYS_KEEP = 3000; // newest games kept for the player map

function redisEnv() {
  const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
  return url && token ? { url, token } : null;
}

function memoryStore() {
  const rooms = new Map(), seen = new Map(), locks = new Map(), counts = new Map(), notes = [], log = [], devs = new Map(), perDay = new Map(), played = new Map(), res = []; let high = null, dailySet = null, dailyLog = null;
  return {
    kind: 'memory',
    async count(key) { const n = (counts.get(key) || 0) + 1; counts.set(key, n); return n; },
    async addFeedback(json) { notes.unshift(json); notes.length = Math.min(notes.length, FEEDBACK_KEEP); },
    async feedback() { return notes.slice(); },
    async replaceFeedback(list) { notes.length = 0; notes.push(...list); },
    async removeDevice(id) { devs.delete(id); },
    async replacePlays(list) { log.length = 0; log.push(...list); },
    async replaceResults(list) { res.length = 0; res.push(...list); },
    async device(id) { return devs.get(id) || null; },
    async saveDevice(id, json) { devs.set(id, json); },
    async deviceCount() { return devs.size; },
    async devices() { return Object.fromEntries(devs); },
    async countDay(day) { perDay.set(day, (perDay.get(day) || 0) + 1); },
    async days() { return Object.fromEntries(perDay); },
    async addPlay(json) { log.unshift(json); log.length = Math.min(log.length, PLAYS_KEEP); },
    async plays() { return log.slice(); },
    async addResult(json) { res.unshift(json); res.length = Math.min(res.length, RESULTS_KEEP); },
    async results() { return res.slice(); },
    async highScores() { return high; },
    async saveHighScores(json) { high = json; },
    async dailySet() { return dailySet; },
    async saveDailySet(json) { dailySet = json; },
    async dailyLog() { return dailyLog; },
    async saveDailyLog(json) { dailyLog = json; },
    async countGame(field) { played.set(field, (played.get(field) || 0) + 1); },
    async gameCounts() { return Object.fromEntries(played); },
    async roomCodes() { return [...rooms].filter(([, r]) => r.exp > Date.now()).map(([code]) => code); },
    async remove(code) { rooms.delete(code); seen.delete(code); },
    async get(code) { const r = rooms.get(code); return r && r.exp > Date.now() ? r.json : null; },
    async set(code, json) { rooms.set(code, { json, exp: Date.now() + TTL_S * 1000 }); },
    async exists(code) { return !!(await this.get(code)); },
    async touch(code, pid) { (seen.get(code) || seen.set(code, new Map()).get(code)).set(pid, Date.now()); },
    async presence(code) { return Object.fromEntries(seen.get(code) || []); },
    async lock(code, fn) { // serialise writes per room
      const prev = locks.get(code) || Promise.resolve();
      let release; const mine = new Promise(r => (release = r));
      locks.set(code, prev.then(() => mine));
      await prev;
      try { return await fn(); } finally { release(); if (locks.get(code) === mine) locks.delete(code); }
    },
  };
}

// With automaticDeserialization off, HGETALL comes back as a flat [field, value, ...] list.
function pairs(h) {
  if (!h) return {};
  return Array.isArray(h) ? Object.fromEntries(Array.from({ length: h.length / 2 }, (_, i) => [h[2 * i], h[2 * i + 1]])) : h;
}

function redisStore({ url, token }) {
  const { Redis } = require('@upstash/redis');
  const redis = new Redis({ url, token, automaticDeserialization: false });
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  return {
    kind: 'redis',
    async count(key) { const n = await redis.incr('count:' + key); if (n === 1) await redis.expire('count:' + key, 3600); return n; },
    async addFeedback(json) { await redis.lpush('feedback', json); await redis.ltrim('feedback', 0, FEEDBACK_KEEP - 1); },
    async feedback() { return redis.lrange('feedback', 0, -1); },
    async replaceFeedback(list) { await redis.del('feedback'); if (list.length) await redis.rpush('feedback', ...list); },
    async removeDevice(id) { await redis.hdel('devices', id); },
    async replacePlays(list) { await redis.del('plays'); if (list.length) await redis.rpush('plays', ...list); },
    async replaceResults(list) { await redis.del('results'); if (list.length) await redis.rpush('results', ...list); },
    async device(id) { return redis.hget('devices', id); },
    async saveDevice(id, json) { await redis.hset('devices', { [id]: json }); },
    async deviceCount() { return redis.hlen('devices'); },
    async devices() { return pairs(await redis.hgetall('devices')); },
    async countDay(day) { await redis.hincrby('visits:days', day, 1); },
    async days() { return pairs(await redis.hgetall('visits:days')); },
    async addPlay(json) { await redis.lpush('plays', json); await redis.ltrim('plays', 0, PLAYS_KEEP - 1); },
    async plays() { return redis.lrange('plays', 0, -1); },
    async addResult(json) { await redis.lpush('results', json); await redis.ltrim('results', 0, RESULTS_KEEP - 1); },
    async results() { return redis.lrange('results', 0, -1); },
    async highScores() { return redis.get('highscores'); },
    async saveHighScores(json) { await redis.set('highscores', json); },
    async dailySet() { return redis.get('daily-set'); },
    async saveDailySet(json) { await redis.set('daily-set', json); },
    async dailyLog() { return redis.get('daily-log'); },
    async saveDailyLog(json) { await redis.set('daily-log', json); },
    async countGame(field) { await redis.hincrby('games:counts', field, 1); },
    async gameCounts() { return pairs(await redis.hgetall('games:counts')); },
    async roomCodes() { // only the admin page asks, so walking the keys is cheap enough
      const codes = new Set(); let cursor = '0';
      do {
        const [next, keys] = await redis.scan(cursor, { match: 'room:*', count: 500 });
        keys.forEach(k => codes.add(k.slice('room:'.length))); cursor = String(next);
      } while (cursor !== '0');
      return [...codes];
    },
    async remove(code) { await redis.del('room:' + code, 'seen:' + code); },
    async get(code) { return redis.get('room:' + code); },
    async set(code, json) { await redis.set('room:' + code, json, { ex: TTL_S }); },
    async exists(code) { return (await redis.exists('room:' + code)) === 1; },
    async touch(code, pid) { await redis.hset('seen:' + code, { [pid]: Date.now() }); await redis.expire('seen:' + code, TTL_S); },
    async presence(code) {
      return Object.fromEntries(Object.entries(pairs(await redis.hgetall('seen:' + code))).map(([k, v]) => [k, Number(v)]));
    },
    async lock(code, fn) {
      const key = 'lock:' + code, id = Math.random().toString(36).slice(2);
      for (let i = 0; i < 150; i++) {
        if (await redis.set(key, id, { nx: true, px: 15000 })) {
          try { return await fn(); } finally { if ((await redis.get(key)) === id) await redis.del(key); }
        }
        await sleep(50 + Math.random() * 50);
      }
      throw new Error('The room is busy. Try again.');
    },
  };
}

let store;
function getStore() { return (store ||= redisEnv() ? redisStore(redisEnv()) : memoryStore()); }
module.exports = { getStore };
