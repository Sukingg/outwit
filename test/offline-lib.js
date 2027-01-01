// Helpers for the offline prototype's browser tests: a static server for public/, a tiny Chrome DevTools client
// and a launcher that gives every page its own browser context (its own localStorage, like a separate phone).
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os'), { spawn } = require('child_process');
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PUB = path.join(__dirname, '..', 'public');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const sleep = ms => new Promise(r => setTimeout(r, ms));

function serve() {
  const srv = http.createServer((q, s) => {
    const f = path.join(PUB, decodeURIComponent(new URL(q.url, 'http://x').pathname));
    if (!f.startsWith(PUB) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { s.writeHead(404); return s.end(); }
    s.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(s);
  });
  return new Promise(ok => srv.listen(0, '127.0.0.1', () => ok(srv)));
}

class Page {
  constructor(ws) { this.ws = ws; this.id = 0; this.wait = new Map(); this.logs = []; ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id && this.wait.has(m.id)) { this.wait.get(m.id)(m); this.wait.delete(m.id); } else if (m.method === 'Runtime.consoleAPICalled') this.logs.push(m.params.args.map(a => a.value).join(' ')); else if (m.method === 'Runtime.exceptionThrown') this.logs.push('EXC ' + JSON.stringify(m.params.exceptionDetails.exception && m.params.exceptionDetails.exception.description)); }; }
  send(method, params = {}) { const id = ++this.id; this.ws.send(JSON.stringify({ id, method, params })); return new Promise(ok => this.wait.set(id, ok)); }
  async eval(expr) { const r = await this.send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.result.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails.exception && r.result.exceptionDetails.exception.description || r.result.exceptionDetails)); return r.result.result.value; }
  async until(expr, ms = 15000) { const t = Date.now(); for (;;) { const v = await this.eval(expr).catch(() => null); if (v) return v; if (Date.now() - t > ms) throw new Error('timed out waiting for ' + expr + '\n' + this.logs.slice(-5).join('\n')); await sleep(100); } }
}


async function launchChrome(port, base, extra = []) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'outwit-chrome-'));
  const chrome = spawn(CHROME, ['--headless=new', '--remote-debugging-port=' + port, '--user-data-dir=' + dir, '--no-first-run', '--disable-renderer-backgrounding', '--disable-background-timer-throttling', '--disable-backgrounding-occluded-windows', '--disable-features=WebRtcHideLocalIpsWithMdns', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', ...extra, 'about:blank'], { stdio: 'ignore' });
  for (let i = 0; i < 50; i++) { try { await fetch(`http://127.0.0.1:${port}/json/version`); break; } catch { await sleep(200); } }
  const bws = new WebSocket((await (await fetch(`http://127.0.0.1:${port}/json/version`)).json()).webSocketDebuggerUrl); await new Promise(r => (bws.onopen = r));
  const browser = new Page(bws), pages = [];
  const open = async (url = '/play-offline.html', ready = 'typeof Offline !== "undefined"') => {
    const { browserContextId } = (await browser.send('Target.createBrowserContext')).result;
    const { targetId } = (await browser.send('Target.createTarget', { url: 'about:blank', browserContextId })).result;
    const ws = new WebSocket(`ws://127.0.0.1:${port}/devtools/page/` + targetId); await new Promise(r => (ws.onopen = r));
    const p = new Page(ws);
    await p.send('Runtime.enable'); await p.send('Page.enable'); await p.send('Emulation.setFocusEmulationEnabled', { enabled: true });
    await p.send('Page.addScriptToEvaluateOnNewDocument', { source: "Object.defineProperty(document, 'hidden', { get: () => false })" }); // background tabs count as hidden and the app pauses polling then
    await p.send('Page.navigate', { url: base + url });
    await p.until(ready); pages.push(p); return p;
  };
  const close = async () => { chrome.kill(); await sleep(500); try { fs.rmSync(dir, { recursive: true, force: true }); } catch {} };
  return { open, close, pages, browser };
}
module.exports = { serve, Page, sleep, launchChrome };
