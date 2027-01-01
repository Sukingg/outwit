// Client core: connection, lobby, room, and a registry for game renderers.
const GameUI = {};
const S = { catalog: [], state: null, code: null, playerId: null, etag: null, local: {} };

function h(tag, attrs, ...kids) {
  const el = document.createElement(tag);
  if (attrs) for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
    else if (k === 'class') el.className = v;
    else if (k === 'html') el.innerHTML = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const c of kids.flat(Infinity)) {
    if (c == null || c === false) continue;
    el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
  return el;
}

function toast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg; t.classList.add('show');
  clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('show'), 3000);
}

// ---- transport: plain HTTP (works on serverless hosts). POST to act, poll to stay in sync.
const LS = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch {} } };
async function api(body) {
  const res = await fetch('/api/room', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const out = await res.json().catch(() => ({ error: 'Network error' }));
  if (!res.ok || out.error) { const e = new Error(out.error || 'Something went wrong'); e.status = res.status; throw e; }
  return out;
}
function applyState(msg) {
  if (!msg || msg.same) return;
  if (msg.joined) {
    S.code = msg.joined.code; S.playerId = msg.joined.playerId;
    LS.set('pid:' + S.code, S.playerId);
    if (location.pathname !== '/room/' + S.code) history.replaceState(null, '', '/room/' + S.code);
  }
  if (msg.room) {
    const v = msg.game && msg.game.view;
    if (v && v.deadlineIn != null) v.deadline = Date.now() + v.deadlineIn; // avoid clock skew
    S.etag = msg.etag; S.state = msg; render();
    schedulePoll(true);
  }
}
async function sendRaw(m) {
  if (m.type === 'create' || m.type === 'join') m = { ...m, look: myLook(), device: myDevice() };
  const body = { ...m, op: m.type === 'action' ? 'action' : m.type, code: m.code || S.code, playerId: m.type === 'join' ? m.playerId : S.playerId }; // joining sends the saved id, to take your seat back
  if (m.type === 'kick') body.target = m.playerId;
  delete body.type;
  try { applyState(await api(body)); }
  catch (e) {
    toast(e.message);
    if (e.status === 404 && S.code) { S.state = null; S.code = null; history.replaceState(null, '', '/'); render(); }
  }
}
async function leaveRoom() {
  const code = S.code, playerId = S.playerId;
  try { await api({ op: 'leave', code, playerId }); }
  catch (e) { if (e.status !== 404) return toast(e.message); }
  clearTimeout(pollTimer);
  LS.set('pid:' + code, '');
  S.state = null; S.code = null; S.playerId = null; S.etag = null; S.local = {};
  history.replaceState(null, '', '/');
  render();
}
function act(data) { return sendRaw({ type: 'action', data }); }
function myName() { return LS.get('name') || ''; }
// A random id for this browser, so the site owner can count visits per device.
function myDevice() {
  let id = LS.get('device');
  if (!id) { id = Array.from(crypto.getRandomValues(new Uint8Array(12)), b => b.toString(16).padStart(2, '0')).join(''); LS.set('device', id); }
  return id;
}
// Your character, remembered on this device. The first visit gets a random one.
function myLook() {
  try { const l = JSON.parse(LS.get('look')); if (l && LOOKS.CHARACTERS[l.c] && LOOKS.COLOURS[l.k]) return l; } catch {}
  const l = { c: Math.floor(Math.random() * LOOKS.CHARACTERS.length), k: Math.floor(Math.random() * LOOKS.COLOURS.length) };
  LS.set('look', JSON.stringify(l));
  return l;
}
function pickCharacter() {
  let look = { ...myLook() };
  const me = S.state && S.state.room && S.state.room.players.find(p => p.id === S.state.you);
  const nameBox = S.code ? h('input', { id: 'edit-name', value: me ? me.name : myName(), maxlength: 16, autocomplete: 'off', 'aria-label': 'Your name' }) : null;
  let tab = Math.floor(look.c / LOOKS.PER_SET); // open on the style you're wearing
  const body = h('div');
  const draw = () => {
    body.innerHTML = '';
    body.append(h('div', { class: 'pick-hero' }, avatar(look, 'huge'), h('b', null, LOOKS.CHARACTERS[look.c][0])),
      h('div', { class: 'face-tabs', role: 'tablist' }, LOOKS.SETS.map((name, i) => h('button', { class: 'face-tab' + (i === tab ? ' on' : ''), role: 'tab', 'aria-selected': String(i === tab), onclick: () => { tab = i; draw(); show(); } }, name))),
      h('div', { class: 'faces' }, Array.from({ length: LOOKS.PER_SET }, (_, i) => tab * LOOKS.PER_SET + i).map(c => h('button', { class: 'face' + (c === look.c ? ' on' : ''), 'aria-pressed': String(c === look.c), onclick: () => { look.c = c; draw(); show(); } }, avatar({ c, k: look.k }), h('small', null, LOOKS.CHARACTERS[c][0])))),
      h('div', { class: 'swatches' }, LOOKS.COLOURS.map((colour, k) => h('button', { class: 'sw' + (k === look.k ? ' on' : ''), 'aria-label': 'Colour ' + (k + 1), 'aria-pressed': String(k === look.k), style: { background: colour }, onclick: () => { look.k = k; draw(); show(); } }))));
  };
  const show = () => { const on = body.querySelector('.face-tab.on'); if (on) on.parentElement.scrollLeft = on.offsetLeft - on.parentElement.offsetLeft - 40; };
  draw();
  const bg = modal(h('h3', null, S.code ? 'Your name and character' : 'Pick your character'), nameBox ? h('div', { class: 'name-edit' }, h('label', { for: 'edit-name' }, 'Your name'), nameBox) : null, body, h('div', { class: 'row' }, h('button', { class: 'ghost', onclick: () => bg.remove() }, 'Cancel'),
    h('button', { onclick: () => {
      const name = nameBox ? nameBox.value.trim().replace(/\s+/g, ' ').slice(0, 16) : null;
      if (nameBox && !name) return toast('Enter a name');
      bg.remove(); LS.set('look', JSON.stringify(look)); if (name) LS.set('name', name);
      if (S.code) sendRaw({ type: 'look', look, name }); else render();
    } }, S.code ? 'Save' : 'That’s me')));
  show();
}

// ---- the page's style: your own choice, on this device only
const STYLES = [['glass', 'Glass', 'Frosted panels over moving colour'], ['board', 'Board game night', 'Felt table and paper cards'], ['sticker', 'Sticker book', 'Thick outlines and flat colour']];
const myStyle = () => (STYLES.some(s => s[0] === LS.get('style')) ? LS.get('style') : 'glass');
function applyStyle() { document.documentElement.dataset.look = myStyle(); }
function pickStyle() {
  const bg = modal(h('h3', null, 'Choose a style'), h('p', { class: 'muted small' }, 'Only changes how it looks on this device.'),
    h('div', { class: 'style-list' }, STYLES.map(([id, name, note]) => h('button', { class: 'style-opt ' + id + (id === myStyle() ? ' on' : ''), 'aria-pressed': String(id === myStyle()),
      onclick: () => { LS.set('style', id); applyStyle(); bg.remove(); } }, h('b', null, name), h('small', null, note)))),
    h('div', { class: 'row' }, h('button', { class: 'ghost', onclick: () => bg.remove() }, 'Close')));
}
applyStyle();

// ---- the winner moment, shown once when a game finishes
const TITLES = { 'lowest-unique': 'The Lone Wolf', 'memory-poker': 'Elephant Memory', 'sniper-holdem': 'Dead-Eye', 'hit-stay': 'Nerves of Steel', 'wall-go': 'Land Baron', 'word-clue': 'Mind Reader',
  'equation-light': 'Human Calculator', 'color-link': 'Knot Master', 'secret-hitler': 'Master of Intrigue', avalon: 'Legend of the Table', 'code-names': 'Top Secret', 'sushi-go': 'Sushi Chef', splendor: 'Gem Tycoon', scout: 'Ringmaster', bridge: 'Grand Slam', poker: 'High Roller', dixit: 'Dream Weaver', bananagrams: 'Word Wizard', 'tower-of-equations': 'Tower Builder', 'flag-memory': 'Walking Atlas', 'pattern-memory': 'Sharp Eye' };
function confetti(box) {
  for (let i = 0; i < 90; i++) {
    const bit = h('i', { class: 'confetti' });
    bit.style.cssText = `left:${Math.random() * 100}%;background:${LOOKS.COLOURS[i % LOOKS.COLOURS.length]};animation-duration:${2 + Math.random() * 2}s;animation-delay:${Math.random()}s`;
    bit.addEventListener('animationend', () => bit.remove());
    box.append(bit);
  }
}
const closeWinner = () => document.querySelectorAll('.win-bg').forEach(e => e.remove());
function celebrate(st, isHost) {
  const key = st && st.game ? st.room.code + ':' + st.game.n : null;
  if (!key || !st.game.winners) { S.celebrated = null; clearTimeout(S.winTimer); return closeWinner(); }
  if (S.celebrated === key) return;
  S.celebrated = key;
  clearTimeout(S.winTimer);
  S.winTimer = setTimeout(() => { // a moment to see the final move first
    const inGame = st.room.players.filter(p => p.inGame), v = st.game.view || {};
    if (inGame.length === 1 && v.scores && v.scores.length === 1) { // on your own there is no one to beat: it's about the score
      const max = v.rounds && v.need ? v.rounds * v.need : null, mine = v.scores[0].score;
      const bg = h('div', { class: 'win-bg', role: 'dialog' }, h('div', { class: 'win-card' },
        h('div', { class: 'champs' }, avatar(inGame[0].look, 'huge')),
        h('h2', null, max ? `You scored ${mine} of ${max}` : `You scored ${mine}`),
        h('p', { class: 'muted small' }, 'Beat it next time. Your best is kept on this phone.'),
        isHost ? h('button', { class: 'big', onclick: () => { closeWinner(); sendRaw({ type: 'restart' }); } }, 'Play again') : null,
        h('button', { class: 'link', onclick: closeWinner }, 'See the final board')));
      closeWinner(); document.body.append(bg); return;
    }
    const won = st.room.players.filter(p => st.game.winners.includes(p.id));
    const names = won.map(p => (p.id === st.you ? 'You' : p.name));
    const title = !won.length ? 'It’s a draw!' : names.length === 1 ? (names[0] === 'You' ? 'You win!' : `${names[0]} wins!`) : `${names.slice(0, -1).join(', ')} & ${names[names.length - 1]} win!`;
    const bg = h('div', { class: 'win-bg', role: 'dialog' }, h('div', { class: 'win-card' },
      won.length ? h('div', { class: 'crown' }, '👑') : null,
      h('div', { class: 'champs' + (won.length > 2 ? ' many' : '') }, (won.length ? won : st.room.players.filter(p => p.inGame)).map(p => avatar(p.look, 'huge'))),
      h('h2', null, title),
      won.length ? h('div', { class: 'win-title' }, `“${TITLES[st.game.id] || 'Champion'}”`) : null,
      st.room.players.filter(p => p.played).length > 1 && st.room.players.some(p => p.wins) ? h('div', { class: 'win-board' }, h('small', null, 'Room scoreboard'), scoreboard(st.room.players, st.you)) : null,
      isHost ? h('button', { class: 'big', onclick: () => { closeWinner(); sendRaw({ type: 'restart' }); } }, 'Play again') : null,
      h('button', { class: 'link', onclick: closeWinner }, 'See the final board')));
    closeWinner();
    document.body.append(bg);
    if (won.length) confetti(bg);
  }, 900);
}
function join(code) { return sendRaw({ type: 'join', code, name: myName(), playerId: LS.get('pid:' + code.toUpperCase()) }); }

let pollTimer = null, polling = false;
function schedulePoll(soon) { clearTimeout(pollTimer); if (S.code && S.playerId) pollTimer = setTimeout(poll, soon ? 900 : 1500); }
async function poll() {
  if (polling || !S.code) return;
  if (document.hidden) return schedulePoll();
  polling = true;
  const code = S.code;
  try {
    const q = new URLSearchParams({ op: 'state', code: S.code, playerId: S.playerId, etag: S.etag || '' });
    const res = await fetch('/api/room?' + q);
    const out = await res.json();
    if (S.code !== code) { /* left or switched rooms while waiting */ }
    else if (!res.ok) { if (res.status === 404 || res.status === 403) { toast(out.error); S.state = null; S.code = null; history.replaceState(null, '', '/'); render(); } }
    else if (!out.same) { const v = out.game && out.game.view; if (v && v.deadlineIn != null) v.deadline = Date.now() + v.deadlineIn; S.etag = out.etag; S.state = out; render(); }
  } catch { /* offline for a moment: try again */ }
  polling = false; schedulePoll();
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) poll(); });

