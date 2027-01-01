// Builds dist/preview.html: every game and the UI in one file, with an in-browser stand-in for the server.
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const read = p => fs.readFileSync(path.join(root, p), 'utf8');
const safe = s => s.replace(/<\/script/gi, '<\\/script');

// `node tools/build-preview.js --only=bridge --out=public/admin-preview-bridge.html` builds a one-game preview.
// The pieces below are also used by tools/build-offline.js (the offline phone-to-phone prototype).
const arg = n => (process.argv.find(a => a.startsWith('--' + n + '=')) || '').slice(n.length + 3);
const only = arg('only'), outFile = arg('out') || 'dist/preview.html';
// Names of the game files (without .js) to include; `only` is one name or nothing for all.
const gameNamesOf = only => fs.readdirSync(path.join(root, 'games')).filter(f => f.endsWith('.js') && !f.startsWith('_') && f !== 'index.js' && (!only || f === only + '.js')).map(f => f.replace(/\.js$/, ''));
// The browser client (avatars, guides, app.js up to its boot section) and the per-game renderers, as source text.
function clientSource(names) {
  let app = read('public/avatars.js') + read('public/guides.js') + read('public/role-art.js') + read('public/app.js');
  const cut = app.indexOf('\n// --- boot');
  if (cut < 0) throw new Error('boot marker not found in app.js');
  return { app: app.slice(0, cut), renderers: names.map(n => read('public/games/' + n + '.js')).join('\n') };
}
module.exports = { root, read, safe, gameNamesOf, clientSource };
if (require.main !== module) return;

const gameFiles = fs.readdirSync(path.join(root, 'games')).filter(f => f.endsWith('.js') && (!only || f === only + '.js' || f.startsWith('_')));
const gameNames = gameNamesOf(only);
const modules = gameFiles.map(f => `__def('./${f.replace(/\.js$/, '')}', function (module, exports, require) {\n${read('games/' + f)}\n});`).join('\n');
const { app, renderers } = clientSource(gameNames);

const QRCode = require('qrcode');

async function main() {
const qrSvg = await QRCode.toString('Outwit preview: in the real app this QR opens the join page for the room.', { type: 'svg', margin: 1, color: { dark: '#16132b', light: '#ffffff' } });
const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Outwit preview${only ? ': ' + only : ''}</title>
<meta name="robots" content="noindex, nofollow">
<meta name="claude:search" content="A playable preview of a hub of seven strategy and bluffing party games: lowest unique number, memory poker, a sniping hold'em variant, a wall-building territory game, a word clue game, an equation-guessing traffic light game and a dot-linking puzzle. Everyone plays on one screen by switching seats, on a dark card-table style board.">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Outfit:wght@400;500;600;700;800&display=swap">
<style>
${read('public/style.css')}
#seatbar { display: flex; justify-content: space-between; gap: 10px 20px; flex-wrap: wrap; align-items: center; padding: 10px clamp(16px, 4vw, 32px); background: var(--panel); -webkit-backdrop-filter: var(--glass-blur); backdrop-filter: var(--glass-blur); border-bottom: 1px solid var(--line); font-size: 14px; }
.seat-group { display: flex; gap: 6px; align-items: center; flex-wrap: wrap; }
.seat-btn { background: var(--panel2); color: var(--text); padding: 6px 12px; min-height: 36px; font-weight: 500; }
.seat-btn.on { background: var(--text); color: var(--bg); }
.seat-count { display: inline-flex; gap: 6px; align-items: center; margin-left: 10px; }
label.inline { display: inline-flex; gap: 6px; align-items: center; text-transform: none; letter-spacing: 0; font-size: 14px; color: var(--text); margin: 0; }
#roominfo { display: none; }
.preview-note { max-width: 1080px; margin: 0 auto; padding: 14px clamp(16px, 4vw, 32px) 0; color: var(--muted); font-size: 13px; }
</style>
</head>
<body>
<header class="topbar">
  <span class="brand"><span class="logo"></span>Outwit</span>
  <div id="roominfo"></div>
</header>
<div id="seatbar"></div>
<p class="preview-note">Preview: everyone shares this screen. Pick who you are playing as above; in the real app each friend uses their own device and only sees their own cards.</p>
<main id="app"></main>
<div id="toast"></div>
<script>
const __mods = {}, __cache = {};
function __def(name, fn) { __mods[name] = fn; }
function require(name) {
  if (__cache[name]) return __cache[name].exports;
  const module = { exports: {} }; __cache[name] = module;
  __mods[name](module, module.exports, require);
  return module.exports;
}
const __gameNames = ${JSON.stringify(gameNames)};
const __qr = ${JSON.stringify('data:image/svg+xml;base64,' + Buffer.from(qrSvg).toString('base64'))};
${safe(modules)}
</script>
<script>
${safe(app)}
${safe(renderers)}
${safe(read('tools/preview-shell.js'))}
</script>
</body>
</html>
`;
fs.mkdirSync(path.dirname(path.join(root, outFile)), { recursive: true });
fs.writeFileSync(path.join(root, outFile), html);
console.log('wrote ' + outFile, (html.length / 1024).toFixed(0) + ' KB');
}
main();
