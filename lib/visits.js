// Who has been here, counted per device: a random id the browser keeps, never an IP address.
const crypto = require('crypto');

const MAX_DEVICES = 5000;
const cleanId = id => (/^[a-z0-9-]{8,40}$/i.test(String(id || '')) ? String(id) : null);

function deviceType(ua = '') {
  const os = /iPhone/.test(ua) ? 'iPhone' : /iPad/.test(ua) ? 'iPad' : /Android/.test(ua) ? 'Android' : /Mac OS X/.test(ua) ? 'Mac' : /Windows/.test(ua) ? 'Windows' : /Linux/.test(ua) ? 'Linux' : 'Other';
  const browser = /Edg\//.test(ua) ? 'Edge' : /Firefox\/|FxiOS/.test(ua) ? 'Firefox' : /Chrome\/|CriOS/.test(ua) ? 'Chrome' : /Safari\//.test(ua) ? 'Safari' : 'browser';
  return `${os} · ${browser}`;
}

// kind: 'view' (opened the site), 'host' (made a room) or 'join' (joined one). Never gets in the way of playing.
async function record(store, kind, { device, name, ua, country }, now) {
  const id = cleanId(device);
  if (!id) return;
  try {
    let d = JSON.parse((await store.device(id)) || 'null');
    if (!d) {
      if ((await store.deviceCount()) >= MAX_DEVICES) return;
      d = { first: now, views: 0, hosted: 0, joined: 0, names: [] };
    }
    d.last = now; d.type = deviceType(ua);
    if (/^[A-Z]{2}$/.test(country || '')) d.country = country; // two letters from the host's edge network, never the address
    if (kind === 'view') { d.views++; await store.countDay(new Date(now).toISOString().slice(0, 10)); }
    else d[kind === 'host' ? 'hosted' : 'joined']++;
    const n = String(name || '').trim().slice(0, 16);
    if (n) d.names = [n, ...d.names.filter(x => x !== n)].slice(0, 5);
    await store.saveDevice(id, JSON.stringify(d));
  } catch (e) { console.error('visit not recorded:', e.message); }
}

async function report(store) {
  const devices = Object.entries(await store.devices()).map(([id, json]) => ({ id, ...JSON.parse(json) })).sort((a, b) => b.last - a.last);
  const days = Object.entries(await store.days()).map(([day, n]) => ({ day, views: Number(n) })).sort((a, b) => b.day.localeCompare(a.day)).slice(0, 30);
  const suggestions = (await store.feedback()).map(x => JSON.parse(x));
  return { devices, days, suggestions };
}

// Compare hashes so the time taken says nothing about how close a guess was.
const hash = s => crypto.createHash('sha256').update(String(s)).digest();
const passwordOk = (given, real) => !!real && crypto.timingSafeEqual(hash(given), hash(real));

module.exports = { record, report, passwordOk, cleanId, deviceType };