// Keep typed text and focus when re-rendering.
function preserveInputs(fn) {
  const saved = {}; let focusId = null, selStart = null;
  document.querySelectorAll('#app input[id], #app textarea[id]').forEach(i => { saved[i.id] = i.value; });
  const a = document.activeElement;
  if (a && a.id && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA')) { focusId = a.id; try { selStart = a.selectionStart; } catch {} }
  fn();
  for (const [id, v] of Object.entries(saved)) { const i = document.getElementById(id); if (i && i.dataset.keep !== 'no' && !i.value) i.value = v; }
  if (focusId) { const i = document.getElementById(focusId); if (i) { i.focus(); try { if (selStart != null) i.setSelectionRange(selStart, selStart); } catch {} } }
}

// Redrawing empties the page for a moment, which would throw you back to the top on every tap: keep your place.
function render() {
  const y = window.scrollY, screen = S.screen;
  preserveInputs(renderInner);
  if (y && S.screen === screen && Math.abs(window.scrollY - y) > 1) window.scrollTo(0, y);
}

function qrSrc(code) { return '/api/qr?code=' + encodeURIComponent(code); }
function inviteUrl(code) { return location.origin + '/room/' + code; }
function copyInvite(code) {
  const done = () => toast('Invite link copied');
  try { navigator.clipboard.writeText(inviteUrl(code)).then(done, () => toast('Room code: ' + code)); } catch { toast('Room code: ' + code); }
}

function renderInner() {
  const app = document.getElementById('app');
  const info = document.getElementById('roominfo');
  app.innerHTML = ''; info.innerHTML = '';
  const st = S.state;
  // cards deal in when you arrive on a screen, not on every refresh
  const screen = !st ? 'home' : st.game ? 'game' : 'room';
  if (S.screen !== screen && S.catalog.length) { S.screen = screen; app.classList.add('deal'); setTimeout(() => app.classList.remove('deal'), 900); }
  document.body.dataset.screen = screen;
  celebrate(st, !!st && st.room.hostId === st.you);
  keepAwake(screen === 'game');
  if (screen !== 'game') S.myTurn = false;
  if (!st) { app.append(homeView()); return; }
  const r = st.room;
  const isHost = r.hostId === st.you;
  info.append(h('span', { class: 'code-pill' }, 'Room ', h('b', null, r.code), h('button', { class: 'secondary', onclick: () => copyInvite(r.code) }, 'Invite'),
    h('button', { class: 'link', onclick: () => {
      const playing = st.game && st.game.view.phase !== 'over' && r.players.some(p => p.id === st.you && p.inGame);
      confirmDialog('Leave this room?', playing ? 'This ends the current game for everyone.' : 'You can join again with the room code.', 'Leave', leaveRoom);
    } }, 'Leave')));

  if (!st.game) { app.append(roomView(st, isHost)); return; }
  if (S.gameNo !== st.game.n) { S.local = {}; S.gameNo = st.game.n; } // forget picks from the previous game

  const def = S.catalog.find(g => g.id === st.game.id) || { name: st.game.id };
  const nameOf = id => (r.players.find(p => p.id === id) || { name: '?' }).name;
  const lookOf = id => (r.players.find(p => p.id === id) || {}).look;
  const ctx = { me: st.you, room: r, nameOf, lookOf, send: act, isHost, local: (S.local[st.game.id] ||= {}), rerender: render };
  const wrap = h('div', { class: 'game' },
    h('div', { class: 'game-head' },
      h('div', { class: 'tile-art art-' + def.id }), h('h2', null, def.name),
      h('button', { class: 'ghost head-btn', 'aria-label': 'How to play', title: 'How to play', onclick: () => showRules(def) }, '?'),
      isHost ? h('button', { class: 'ghost head-btn', 'aria-label': 'Game menu', title: 'Restart or end the game', onclick: gameMenu }, '⋯') : null));
  const turn = st.game.turn;
  wrap.append(playerStrip(r.players.filter(p => p.inGame), st.you, turn));
  const ui = GameUI[st.game.id];
  const v = st.game.view;
  if (v && v.error) wrap.append(h('p', { class: 'err' }, v.error));
  else if (!st.room.players.find(p => p.id === st.you).inGame) wrap.append(UI.banner('A game is in progress. You’ll join the next one.'), ui ? ui(v, ctx) : '');
  else wrap.append(ui ? ui(v, ctx) : h('p', null, 'No UI for this game.'));
  // one message about the turn: the game's own instruction moves up into the pinned bar
  const playing = r.players.some(p => p.id === st.you && p.inGame);
  const bar = turnBar(turn, nameOf, playing ? wrap.querySelector('.banner') : null);
  if (bar) wrap.querySelector('.roster').after(bar);
  app.append(wrap);
  showWhoIsUp(wrap.querySelector('.roster'), turn);
}

function gameMenu() {
  const ask = (title, text, ok, type) => () => { bg.remove(); confirmDialog(title, text, ok, () => sendRaw({ type })); };
  const bg = modal(h('h3', null, 'Game menu'),
    h('div', { class: 'menu-list' },
      h('button', { class: 'secondary', onclick: ask('Restart this game?', 'A fresh game starts for everyone here and the current scores are lost.', 'Restart', 'restart') }, 'Restart game'),
      h('button', { class: 'secondary', onclick: ask('End this game?', 'Everyone goes back to the lobby and the scores are lost.', 'End game', 'end') }, 'End game for everyone')),
    h('div', { class: 'row' }, h('button', { class: 'ghost', onclick: () => bg.remove() }, 'Close')));
}

// The players, with a ring on whoever is up, a tick on those who have moved and the rest faded.
function playerStrip(players, you, turn) {
  const up = new Set(turn && !turn.secret ? [...turn.others, ...(turn.you ? [you] : [])] : []);
  const done = new Set(turn ? turn.done : []);
  return h('div', { class: 'roster' }, players.map(p => {
    const state = up.has(p.id) ? ' up' : done.has(p.id) ? ' done' : up.size ? ' idle' : '';
    const mine = p.id === you;
    return h('span', { class: 'who' + state + (mine ? ' me' : '') + (p.connected ? '' : ' off'), title: mine ? 'Change your name or character' : p.name,
      ...(mine ? { role: 'button', tabindex: '0', 'aria-label': 'Change your name or character', onclick: pickCharacter, onkeydown: e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pickCharacter(); } } } : {}) },
      avatar(p.look), h('span', null, p.id === you ? 'You' : p.name),
      done.has(p.id) ? h('i', { class: 'tick', 'aria-label': 'has moved' }, '✓') : null);
  }));
}
// Big groups don't fit in one row: it swipes, and jumps to whoever is up when that changes.
function showWhoIsUp(strip, turn) {
  const key = turn ? [turn.you, ...turn.others].join() : '';
  const moved = key !== S.upKey;
  S.upKey = key;
  const target = strip.querySelector('.who.up');
  if (moved && target) S.stripX = Math.max(0, target.offsetLeft - strip.offsetLeft - strip.clientWidth / 2 + target.offsetWidth / 2);
  strip.scrollLeft = S.stripX || 0;
  strip.addEventListener('scroll', () => { S.stripX = strip.scrollLeft; }, { passive: true });
}

