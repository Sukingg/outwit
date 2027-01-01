// Offline (phone-to-phone) shell. Runs after the normal client (public/app.js and the game renderers) in the same page.
//
// The host phone runs the real room logic (lib/hub.js with an in-memory store) inside this page. The app's own
// network calls (`fetch('/api/room', ...)`) are intercepted: on the host they go straight to the hub, on a guest
// they travel over a WebRTC data channel to the host, which answers with that guest's own view only. Hidden
// information (hands, roles) is therefore only ever sent to the phone it belongs to.
(function () {
  'use strict';
  const { pack, unpack } = __req('tools/offline/sdp.js');
  const hub = __req('lib/hub.js');
  const jsQR = __req('vendor/jsQR.js');
  const QR = __req('node_modules/qrcode/lib/core/qrcode.js');

  S.catalog = hub.catalog();
  history.replaceState = () => {}; // the app rewrites the URL to /room/CODE, which would not open offline

  const OFF = { role: null, peers: [], pending: null, guest: null, seats: new Set() };
  const realFetch = window.fetch.bind(window);
  const BLOCKED_FOR_GUESTS = new Set(['create', 'visit', 'admin', 'feedback', 'daily']);
  const err = (msg, status = 400) => Object.assign(new Error(msg), { status });
  const json = (out, status = 200) => new Response(JSON.stringify(out), { status, headers: { 'Content-Type': 'application/json' } });
  const pollSoon = () => { try { if (S.code) { clearTimeout(pollTimer); pollTimer = setTimeout(poll, 50); } } catch {} };

  // ---------------------------------------------------------------- transport: where the app's requests go
  window.fetch = async function (url, opts) {
    const u = new URL(url, location.href);
    if (u.pathname !== '/api/room') return realFetch(url, opts);
    const body = opts && opts.body ? JSON.parse(opts.body) : Object.fromEntries(u.searchParams);
    const op = String(body.op || 'state');
    try {
      if (op === 'visit' || op === 'feedback' || op === 'admin' || op === 'daily') return json({ error: 'Not available offline' }, 400);
      if (OFF.role === 'guest') {
        if (op === 'catalog') return json({ games: hub.catalog() });
        const r = await guestCall(body);
        return json(r.out, r.status);
      }
      if (OFF.role !== 'host') throw err('Start or join a game first.');
      return json(await hub.handle(body));
    } catch (e) { return json({ error: e.message }, e.status || 400); }
  };

  // Host side: a request from a guest's phone. The guest's identity is the channel it came in on, never what it claims.
  async function hostHandle(peer, body) {
    const op = String(body.op || 'state');
    if (BLOCKED_FOR_GUESTS.has(op)) throw err('Not available offline');
    const b = { ...body, code: S.code };
    if (op === 'join') {
      // taking your old seat back is fine, but only a seat that was handed to a phone here, and is not held by a live connection now
      // (so a guest can never claim the host's own seat)
      if (b.playerId && !(OFF.seats.has(b.playerId) && !OFF.peers.some(p => p !== peer && p.pid === b.playerId && p.open))) delete b.playerId;
    } else if (op !== 'catalog') b.playerId = peer.pid || '';
    const out = await hub.handle(b);
    if (op === 'join' && out.joined) {
      const first = peer.pid !== out.joined.playerId;
      peer.pid = out.joined.playerId; OFF.seats.add(peer.pid);
      peer.name = (out.room.players.find(p => p.id === peer.pid) || {}).name || 'A player';
      if (first) toast(peer.name + ' joined');
    }
    pollSoon();
    return out;
  }

  function send(dc, m) { try { if (dc.readyState === 'open') dc.send(JSON.stringify(m)); } catch {} }

  // ---------------------------------------------------------------- WebRTC with a hand-carried handshake
  const RTC_CFG = { iceServers: [], iceCandidatePoolSize: 0 }; // no STUN: host candidates only
  const gather = pc => new Promise(done => {
    if (pc.iceGatheringState === 'complete') return done();
    const t = setTimeout(done, 4000);
    pc.addEventListener('icegatheringstatechange', () => { if (pc.iceGatheringState === 'complete') { clearTimeout(t); done(); } });
  });
  const opened = dc => new Promise((ok, bad) => {
    if (dc.readyState === 'open') return ok();
    dc.addEventListener('open', ok, { once: true });
    dc.addEventListener('close', () => bad(err('The connection closed')), { once: true });
  });

  // HOST: make an offer for one more phone. Returns the text to show as a QR. The phone is attached once its answer is accepted.
  async function newOffer() {
    if (OFF.role !== 'host') throw err('Host a game first');
    if (OFF.pending) { try { OFF.pending.pc.close(); } catch {} }
    const pc = new RTCPeerConnection(RTC_CFG);
    const dc = pc.createDataChannel('outwit');
    const peer = { pc, dc, pid: null, name: '', open: false, seen: Date.now() };
    OFF.pending = peer;
    await pc.setLocalDescription(await pc.createOffer());
    await gather(pc);
    return pack('o', pc.localDescription.sdp);
  }
  async function acceptAnswer(text) {
    const peer = OFF.pending;
    if (!peer) throw err('Make an offer first');
    const { kind, sdp } = unpack(text);
    if (kind !== 'a') throw err('That is a host code. Scan the code on the joining phone instead.');
    await peer.pc.setRemoteDescription({ type: 'answer', sdp });
    OFF.pending = null;
    peer.dc.onmessage = async e => {
      peer.seen = Date.now();
      let m; try { m = JSON.parse(e.data); } catch { return; }
      if (m.t !== 'req') return;
      try { send(peer.dc, { t: 'res', id: m.id, status: 200, out: await hostHandle(peer, m.body || {}) }); }
      catch (x) { send(peer.dc, { t: 'res', id: m.id, status: x.status || 400, out: { error: x.message } }); }
    };
    peer.dc.onclose = () => lost(peer);
    peer.pc.onconnectionstatechange = () => { if (['failed', 'closed'].includes(peer.pc.connectionState)) lost(peer); };
    await Promise.race([opened(peer.dc), new Promise((_, bad) => setTimeout(() => bad(err('No connection after 25 seconds')), 25000))]);
    peer.open = true; peer.seen = Date.now();
    OFF.peers.push(peer);
    send(peer.dc, { t: 'hello', code: S.code });
    renderSoon();
    return peer;
  }
  function lost(peer) {
    if (!peer.open) return;
    peer.open = false;
    try { peer.pc.close(); } catch {}
    if (peer.name) toast(peer.name + ' lost connection. Tap Add a player to bring them back.');
    renderSoon();
  }
  const renderSoon = () => { try { if (S.state) render(); } catch {} };

  // GUEST: take the host's offer, return the answer to show back as a QR.
  async function guestAnswer(text) {
    const { kind, sdp } = unpack(text);
    if (kind !== 'o') throw err('That is a joining-phone code. Scan the code on the host phone instead.');
    if (OFF.guest) { try { OFF.guest.pc.close(); } catch {} }
    const pc = new RTCPeerConnection(RTC_CFG);
    const g = OFF.guest = { pc, dc: null, pending: new Map(), seq: 0, seen: Date.now(), gone: false, visibleSince: Date.now() };
    OFF.role = 'guest';
    g.ready = new Promise(ok => { pc.ondatachannel = e => { g.dc = e.channel; wireGuest(g); ok(); }; });
    pc.onconnectionstatechange = () => { if (['failed', 'closed', 'disconnected'].includes(pc.connectionState)) hostGone(g, 'Lost the connection to the host phone.'); };
    await pc.setRemoteDescription({ type: 'offer', sdp });
    await pc.setLocalDescription(await pc.createAnswer());
    await gather(pc);
    return pack('a', pc.localDescription.sdp);
  }
  function wireGuest(g) {
    g.dc.onmessage = e => {
      g.seen = Date.now();
      let m; try { m = JSON.parse(e.data); } catch { return; }
      if (m.t === 'res') { const p = g.pending.get(m.id); if (p) { g.pending.delete(m.id); clearTimeout(p.t); p.ok({ status: m.status, out: m.out }); } }
      else if (m.t === 'hello') { g.code = m.code; if (g.onHello) g.onHello(m.code); }
      else if (m.t === 'bye') hostGone(g, 'The host ended the game.');
    };
    g.dc.onclose = () => hostGone(g, 'Lost the connection to the host phone.');
  }
  function guestCall(body) {
    const g = OFF.guest;
    if (!g || g.gone || !g.dc || g.dc.readyState !== 'open') return Promise.reject(err('Not connected to the host'));
    return new Promise((ok, bad) => {
      const id = ++g.seq;
      const t = setTimeout(() => { g.pending.delete(id); bad(err('The host is not answering')); }, 12000);
      g.pending.set(id, { ok, t });
      send(g.dc, { t: 'req', id, body });
    });
  }
  function hostGone(g, why) {
    if (g.gone) return;
    g.gone = true;
    try { g.pc.close(); } catch {}
    for (const p of g.pending.values()) { clearTimeout(p.t); p.ok({ status: 503, out: { error: why } }); }
    if (!g.ready || !g.code) return; // never got as far as a game
    S.state = null; S.code = null; S.playerId = null; clearTimeout(pollTimer); keepAwake(false); OFF.role = null;
    closeWinner();
    render();
    const bg = modal(h('h3', null, 'Disconnected from the host'), h('p', null, why),
      h('p', { class: 'muted small' }, 'The game cannot carry on without the host phone. If the host is still there, ask them to tap "Add a player", then tap "Join a game" here and scan again. You will get your old seat back if you use the same name.'),
      h('div', { class: 'row' }, h('button', { onclick: () => bg.remove() }, 'OK')));
    bg.onclick = null;
  }
  // Watchdogs: drop a phone that has gone silent (the channel can stay "open" for a long time after a phone vanishes).
  document.addEventListener('visibilitychange', () => { if (OFF.guest) OFF.guest.visibleSince = Date.now(); });
  setInterval(() => {
    const now = Date.now();
    for (const p of OFF.peers) if (p.open && now - p.seen > 45000) { try { p.dc.close(); } catch {} lost(p); }
    const g = OFF.guest;
    if (g && !g.gone && OFF.role === 'guest' && !document.hidden && now - Math.max(g.seen, g.visibleSince) > 15000) hostGone(g, 'The host phone stopped answering.');
  }, 3000);

  // ---------------------------------------------------------------- QR: show and scan
  function qrSvg(text) {
    const q = QR.create(text, { errorCorrectionLevel: 'L' }).modules, n = q.size;
    let d = '';
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.get(r, c)) d += `M${c + 4} ${r + 4}h1v1h-1z`;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n + 8} ${n + 8}" shape-rendering="crispEdges" role="img" aria-label="QR code"><rect width="100%" height="100%" fill="#fff"/><path d="${d}" fill="#000"/></svg>`;
  }
  async function openCamera() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error('This browser has no camera access here.');
    return navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false });
  }
  const stopCamera = s => { if (s) s.getTracks().forEach(t => t.stop()); };
  // A live camera view that calls onText(text) once it sees a QR code for which accept(text) is true.
  function scanner(stream, accept, onText) {
    const video = h('video', { playsinline: true, muted: true, autoplay: true });
    video.muted = true; video.srcObject = stream; video.play().catch(() => {});
    const canvas = document.createElement('canvas'), ctx = canvas.getContext('2d', { willReadFrequently: true });
    let done = false;
    const tick = setInterval(() => {
      if (done || video.readyState < 2 || !video.videoWidth) return;
      const w = Math.min(video.videoWidth, 800), hh = Math.round(w * video.videoHeight / video.videoWidth);
      canvas.width = w; canvas.height = hh;
      ctx.drawImage(video, 0, 0, w, hh);
      const hit = jsQR(ctx.getImageData(0, 0, w, hh).data, w, hh, { inversionAttempts: 'dontInvert' });
      if (hit && hit.data && accept(hit.data)) { done = true; clearInterval(tick); onText(hit.data); }
    }, 150);
    return { el: h('div', { class: 'scan' }, video, h('p', { class: 'muted small' }, 'Point the camera at the other phone’s code and hold steady.')), stop() { done = true; clearInterval(tick); } };
  }

  // ---------------------------------------------------------------- the screens
  const codeBox = text => h('div', { class: 'codebox' },
    h('label', null, 'Or type this code in by hand'),
    h('textarea', { readonly: true, rows: 3, onclick: e => e.target.select() }, text),
    h('button', { class: 'secondary tiny', onclick: () => { try { navigator.clipboard.writeText(text).then(() => toast('Copied'), () => toast('Select the text and copy it')); } catch { toast('Select the text and copy it'); } } }, 'Copy'));
  const pasteBox = (label, onText) => {
    const ta = h('textarea', { rows: 3, placeholder: 'Paste the code here', 'aria-label': label });
    return h('div', { class: 'codebox' }, h('label', null, label), ta, h('button', { class: 'secondary tiny', onclick: () => ta.value.trim() && onText(ta.value.trim()) }, 'Use this code'));
  };
  function steps() { // a modal whose body can be swapped; returns { set, close, bg }
    const body = h('div');
    const bg = modal(body);
    const box = { bg, set: (...n) => { body.innerHTML = ''; body.append(...n); }, closed: false, onclose: [] };
    box.close = () => { if (box.closed) return; box.closed = true; box.onclose.forEach(f => { try { f(); } catch {} }); bg.remove(); };
    new MutationObserver(() => { if (!document.body.contains(bg)) box.close(); }).observe(document.body, { childList: true });
    return box;
  }

  // Host: add one phone.
  async function addPlayerFlow() {
    const box = steps();
    let camera = null, sc = null, lastOffer = '';
    box.onclose.push(() => { stopCamera(camera); if (sc) sc.stop(); if (OFF.pending) { try { OFF.pending.pc.close(); } catch {} OFF.pending = null; } });
    const cancel = h('button', { class: 'ghost', onclick: () => box.close() }, 'Cancel');
    const start = async () => {
      box.set(h('h3', null, 'Add a player'), h('p', { class: 'muted' }, 'Getting a code ready…'));
      // Opening the camera first matters: browsers only reveal the real Wi-Fi address (not a hidden .local name) once the camera is allowed.
      if (!camera) { try { camera = await openCamera(); } catch (e) { camera = null; } }
      let offer;
      try { offer = await newOffer(); } catch (e) { return box.set(h('h3', null, 'Could not start'), h('p', null, e.message), h('div', { class: 'row' }, cancel)); }
      if (box.closed) return;
      lastOffer = offer;
      showOffer(offer);
    };
    const showOffer = offer => box.set(
      h('h3', null, 'Add a player'),
      h('p', null, h('b', null, '1. '), 'On their phone, open this page and tap ', h('b', null, 'Join a game'), ', then scan this code.'),
      h('div', { class: 'ol-qr', html: qrSvg(offer) }), codeBox(offer),
      h('div', { class: 'row' }, cancel, h('button', { onclick: () => showScan() }, '2. Scan their reply')));
    const showScan = async () => {
      if (!camera) { try { camera = await openCamera(); } catch {} }
      const status = h('p', { class: 'muted small' });
      const connect = async text => {
        try { box.set(h('h3', null, 'Connecting…'), h('p', { class: 'muted' }, 'This takes a few seconds.')); if (sc) sc.stop(); await acceptAnswer(text); stopCamera(camera); camera = null; box.close(); toast('Phone connected'); }
        catch (e) { box.set(h('h3', null, 'Could not connect'), h('p', null, e.message), h('p', { class: 'muted small' }, 'Both phones must be on the same Wi-Fi or hotspot. Try again with a fresh code.'), h('div', { class: 'row' }, cancel, h('button', { onclick: start }, 'Try again'))); }
      };
      const parts = [h('h3', null, 'Scan their reply'), h('p', null, h('b', null, '2. '), 'They will now show you a code. Scan it here.')];
      if (camera) { sc = scanner(camera, t => t.startsWith('OW1a~'), connect); parts.push(sc.el); }
      else parts.push(h('p', { class: 'err' }, 'The camera is not available, so type or paste their code instead.'));
      parts.push(status, pasteBox('Their reply code', connect), h('div', { class: 'row' }, cancel, h('button', { class: 'ghost', onclick: () => { if (sc) sc.stop(); showOffer(lastOffer); } }, 'Back')));
      box.set(...parts);
    };
    await start();
  }

  // Guest: join a host.
  async function joinFlow() {
    const box = steps();
    let camera = null, sc = null;
    box.onclose.push(() => { stopCamera(camera); if (sc) sc.stop(); });
    const cancel = h('button', { class: 'ghost', onclick: () => { box.close(); if (OFF.guest && !OFF.guest.code) { try { OFF.guest.pc.close(); } catch {} OFF.guest = null; OFF.role = null; } } }, 'Cancel');
    const got = async text => {
      try {
        box.set(h('h3', null, 'Working…'), h('p', { class: 'muted' }, 'Making your reply code.'));
        if (sc) sc.stop();
        const answer = await guestAnswer(text);
        stopCamera(camera); camera = null;
        const g = OFF.guest;
        g.onHello = code => { box.close(); toast('Connected to the host'); join(code); };
        box.set(h('h3', null, 'Show this to the host'), h('p', null, h('b', null, '2. '), 'Hold your screen up so the host can scan it with ', h('b', null, 'Scan their reply'), '.'),
          h('div', { class: 'ol-qr', html: qrSvg(answer) }), codeBox(answer), h('p', { class: 'muted small' }, 'Waiting for the host to scan…'), h('div', { class: 'row' }, cancel));
      } catch (e) { box.set(h('h3', null, 'That did not work'), h('p', null, e.message), h('div', { class: 'row' }, cancel, h('button', { onclick: begin }, 'Try again'))); }
    };
    const begin = async () => {
      try { camera = await openCamera(); } catch { camera = null; }
      const parts = [h('h3', null, 'Join a game'), h('p', null, h('b', null, '1. '), 'Scan the code on the host’s phone (they tap ', h('b', null, 'Add a player'), ').')];
      if (camera) { sc = scanner(camera, t => t.startsWith('OW1o~'), got); parts.push(sc.el); }
      else parts.push(h('p', { class: 'err' }, 'The camera is not available (it may need permission in your browser settings). Type or paste the host’s code instead.'));
      parts.push(pasteBox('The host’s code', got), h('div', { class: 'row' }, cancel));
      box.set(...parts);
    };
    await begin();
  }

  // The front page: no internet, so no room codes and no news, just host or join.
  homeView = function () {
    const nameIn = h('input', { id: 'name', placeholder: 'e.g. Sam', maxlength: 16, value: myName(), autocomplete: 'nickname' });
    const saveName = () => { const n = nameIn.value.trim(); if (!n) { toast('Add your name first'); nameIn.focus(); return false; } LS.set('name', n); return true; };
    const ok = !!window.RTCPeerConnection;
    const offlineNote = h('p', { class: 'muted small', id: 'cache-note' }, navigator.onLine ? 'Open this page once with a connection and it will be saved on this phone for next time.' : '');
    if ('serviceWorker' in navigator) navigator.serviceWorker.ready.then(() => { offlineNote.textContent = 'Saved on this phone: this page opens with no signal.'; }, () => {});
    return h('div', { class: 'home' },
      h('section', { class: 'hero' }, h('h1', null, 'Play together with no signal'),
        h('p', null, 'One phone hosts. The others join by scanning codes. Everyone needs to be on the same Wi-Fi or the host’s hotspot. No internet needed.')),
      h('section', { class: 'card entry' },
        h('div', { class: 'name-row' }, h('div', { class: 'me-row' }, h('button', { class: 'me-face', 'aria-label': 'Change your character', onclick: pickCharacter }, avatar(myLook(), 'big')), h('div', null, h('label', { for: 'name' }, 'Your name'), nameIn, h('button', { class: 'link', onclick: pickCharacter }, 'Change character')))),
        ok ? h('div', null, h('h3', null, 'Host a game'), h('p', null, 'Your phone runs the game and shows a code for each friend.'),
          h('button', { class: 'big', onclick: () => { if (!saveName()) return; OFF.role = 'host'; sendRaw({ type: 'create', name: myName() }).then(() => { if (!S.code) OFF.role = null; }); } }, 'Host a game')) : h('p', { class: 'err' }, 'This browser cannot make direct phone-to-phone connections.'),
        ok ? h('div', null, h('h3', null, 'Join a game'), h('p', null, 'Scan the host’s code with your camera.'), h('button', { class: 'big', onclick: () => { if (saveName()) joinFlow(); } }, 'Join a game')) : null,
        offlineNote),
      h('p', { class: 'muted small' }, 'Prototype. Games available: ' + S.catalog.map(g => g.name).join(', ') + '.'));
  };

  // The lobby: replace the online invite box with "Add a player" for the host.
  const baseRoomView = roomView;
  roomView = function (st, isHost) {
    const el = baseRoomView(st, isHost);
    const r = st.room, sel = S.catalog.find(g => g.id === r.selected) || S.catalog[0];
    const cap = sel ? Math.min(sel.maxPlayers, (r.choice && r.choice.maxPlayers) || sel.maxPlayers) : 8;
    const open = OFF.peers.filter(p => p.open);
    const panel = OFF.role === 'host'
      ? h('section', { class: 'card host-panel' },
          h('h3', null, 'Add players'),
          h('p', { class: 'muted small' }, `${r.players.length} of ${cap} seats taken. Each friend needs to scan a code from this phone, one at a time. Keep this phone awake and this page open.`),
          h('button', { class: 'big', disabled: r.players.length >= cap, onclick: addPlayerFlow }, r.players.length >= cap ? 'Table is full' : 'Add a player'),
          open.length ? h('p', { class: 'muted small' }, 'Connected phones: ' + open.map(p => p.name || '…').join(', ')) : null)
      : h('section', { class: 'card host-panel' }, h('h3', null, 'Connected'), h('p', { class: 'muted small' }, 'You are playing directly on the host’s phone, with no internet. If the host leaves, the game ends.'));
    el.prepend(panel);
    return el;
  };
  copyInvite = () => toast(OFF.role === 'host' ? 'Use “Add a player” to bring a phone in' : 'Only the host can add players');

  const baseLeave = leaveRoom;
  leaveRoom = async function () {
    if (OFF.role === 'host') {
      for (const p of OFF.peers) send(p.dc, { t: 'bye' });
      await new Promise(r => setTimeout(r, 150));
      try { await baseLeave(); } catch {}
      for (const p of OFF.peers) { p.open = false; try { p.pc.close(); } catch {} }
      if (OFF.pending) { try { OFF.pending.pc.close(); } catch {} }
      OFF.peers = []; OFF.pending = null;
    } else {
      try { await baseLeave(); } catch {}
      if (OFF.guest) { OFF.guest.gone = true; try { OFF.guest.pc.close(); } catch {} OFF.guest = null; }
    }
    OFF.role = null;
  };

  // A small door for automated tests: the same functions the screens use, without the camera.
  window.Offline = { OFF, hub, newOffer, acceptAnswer, guestAnswer, pack, unpack, qrSvg, scanner, jsQR,
    hostCreate: async name => { LS.set('name', name); OFF.role = 'host'; await sendRaw({ type: 'create', name }); },
    guestOnHello: f => { OFF.guest.onHello = f; } };

  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('/play-offline-sw.js').catch(() => {});
  render();
})();
