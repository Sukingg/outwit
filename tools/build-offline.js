// Builds the offline (phone-to-phone over WebRTC) prototype: public/play-offline.html, its service worker and manifest.
//   node tools/build-offline.js [--games=bridge,lowest-unique] [--out=public]
// Reuses tools/build-preview.js for the client bundle. Unlike the preview, the game engines AND the real room logic
// (lib/hub.js) are bundled, so the host phone runs exactly what the server runs. Everything is inlined: no CDN, no fonts.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { root, read, safe, clientSource } = require('./build-preview');

const arg = n => (process.argv.find(a => a.startsWith('--' + n + '=')) || '').slice(n.length + 3);
const games = (arg('games') || 'bridge,lowest-unique').split(',').filter(Boolean);
const outDir = path.join(root, arg('out') || 'public');
const NEEDS_DATA = ['word-clue', 'bananagrams']; // need the 40 MB word vectors / dictionary files
for (const g of games) {
  if (!fs.existsSync(path.join(root, 'games', g + '.js'))) throw new Error('no such game: ' + g);
  if (NEEDS_DATA.includes(g)) throw new Error(g + ' needs big word lists and is not supported offline yet');
}

// ---- a tiny CommonJS bundler: follows require() calls, swaps Node-only modules for browser stand-ins
const T = 'tools/offline/';
const ALIAS = { crypto: T + 'crypto-shim.js', fs: T + 'empty.js', path: T + 'empty.js', '@upstash/redis': T + 'empty.js', qrcode: T + 'empty.js' };
const OVERRIDE = { // by resolved file
  'lib/judge.js': T + 'judge-stub.js',
  'games/index.js': { source: `const list = [${games.map(g => `require('./${g}')`).join(', ')}];\nmodule.exports = { GAMES: Object.fromEntries(list.map(g => [g.id, g])), list: list.slice().sort((a, b) => a.order - b.order) };\n`, deps: games.map(g => './' + g) },
};
const rel = p => path.relative(root, p).split(path.sep).join('/');
function resolveFile(from, spec) {
  if (ALIAS[spec]) return ALIAS[spec];
  const base = spec.startsWith('.') ? path.resolve(path.dirname(path.join(root, from)), spec) : path.join(root, 'node_modules', spec);
  const tries = [base, base + '.js', path.join(base, 'index.js')];
  if (!spec.startsWith('.') || !spec.includes('/')) { // a package: honour "main"
    try { const main = JSON.parse(fs.readFileSync(path.join(base, 'package.json'), 'utf8')).main; if (main) tries.unshift(path.join(base, main)); } catch {}
  }
  for (const t of tries) if (fs.existsSync(t) && fs.statSync(t).isFile()) return rel(t);
  throw new Error(`cannot resolve ${spec} from ${from}`);
}
const mods = new Map();
function add(id) {
  if (mods.has(id)) return;
  let src, deps = {};
  const ov = OVERRIDE[id];
  const file = typeof ov === 'string' ? ov : id;
  if (ov && ov.source) src = ov.source; else src = read(file);
  mods.set(id, null); // placeholder stops cycles
  const specs = ov && ov.deps ? ov.deps : [...src.matchAll(/\brequire\(\s*['"]([^'"]+)['"]\s*\)/g)].map(m => m[1]);
  for (const s of specs) { deps[s] = resolveFile(id, s); add(deps[s]); }
  mods.set(id, { src, deps });
}
const ENTRIES = ['lib/hub.js', 'node_modules/qrcode/lib/core/qrcode.js', 'vendor/jsQR.js', T + 'sdp.js'];
ENTRIES.forEach(add);
// an override's own file (e.g. the judge stub) is registered under the id it replaces
const bundle = [...mods].map(([id, m]) => `__def(${JSON.stringify(id)}, ${JSON.stringify(m.deps)}, function (module, exports, require) {\n${m.src}\n});`).join('\n');
const loader = `const __mods = {}, __cache = {};
function __def(id, deps, fn) { __mods[id] = { deps, fn }; }
function __req(id) {
  if (__cache[id]) return __cache[id].exports;
  const module = { exports: {} }; __cache[id] = module;
  const m = __mods[id];
  m.fn(module, module.exports, spec => __req(m.deps[spec]));
  return module.exports;
}
const process = { env: {} };`;

async function main() {
  const { app, renderers } = clientSource(games);
  const logo = 'data:image/svg+xml;base64,' + fs.readFileSync(path.join(root, 'public/logo.svg')).toString('base64');
  const css = (read('public/style.css') + read('public/styles-extra.css')).replace('url(/logo.svg)', `url(${logo})`);
  const extraCss = `
.invite { display: none; }
.host-panel { margin-bottom: 16px; }
.host-panel button.big { width: 100%; }
.ol-qr { display: grid; place-items: center; margin: 12px 0; }
.ol-qr svg { width: min(78vw, 320px); height: auto; border-radius: 12px; background: #fff; }
.scan video { width: 100%; max-height: 42vh; object-fit: cover; border-radius: 12px; background: #000; }
.codebox { display: grid; gap: 6px; margin-top: 12px; }
.codebox label { font-size: 13px; color: var(--muted); }
.codebox textarea { width: 100%; font: 12px/1.35 ui-monospace, SFMono-Regular, Menlo, monospace; word-break: break-all; }
.modal .row { display: flex; gap: 10px; }
`;
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Outwit offline (prototype)</title>
<meta name="robots" content="noindex, nofollow">
<meta name="theme-color" content="#14112b">
<meta name="apple-mobile-web-app-capable" content="yes">
<link rel="manifest" href="/play-offline.webmanifest">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<style>
${css}
${extraCss}
</style>
</head>
<body>
<header class="topbar">
  <span class="brand"><span class="logo"></span>Outwit <small class="muted">offline</small></span>
  <div class="top-right"><div id="roominfo"></div></div>
</header>
<main id="app"></main>
<div id="toast"></div>
<script>
${loader}
${safe(bundle)}
</script>
<script>
${safe(app)}
${safe(renderers)}
${safe(read(T + 'shell.js'))}
</script>
</body>
</html>
`;
  fs.mkdirSync(outDir, { recursive: true });
  const version = crypto.createHash('sha256').update(html).digest('hex').slice(0, 10);
  const PAGES = ['/play-offline.html', '/play-offline.webmanifest', '/apple-touch-icon.png', '/favicon.svg'];
  const sw = `// Caches the offline page so it opens with no signal. Generated by tools/build-offline.js. Only touches the files listed here.
const CACHE = 'outwit-offline-${version}';
const FILES = ${JSON.stringify(PAGES)};
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('outwit-offline-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin || !FILES.includes(url.pathname)) return;
  e.respondWith(caches.match(url.pathname).then(hit => hit || fetch(e.request)));
});
`;
  const manifest = { name: 'Outwit offline', short_name: 'Outwit', start_url: '/play-offline.html', scope: '/', display: 'standalone', background_color: '#14112b', theme_color: '#14112b',
    icons: [{ src: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }, { src: '/favicon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' }] };
  fs.writeFileSync(path.join(outDir, 'play-offline.html'), html);
  fs.writeFileSync(path.join(outDir, 'play-offline-sw.js'), sw);
  fs.writeFileSync(path.join(outDir, 'play-offline.webmanifest'), JSON.stringify(manifest, null, 2) + '\n');
  console.log('wrote play-offline.html', (html.length / 1024).toFixed(0) + ' KB, games: ' + games.join(', '), '· cache ' + version);
}
main();