// A bar that stays on screen saying whose move it is. Buzzes (where the phone allows it) when it becomes yours.
// `banner` is the game's own instruction, if it has one; it is shown here instead of further down.
function turnBar(turn, nameOf, banner) {
  const mine = !!(turn && turn.you);
  const arrived = mine && !S.myTurn;
  S.myTurn = mine;
  if (!turn) return null;
  if (arrived) { try { if (navigator.vibrate) navigator.vibrate(120); } catch {} }
  document.documentElement.style.setProperty('--top', document.querySelector('.topbar').offsetHeight + 'px');
  const names = turn.others.map(nameOf);
  const who = turn.secret || (names.length > 2 ? `${names.length} players` : names.join(' and '));
  let message;
  if (banner) {
    message = h('div', null, mine && !/^(your|you)/i.test(banner.textContent) ? h('small', null, 'Your turn') : null, h('b', null, ...banner.childNodes));
    banner.remove();
  } else message = h('div', null, mine ? [h('b', null, 'Your turn'), names.length ? h('small', null, `${who} too`) : null] : h('b', null, `Waiting for ${who}…`));
  return h('div', { class: 'turnbar' + (mine ? ' mine' : '') + (arrived ? ' arrived' : ''), role: 'status' }, message);
}

// Stop phones dimming and locking while a game is on.
let wakeLock = null, wantAwake = false;
async function keepAwake(on) {
  wantAwake = on;
  if (!navigator.wakeLock) return;
  try {
    if (on && !wakeLock && !document.hidden) {
      wakeLock = 'asking';
      wakeLock = await navigator.wakeLock.request('screen');
      wakeLock.addEventListener('release', () => { wakeLock = null; });
      if (!wantAwake) await wakeLock.release();
    } else if (!on && wakeLock && wakeLock.release) await wakeLock.release();
  } catch { wakeLock = null; /* refused, e.g. low battery */ }
}
// the browser drops the lock whenever the page is hidden
document.addEventListener('visibilitychange', () => { if (!document.hidden) keepAwake(wantAwake); });

