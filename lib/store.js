// Room storage. In memory for local play; Upstash Redis (REST) when its env vars are set, e.g. on Vercel.
const TTL_S = 6 * 60 * 60; // rooms expire after 6 idle hours
const FEEDBACK_KEEP = 500; // newest suggestions kept

function redisEnv() {
  const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
  return url && token ? { url, token } : null;
}

function memoryStore() {
  const rooms = new Map(), seen = new Map(), locks = new Map(), counts = new Map(), notes = [];
  return {
    kind: 'memory',
    async count(key) { const n = (counts.get(key) || 0) + 1; counts.set(key, n); return n; },
    async addFeedback(json) { notes.unshift(json); notes.length = Math.min(notes.length, FEEDBACK_KEEP); },
    async feedback() { return notes.slice(); },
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

function redisStore({ url, token }) {
  const { Redis } = require('@upstash/redis');
  const redis = new Redis({ url, token, automaticDeserialization: false });
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  return {
    kind: 'redis',
    async count(key) { const n = await redis.incr('count:' + key); if (n === 1) await redis.expire('count:' + key, 3600); return n; },
    async addFeedback(json) { await redis.lpush('feedback', json); await redis.ltrim('feedback', 0, FEEDBACK_KEEP - 1); },
    async feedback() { return redis.lrange('feedback', 0, -1); },
    async get(code) { return redis.get('room:' + code); },
    async set(code, json) { await redis.set('room:' + code, json, { ex: TTL_S }); },
    async exists(code) { return (await redis.exists('room:' + code)) === 1; },
    async touch(code, pid) { await redis.hset('seen:' + code, { [pid]: Date.now() }); await redis.expire('seen:' + code, TTL_S); },
    async presence(code) {
      // With automaticDeserialization off, HGETALL comes back as a flat [field, value, ...] list.
      const h = await redis.hgetall('seen:' + code) || [];
      const pairs = Array.isArray(h) ? Array.from({ length: h.length / 2 }, (_, i) => [h[2 * i], h[2 * i + 1]]) : Object.entries(h);
      return Object.fromEntries(pairs.map(([k, v]) => [k, Number(v)]));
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
