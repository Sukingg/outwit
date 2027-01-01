// End-to-end check of the offline prototype in headless Chrome: a host page and three guest pages connect over
// loopback WebRTC using the compact handshake text (the camera is bypassed), then play Bridge bids.
//   npm run build:offline && node test/offline-e2e.js      (DEBUG=1 for extra output)
// Not part of `npm test` (needs Chrome). Set CHROME to override the path.
const assert = require('assert');
const { serve, sleep, launchChrome } = require('./offline-lib');

(async () => {
  const srv = await serve(), base = 'http://localhost:' + srv.address().port;
  let ok = false, L = null;
  try {
    L = await launchChrome(9333, base);
    const pages = L.pages, open = L.open;
    const host = await open();
    await host.eval('Offline.hostCreate("Hosty")');
    await host.until('S.code && S.state');
    const names = ['Ann', 'Ben', 'Cy'], guests = [];
    for (const name of names) {
      const g = await open();
      await g.eval(`LS.set('name', ${JSON.stringify(name)}); 0`);
      const offer = await host.eval('Offline.newOffer()');
      console.log('offer text', offer.length, 'chars');
      assert(offer.length < 400, 'offer should be compact');
      const answer = await g.eval(`Offline.guestAnswer(${JSON.stringify(offer)})`);
      console.log('answer text', answer.length, 'chars');
      await g.eval(`Offline.guestOnHello(code => join(code)); 0`);
      await host.eval(`Offline.acceptAnswer(${JSON.stringify(answer)}).then(() => 1)`);
      await g.until('S.state && S.state.room && S.playerId');
      guests.push(g);
    }
    if (process.env.DEBUG) console.log(await host.eval(`(async()=>{ const r = await fetch('/api/room?'+new URLSearchParams({op:'state',code:S.code,playerId:S.playerId,etag:''})); return JSON.stringify([polling, document.hidden, S.etag, (await r.json())]).slice(0,600) })()`));
    await host.until('S.state.room.players.length === 4');
    // everyone sees the same 4 names
    for (const g of guests) await g.until('S.state.room.players.length === 4');
    for (const g of guests) assert.deepStrictEqual(await g.eval('S.state.room.players.map(p => p.name).sort()'), ['Ann', 'Ben', 'Cy', 'Hosty']);
    console.log('4 players in the lobby');
    // the host picks Bridge and starts
    await host.eval(`sendRaw({ type: 'select', gameId: 'bridge' })`);
    await host.eval(`sendRaw({ type: 'start' })`);
    for (const p of [host, ...guests]) await p.until('S.state.game && S.state.game.id === "bridge"');
    // hidden information: every phone sees only its own hand, and the raw messages a guest receives hold nobody else's cards
    const all = [host, ...guests];
    const mine = await Promise.all(all.map(p => p.eval('JSON.stringify(S.state.game.view.hand)')));
    assert(mine.every(m => m && m !== 'null' && JSON.parse(m).length === 13), 'each player has 13 cards');
    const views = await Promise.all(all.map(p => p.eval('JSON.stringify(S.state)')));
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if (i !== j) for (const c of JSON.parse(mine[j])) {
      if (JSON.parse(mine[i]).some(x => x.r === c.r && x.s === c.s)) continue; // cannot happen in one deck
      assert(!views[i].includes(JSON.stringify(c)), `phone ${i} must not see phone ${j}'s card ${JSON.stringify(c)}`);
    }
    console.log('hands are private (no other hand appears anywhere in a phone\'s state)');
    // play a few bids, each on the phone of whoever's turn it is
    const calls = [{ type: 'bid', level: 1, strain: 'C' }, { type: 'bid', level: 1, strain: 'D' }, { type: 'pass' }, { type: 'pass' }, { type: 'pass' }];
    const ids = await Promise.all(all.map(p => p.eval('S.playerId')));
    for (const call of calls) {
      const who = await host.eval('S.state.game.view.turn');
      const i = ids.indexOf(who); assert(i >= 0, 'someone is up');
      await all[i].eval(`act(${JSON.stringify(call)})`);
      await all[(i + 1) % 4].until(`S.state.game.view.auction.length >= ${calls.indexOf(call) + 1}`); // the next phone sees it
    }
    const auction = JSON.parse(await guests[0].eval('JSON.stringify(S.state.game.view.auction)'));
    console.log('auction seen by a guest:', auction.map(a => a.call).join(' '));
    assert.strictEqual(auction.map(a => a.call).join(), '1C,1D,P,P,P');
    await all[0].until('S.state.game.view.phase === "call"');
    console.log('auction closed, phase:', await guests[1].eval('S.state.game.view.phase'));
    // an out-of-turn move is refused by the host engine
    const wrong = await all[ids.indexOf(await host.eval('S.state.game.view.turn')) ^ 1].eval(`(async () => { const r = await fetch('/api/room', { method: 'POST', body: JSON.stringify({ op: 'action', code: S.code, playerId: S.playerId, data: { type: 'pass' } }) }); return r.status; })()`);
    assert(wrong >= 400, 'out of turn is refused');
    // a guest cannot impersonate someone else: a forged playerId is ignored
    const forged = await guests[0].eval(`(async () => { const other = S.state.room.players.find(p => p.id !== S.playerId).id; const r = await fetch('/api/room', { method: 'POST', body: JSON.stringify({ op: 'state', code: S.code, playerId: other }) }); return (await r.json()).you === S.playerId; })()`);
    assert(forged, 'identity comes from the channel');
    // host leaves: guests get a clear message
    await host.eval('leaveRoom()');
    await guests[0].until('document.body.innerText.includes("Disconnected from the host")');
    console.log('guest saw the host-left message');
    ok = true;
  } catch (e) { console.error('FAILED', e); if (process.env.DEBUG) for (const p of pages) console.error(p.logs.slice(-8), await p.eval('JSON.stringify({polling, hidden:document.hidden, timer:!!pollTimer, etag:S.etag, code:S.code, role:Offline.OFF.role, peers:Offline.OFF.peers.length, players:S.state&&S.state.room.players.map(p=>p.name+p.connected)})').catch(x=>String(x))); }
  if (L) await L.close(); srv.close();
  console.log(ok ? 'offline e2e OK' : 'offline e2e FAILED'); process.exit(ok ? 0 : 1);
})();