function modal(...content) {
  const bg = h('div', { class: 'modal-bg', onclick: e => { if (e.target === bg) bg.remove(); } }, h('div', { class: 'modal', role: 'dialog' }, ...content));
  const esc = e => { if (e.key === 'Escape') { bg.remove(); removeEventListener('keydown', esc); } };
  addEventListener('keydown', esc);
  document.body.append(bg);
  return bg;
}
function confirmDialog(title, text, okLabel, onOk) {
  const bg = modal(h('h3', null, title), h('p', { class: 'muted' }, text),
    h('div', { class: 'row' }, h('button', { class: 'ghost', onclick: () => bg.remove() }, 'Cancel'), h('button', { onclick: () => { bg.remove(); onOk(); } }, okLabel)));
}
// "How to play": one step at a time, with pictures. The full rules are a tap away.
function showRules(def) {
  const steps = GUIDES[def.id] || [[def.name, def.rules || '']];
  let i = 0, all = false, from = null;
  const box = h('div', { class: 'guide' });
  const go = n => { i = Math.min(steps.length - 1, Math.max(0, n)); draw(); };
  const draw = () => {
    const [title, text, pic] = steps[i];
    const last = i === steps.length - 1;
    box.innerHTML = '';
    const body = h('div', { class: 'guide-body', tabindex: 0 },
      all ? h('div', { class: 'rules', html: def.rules || '' })
        : [h('h4', null, title), h('div', { class: 'rules', html: text }),
          pic ? h('img', { class: 'guide-pic', src: `/guide/${def.id}-${pic}.jpg`, alt: `${def.name} screen: ${title}`, onerror: e => e.target.remove() }) : null]);
    box.append(...[
      h('div', { class: 'guide-head' },
        h('div', null, h('h3', null, def.name), h('small', { class: 'muted' }, all ? 'All the rules' : `Step ${i + 1} of ${steps.length} · ${players(def)}`)),
        h('button', { class: 'link guide-x', 'aria-label': 'Close', onclick: () => bg.remove() }, '✕')),
      all ? null : h('div', { class: 'guide-bar' }, steps.map((s, n) => h('button', { class: n <= i ? 'on' : '', 'aria-label': `Step ${n + 1}: ${s[0]}`, onclick: () => go(n) }))),
      body,
      h('div', { class: 'guide-foot' },
        h('button', { class: 'link', onclick: () => { all = !all; draw(); } }, all ? 'Back to steps' : 'All rules'),
        HIGH_SCORE_GAMES.includes(def.id) ? h('button', { class: 'link', onclick: () => showHighScores(def) }, 'High scores') : null,
        all ? h('button', { onclick: () => bg.remove() }, 'Got it')
          : h('div', { class: 'row' }, h('button', { class: 'ghost', disabled: i === 0, onclick: () => go(i - 1) }, 'Back'),
            h('button', { onclick: () => (last ? bg.remove() : go(i + 1)) }, last ? 'Got it' : 'Next')))
    ].filter(Boolean));
  };
  const bg = modal(box);
  bg.firstChild.classList.add('guide-modal');
  bg.firstChild.setAttribute('aria-label', `How to play ${def.name}`);
  // swipe or arrow keys move between steps
  box.addEventListener('touchstart', e => { from = [e.touches[0].clientX, e.touches[0].clientY]; }, { passive: true });
  box.addEventListener('touchend', e => {
    if (!from || all) return;
    const dx = e.changedTouches[0].clientX - from[0], dy = e.changedTouches[0].clientY - from[1];
    from = null;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) go(i + (dx < 0 ? 1 : -1));
  });
  const keys = e => {
    if (!bg.isConnected) return removeEventListener('keydown', keys);
    if (!all && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) go(i + (e.key === 'ArrowRight' ? 1 : -1));
  };
  addEventListener('keydown', keys);
  draw();
}

