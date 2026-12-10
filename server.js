// Local server: static files + the same /api routes that run as functions on Vercel.
// Rooms live in memory unless Upstash Redis env vars are set (see README).
const http = require('http');
const fs = require('fs');
const path = require('path');
const { httpHandler } = require('./lib/hub');
const { qrHandler } = require('./lib/qr');
const { getStore } = require('./lib/store');

const PORT = Number(process.env.PORT ?? 3000);
const PUBLIC = path.join(__dirname, 'public');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon', '.jpg': 'image/jpeg' };

const server = http.createServer((req, res) => {
  const pathname = decodeURIComponent(req.url.split('?')[0]);
  if (pathname === '/api/room') return httpHandler(req, res);
  if (pathname === '/api/qr') return qrHandler(req, res).catch(() => { res.statusCode = 500; res.end(); });
  let file = pathname === '/' || /^\/room\//.test(pathname) ? '/index.html' : pathname === '/admin' ? '/admin.html' : pathname;
  file = path.normalize(path.join(PUBLIC, file));
  if (!file.startsWith(PUBLIC)) { res.writeHead(403); return res.end(); }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); return res.end('Not found'); }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    res.end(data);
  });
});

if (require.main === module) {
  server.listen(PORT, () => {
    console.log(`Outwit running on http://localhost:${server.address().port}`);
    console.log(`  rooms: ${getStore().kind} · clue judge: word vectors`);
  });
}
module.exports = { server };