const CATEGORIES = [
  ['Hidden roles', ['secret-hitler', 'avalon']],
  ['Words & pictures', ['dixit', 'code-names', 'word-clue', 'bananagrams', 'flag-memory', 'pattern-memory']],
  ['Cards & bluffing', ['lowest-unique', 'memory-poker', 'sniper-holdem', 'hit-stay', 'sushi-go', 'scout', 'bridge', 'poker']],
  ['Strategy & puzzles', ['splendor', 'wall-go', 'equation-light', 'tower-of-equations', 'color-link']],
];
// [title, games] per category; games not listed above land under "More".
// With `fits`, games you can start now come first, as do the categories that have one.
function shelves(fits) {
  const listed = CATEGORIES.flatMap(c => c[1]);
  const out = [...CATEGORIES, ['More', S.catalog.map(g => g.id).filter(id => !listed.includes(id))]]
    .map(([title, ids]) => [title, ids.map(id => S.catalog.find(g => g.id === id)).filter(Boolean)])
    .filter(([, games]) => games.length);
  if (!fits) return out;
  const first = (x, y) => Number(y) - Number(x);
  return out.map(([title, games]) => [title, games.slice().sort((x, y) => first(fits(x), fits(y)))])
    .sort((x, y) => first(x[1].some(fits), y[1].some(fits)));
}

// In a room: the games this many people can play come first, in green, the ones needing the most players at the top; the rest stay in their shelves.
function playableShelves(fits, online) {
  const ok = S.catalog.filter(fits).sort((x, y) => y.minPlayers - x.minPlayers || y.maxPlayers - x.maxPlayers);
  const rest = shelves().map(([title, games]) => [title, games.filter(g => !fits(g))]).filter(([, games]) => games.length);
  return ok.length ? [[`Playable now · ${online} ${online === 1 ? 'player' : 'players'}`, ok], ...rest] : rest;
}

function suggestGame() {
  const text = h('textarea', { id: 'fb-text', rows: 4, maxlength: 500, placeholder: 'e.g. Coup, or anything you’d change' });
  const name = h('input', { id: 'fb-name', maxlength: 30, placeholder: 'Your name (optional)', value: myName() });
  const send = h('button', { onclick: async () => {
    if (!text.value.trim()) { toast('Write your suggestion first'); return text.focus(); }
    send.disabled = true;
    try { await api({ op: 'feedback', text: text.value, name: name.value }); bg.remove(); toast('Thanks! Your suggestion was sent.'); }
    catch (e) { send.disabled = false; toast(e.message); }
  } }, 'Send');
  const bg = modal(h('h3', null, 'Suggest a game to add'), h('p', { class: 'muted small' }, 'Which game should we add? Ideas and bug reports are welcome too.'),
    h('div', { class: 'fb' }, text, name), h('div', { class: 'row' }, h('button', { class: 'ghost', onclick: () => bg.remove() }, 'Cancel'), send));
  text.focus();
}
// A small "Easy" or "Hard" tag by a game's name, when the game has one.
const levelTag = g => (g.tag ? h('span', { class: 'lvl ' + g.tag.kind }, g.tag.text) : null);
const suggestButton = () => h('div', { class: 'suggest' }, h('button', { class: 'secondary', onclick: suggestGame }, '💡 Suggest a game to add'));

function homeView() {
  const fromUrl = (location.pathname.match(/^\/room\/([A-Za-z]{4})/) || [])[1];
  const nameIn = h('input', { id: 'name', placeholder: 'e.g. Sam', maxlength: 16, value: myName(), autocomplete: 'nickname' });
  const codeIn = h('input', { id: 'code', class: 'code-input', placeholder: 'ABCD', maxlength: 4, value: fromUrl || '', autocomplete: 'off' });
  const saveName = () => { const n = nameIn.value.trim(); if (!n) { toast('Add your name first'); nameIn.focus(); return false; } try { localStorage.setItem('name', n); } catch {} return true; };
  const doJoin = () => { if (!saveName()) return; const c = codeIn.value.trim().toUpperCase(); if (c.length !== 4) { toast('Room codes are 4 letters'); codeIn.focus(); return; } join(c); };
  codeIn.addEventListener('keydown', e => { if (e.key === 'Enter') doJoin(); });
  nameIn.addEventListener('keydown', e => { if (e.key === 'Enter' && fromUrl && saveName()) join(fromUrl.toUpperCase()); });
  return h('div', { class: 'home' },
    h('section', { class: 'hero' },
      h('h1', null, fromUrl ? `You're invited to room ${fromUrl.toUpperCase()}` : 'Outwit your friends'),
      h('p', null, fromUrl ? 'Type your name and you’re in.' : 'Party games of bluffing, memory, logic and hidden roles.')),
    fromUrl || typeof Daily === 'undefined' ? null : Daily.card(),
    fromUrl ? h('section', { class: 'card entry solo' },
      h('div', null, h('div', { class: 'me-row' }, h('button', { class: 'me-face', 'aria-label': 'Change your character', onclick: pickCharacter }, avatar(myLook(), 'big')), h('div', null, h('label', { for: 'name' }, 'Your name'), nameIn, h('button', { class: 'link', onclick: pickCharacter }, 'Change character'))),
        h('button', { class: 'big', onclick: () => { if (saveName()) join(fromUrl.toUpperCase()); } }, `Join ${fromUrl.toUpperCase()}`),
        h('button', { class: 'link', onclick: () => { history.replaceState(null, '', '/'); render(); } }, 'Start a new room instead')))
    : h('section', { class: 'card entry' },
      h('div', { class: 'name-row' }, h('div', { class: 'me-row' }, h('button', { class: 'me-face', 'aria-label': 'Change your character', onclick: pickCharacter }, avatar(myLook(), 'big')), h('div', null, h('label', { for: 'name' }, 'Your name'), nameIn, h('button', { class: 'link', onclick: pickCharacter }, 'Change character')))),
      h('div', null, h('h3', null, 'Join a room'), h('p', null, 'Got a code? Or just scan the QR code.'), codeIn, h('button', { onclick: doJoin }, 'Join')),
      h('div', null, h('h3', null, 'Host a room'), h('p', null, 'Make a room, then share the code or QR with your friends.'), h('button', { class: 'big', onclick: () => saveName() && sendRaw({ type: 'create', name: myName() }) }, 'Create room'),
        h('p', { class: 'muted small solo-note' }, 'You need a room to play.'))),
    h('section', { class: 'card try-too' },
        h('p', { class: 'section-title' }, 'Check out these other games'),
        h('div', { class: 'try-row' },
        h('a', { class: 'try-link', href: 'https://brewillion.vercel.app', target: '_blank', rel: 'noopener' },
          h('img', { class: 'try-logo', src: '/brewillion-logo.svg', alt: '', width: 64, height: 56 }),
          h('span', null, h('span', { class: 'try-head' }, h('b', null, 'Brewillion'), h('span', { class: 'tag wip' }, 'Still brewing · playable now')), h('span', { class: 'muted' }, 'Krillion-style SG trivia. Solo, daily, rarest answer wins.'))),
          h('a', { class: 'try-link', href: 'https://sendipity.vercel.app', target: '_blank', rel: 'noopener' },
            h('img', { class: 'try-logo', src: '/sendipity-icon.svg', alt: '', width: 56, height: 56 }),
            h('span', null, h('span', { class: 'try-head' }, h('b', null, 'Sendipity')), h('span', { class: 'muted' }, 'Bouldering game. Climb, build an island town, log real climbs with friends.'))))),
    h('section', null, h('p', { class: 'section-title' }, 'The games'),
      shelves().map(([title, games]) => [h('h3', { class: 'shelf-title' }, title),
        h('div', { class: 'catalog' }, games.map(g => h('div', { class: 'game-tile', role: 'button', tabindex: 0, onclick: () => showRules(g), onkeydown: e => { if (e.key === 'Enter') showRules(g); } },
          h('div', { class: 'tile-art art-' + g.id }), h('h3', null, g.name, levelTag(g)), h('p', null, g.blurb), h('small', null, players(g), ' · How to play'))))]),
      suggestButton()));
}

// The room's running score: who has won how many of the games played here.
function scoreboard(players, you) {
  const rows = players.filter(p => p.played).sort((a, b) => b.wins - a.wins || a.played - b.played || a.name.localeCompare(b.name));
  if (!rows.length || players.length < 2) return null;
  let rank = 0;
  return h('ol', { class: 'board' }, rows.map((p, i) => {
    if (!i || p.wins !== rows[i - 1].wins) rank = i + 1;
    return h('li', { class: p.id === you ? 'me' : '' }, h('span', { class: 'rk' }, rank === 1 && p.wins ? '👑' : String(rank)), avatar(p.look), h('span', { class: 'nm' }, p.name),
      h('span', { class: 'wl' }, h('b', null, p.wins), ` ${p.wins === 1 ? 'win' : 'wins'} · ${p.played} played`));
  }));
}

function roomView(st, isHost) {
  const r = st.room;
  const sel = S.catalog.find(g => g.id === r.selected) || S.catalog[0];
  const online = r.players.filter(p => p.connected).length;
  const cap = g => (g === sel && r.choice && r.choice.maxPlayers ? Math.min(g.maxPlayers, r.choice.maxPlayers) : g.maxPlayers); // a small pack seats fewer
  const fits = g => online >= g.minPlayers && online <= cap(g);
  const hostName = (r.players.find(p => p.id === r.hostId) || {}).name || 'The host';
  const need = sel && online < sel.minPlayers ? `Waiting for ${sel.minPlayers - online} more player${sel.minPlayers - online > 1 ? 's' : ''}` : sel && online > cap(sel) ? (cap(sel) < sel.maxPlayers ? `${r.choice.name} seats up to ${cap(sel)} players: pick more packs for a bigger table` : `${sel.name} is for up to ${sel.maxPlayers} players`) : `${online} players ready`;
  setTimeout(() => { S.wiggled = r.selected; });
  return h('div', { class: 'room' },
    h('section', { class: 'card' },
      h('div', { class: 'invite' },
        h('label', null, 'Scan to join'),
        h('img', { class: 'qr', src: qrSrc(r.code), alt: 'QR code to join room ' + r.code, width: 180, height: 180 }),
        h('div', { class: 'muted small' }, 'or open ', h('b', null, location.host), ' and enter'),
        h('div', { class: 'big-code' }, r.code),
        h('button', { class: 'secondary', onclick: () => copyInvite(r.code) }, 'Copy invite link')),
      h('h3', null, `Players · ${online}`),
      h('p', { class: 'muted small' }, 'Tap your character to change your name or look, any time.'),
      h('ul', { class: 'players' }, r.players.map((p, i) => h('li', { class: p.connected ? '' : 'off' },
        p.id === st.you ? h('button', { class: 'me-face', 'aria-label': 'Change your character', title: 'Change your character', onclick: pickCharacter }, avatar(p.look)) : avatar(p.look),
        h('span', null, p.name), p.id === st.you ? h('span', { class: 'tag me' }, 'you') : null, p.id === r.hostId ? h('span', { class: 'tag' }, 'host') : null,
        !p.connected ? h('span', { class: 'muted small' }, 'away') : null,
        isHost && !p.connected ? h('button', { class: 'tiny ghost', onclick: () => sendRaw({ type: 'kick', playerId: p.id }) }, 'Remove') : null)))),
    scoreboard(r.players, st.you) ? h('section', { class: 'card' }, h('h3', null, 'Room scoreboard'), scoreboard(r.players, st.you), h('p', { class: 'muted small' }, 'Wins in this room since it opened. It resets when the room closes.')) : null,
    h('section', null,
      h('p', { class: 'section-title' }, isHost ? 'Choose a game' : `${hostName} is choosing a game`),
      playableShelves(fits, online).map(([title, games]) => [h('h3', { class: 'shelf-title' }, title), h('div', { class: 'picker' }, games.map(g => h('button', {
        class: 'pick' + (g.id === r.selected ? ' on' : '') + (g.id === r.selected && S.wiggled !== g.id ? ' wiggle' : '') + (fits(g) ? ' fit' : ' unfit'), 'aria-pressed': g.id === r.selected,
        onclick: () => (isHost ? sendRaw({ type: 'select', gameId: g.id }) : showRules(g)) },
        h('span', { class: 'tile-art art-' + g.id }), h('span', null, h('b', null, g.name, levelTag(g)), h('small', null, g.blurb)), h('span', { class: 'players-n' }, players(g)))))]),
      sel ? h('div', { class: 'start-bar' },
        optionPicker(sel, r, isHost),
        h('div', null, h('b', null, sel.name), h('div', { class: 'muted small' }, need), h('button', { class: 'link start-how', onclick: () => showRules(sel) }, 'How to play')),
        isHost ? h('button', { class: 'big', disabled: !fits(sel), onclick: () => sendRaw({ type: 'start' }) }, 'Start game')
          : h('span', { class: 'muted small' }, `${hostName} will start the game`)) : null,
      suggestButton()));
}

// Extra choices a game offers before it starts, such as Dixit's card pack. Only the host can change them.
function optionPicker(def, room, isHost) {
  if (!def.options) return null;
  if (def.options.multi) return multiPicker(def, room, isHost);
  const one = (spec, key, second) => {
    const { label, choices } = spec;
    const on = choices.find(c => c.id === (room.options || {})[key]) || choices[0];
    return [h('div', { class: 'opts-row', role: 'group', 'aria-label': label }, h('span', { class: 'muted small' }, label),
      isHost ? choices.map(c => h('button', { class: 'opt' + (c === on ? ' on' : ''), 'aria-pressed': String(c === on), onclick: () => sendRaw({ type: 'option', choice: c.id, ...(second ? { second: true } : {}) }) }, c.name))
        : h('b', null, on.name)),
      h('div', { class: 'muted small' }, on.note)];
  };
  return h('div', { class: 'opts' }, one(def.options, def.id, false), def.options2 ? one(def.options2, def.id + ':2', true) : null);
}

// A pick of several (Dixit's card packs): tick any mix. "Both" and "Everything" are shortcuts that stand alone.
function multiPicker(def, room, isHost) {
  const { label, choices } = def.options, stored = (room.options || {})[def.id];
  const on = [].concat(stored == null ? choices[0].id : stored);
  const lone = choices.filter(c => c.shortcut).map(c => c.id);
  const toggle = id => {
    let next;
    if (lone.includes(id)) next = [id];
    else if (on.some(x => lone.includes(x))) next = [id]; // leaving a shortcut starts a fresh pick
    else next = on.includes(id) ? on.filter(x => x !== id) : [...on, id];
    if (next.length) sendRaw({ type: 'option', choice: next.length === 1 ? next[0] : next });
  };
  const info = room.choice;
  return h('div', { class: 'opts' },
    h('div', { class: 'opts-row', role: 'group', 'aria-label': label }, h('span', { class: 'muted small' }, label),
      isHost ? choices.map(c => h('button', { class: 'opt' + (on.includes(c.id) ? ' on' : ''), 'aria-pressed': String(on.includes(c.id)), onclick: () => toggle(c.id) }, c.name)) : null),
    h('div', { class: 'pack-now' }, h('b', null, info ? info.name : choices[0].name), info ? h('span', { class: 'muted small' }, ' · ' + info.note) : null),
    h('div', { class: 'row' }, h('button', { class: 'link', onclick: () => showPacks(def, room, isHost) }, 'See what’s in each pack'),
      isHost ? h('span', { class: 'muted small' }, 'Tick as many as you like.') : h('span', { class: 'muted small' }, 'The host picks the packs.')));
}
// Every pack with a few of its cards. Tap a picture to see it bigger.
function showPacks(def, room, isHost) {
  const bg = modal(h('h3', null, 'Card packs'),
    h('div', { class: 'packs' }, def.options.choices.map(c => h('section', { class: 'pack' },
      h('div', { class: 'pack-head' }, h('b', null, c.name), h('span', { class: 'muted small' }, c.note)),
      c.desc ? h('p', { class: 'muted small' }, c.desc) : null,
      h('div', { class: 'pack-strip' }, (c.samples || []).map(id => h('img', { src: `/dixit/thumb/${id}.jpg`, loading: 'lazy', alt: `A card from ${c.name}`, onclick: () => bigCard(id) }))),
      isHost ? h('button', { class: 'secondary tiny', onclick: () => { bg.remove(); sendRaw({ type: 'option', choice: c.id }); } }, 'Use only this') : null))),
    h('div', { class: 'row' }, h('button', { onclick: () => bg.remove() }, 'Close')));
}
function bigCard(id) {
  const bg = modal(h('img', { class: 'pack-big', src: `/dixit/${id}.jpg`, alt: 'Card, enlarged' }), h('div', { class: 'row' }, h('button', { onclick: () => bg.remove() }, 'Close')));
  bg.classList.add('pack-big-bg');
}

const players = g => g.minPlayers === g.maxPlayers ? `${g.minPlayers} players` : `${g.minPlayers}–${g.maxPlayers} players`;

// Shared bits for renderers
// A top-ten list for the memory games: rank, score and when. No names are shown; your own entries say "You".
const sinceText = at => { const d = Math.floor((Date.now() - at) / 86400000); return d < 1 ? 'today' : d === 1 ? 'yesterday' : d < 14 ? `${d} days ago` : d < 60 ? `${Math.round(d / 7)} weeks ago` : `${Math.round(d / 30)} months ago`; };
function highList(top, max = 10) { // top: [{score, at, mine, fresh}]
  if (!top.length) return h('p', { class: 'muted small' }, 'No scores yet. Finish a 5-round game to be the first.');
  return h('ol', { class: 'hiscores' }, top.slice(0, max).map((e, i) => h('li', { class: (e.fresh ? 'new' : '') + (e.mine ? ' mine' : '') },
    h('span', { class: 'rk' }, i === 0 ? '👑' : String(i + 1)),
    h('span', { class: 'nm' }, h('b', null, e.mine ? 'You' : 'A player'), e.fresh ? h('span', { class: 'pbadge' }, 'NEW') : null, h('small', null, sinceText(e.at))),
    h('span', { class: 'sc' }, String(e.score)))));
}
// The shared high scores for a game, opened from its rules.
async function showHighScores(def) {
  const body = h('div', { class: 'guide-body' }, h('p', { class: 'muted' }, 'Loading…'));
  const bg = modal(h('div', { class: 'guide-head' }, h('div', null, h('h3', null, def.name + ' high scores'), h('small', { class: 'muted' }, 'Best 5-round games, from every room')),
    h('button', { class: 'link guide-x', 'aria-label': 'Close', onclick: () => bg.remove() }, '✕')), body);
  try {
    const res = await fetch('/api/room?' + new URLSearchParams({ op: 'highscores', game: def.id, device: myDevice() })), out = await res.json();
    body.innerHTML = '';
    for (const b of out.boards) body.append(...[h('h4', null, b.label.includes('·') ? b.label.split(' · ')[1] : '5 rounds'), highList(b.top), b.best ? h('p', { class: 'small' }, 'Your best: ', h('b', null, String(b.best))) : null].filter(Boolean));
    body.append(h('p', { class: 'muted small' }, 'Names are never shown. A perfect round is worth 6, so the most you can score is 30.'));
  } catch { body.innerHTML = ''; body.append(h('p', { class: 'err' }, 'Could not load the scores.')); }
}
const HIGH_SCORE_GAMES = ['flag-memory', 'pattern-memory'];

const UI = {
  scoreboard(rows) { // rows: [{name, value, highlight, note}]
    return h('ul', { class: 'scores' }, rows.map(r => h('li', { class: r.highlight ? 'hl' : '' }, h('span', null, r.name, r.note ? h('small', { class: 'muted' }, ' ' + r.note) : null), h('b', null, r.value))));
  },
  card(c, opts = {}) { // c: {r: 'A', s: '♠'} or null for back
    if (!c) return h('div', { class: 'pcard back' + (opts.cls ? ' ' + opts.cls : ''), onclick: opts.onclick }, opts.label ? h('span', { class: 'lbl' }, opts.label) : null);
    const red = c.s === '♥' || c.s === '♦';
    return h('div', { class: 'pcard' + (red ? ' red' : '') + (opts.cls ? ' ' + opts.cls : ''), onclick: opts.onclick },
      h('span', { class: 'rk' }, c.r), h('span', { class: 'st' }, c.s || ''), opts.label ? h('span', { class: 'lbl' }, opts.label) : null);
  },
  countdown(deadline) {
    const el = h('span', { class: 'countdown', 'data-deadline': deadline });
    el.textContent = Math.max(0, Math.ceil((deadline - Date.now()) / 1000)) + 's';
    return el;
  },
  banner(text, cls = '') { return h('div', { class: 'banner ' + cls }, text); },
  secret(ctx, ...content) { // hidden until tapped, so people nearby can't read your role
    const L = ctx.local;
    return h('div', { class: 'secret-role' },
      h('button', { class: 'secondary', 'aria-expanded': !!L.show, onclick: () => { L.show = !L.show; ctx.rerender(); } }, L.show ? 'Hide my role' : 'Show my role'),
      L.show ? h('div', null, ...content) : null);
  },
  chips(ids, ctx, opts) { // player buttons; opts: {note(id), enabled(id), selected(id), onPick(id)}
    return h('div', { class: 'chips' }, ids.map(id => {
      const note = opts.note && opts.note(id);
      const can = !!(opts.onPick && (!opts.enabled || opts.enabled(id)));
      return h('button', { class: 'chip' + (opts.selected && opts.selected(id) ? ' on' : '') + (can ? '' : ' still'), disabled: !can, onclick: () => opts.onPick(id) },
        ctx.lookOf ? avatar(ctx.lookOf(id)) : null,
        h('b', null, ctx.nameOf(id) + (id === ctx.me ? ' (you)' : '')), note ? h('small', null, note) : null);
    }));
  },
};

setInterval(() => document.querySelectorAll('.countdown[data-deadline]').forEach(el => {
  el.textContent = Math.max(0, Math.ceil((+el.dataset.deadline - Date.now()) / 1000)) + 's';
}), 250);

// --- boot (the single-file preview cuts everything from here down) ---
// count a visit at most every 30 minutes, so refreshing doesn't inflate it
if (Date.now() - Number(LS.get('visited') || 0) > 30 * 60 * 1000) {
  LS.set('visited', String(Date.now()));
  api({ op: 'visit', device: myDevice(), name: myName() }).catch(() => {});
}
// a rejoin can finish before the last game script has loaded; draw again once everything has
addEventListener('load', () => { if (S.state) render(); });
fetch('/api/room?op=catalog').then(r => r.json()).then(c => { S.catalog = c.games || []; render(); });
(() => {
  const m = location.pathname.match(/^\/room\/([A-Za-z]{4})/);
  if (m && myName() && LS.get('pid:' + m[1].toUpperCase())) join(m[1].toUpperCase()); // returning player: rejoin silently
})();
