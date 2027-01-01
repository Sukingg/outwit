// Camera path of the offline prototype: a fake camera shows the host's QR code; the real "Join a game" screen must
// scan it with jsQR, make an answer, and show an answer QR that a second scanner (fed from a canvas video stream)
// can read back and the host can accept. Headless Chrome only; not part of `npm test`.
const assert = require('assert'), fs = require('fs'), path = require('path'), os = require('os');
const { serve, sleep, launchChrome } = require('./offline-lib');

(async () => {
  const srv = await serve(), base = 'http://localhost:' + srv.address().port;
  let A = null, B = null, ok = false;
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'outwit-scan-'));
  try {
    A = await launchChrome(9343, base);
    const host = await A.open();
    await host.eval('Offline.hostCreate("Hosty")'); await host.until('S.code');
    const offer = await host.eval('Offline.newOffer()');
    // a 640x480 "camera frame" showing the host's QR code, saved as a motion-jpeg file for Chrome's fake camera
    const shot = await host.eval(`(() => { const d = document.createElement('div'); d.style.cssText = 'position:fixed;inset:0;z-index:99;background:#ddd;display:grid;place-items:center'; d.innerHTML = '<div style="width:420px;height:420px">' + Offline.qrSvg(${JSON.stringify(offer)}) + '</div>'; document.body.append(d); return 1; })()`);
    await host.send('Emulation.setDeviceMetricsOverride', { width: 640, height: 480, deviceScaleFactor: 1, mobile: false });
    const jpg = Buffer.from((await host.send('Page.captureScreenshot', { format: 'jpeg', quality: 90 })).result.data, 'base64');
    const file = path.join(tmp, 'cam.mjpeg'); fs.writeFileSync(file, Buffer.concat(Array(30).fill(jpg)));

    B = await launchChrome(9344, base, ['--use-file-for-fake-video-capture=' + file]);
    const guest = await B.open();
    await guest.eval(`document.getElementById('name').value = 'Scanny'; [...document.querySelectorAll('button.big')].find(b => b.textContent === 'Join a game').click(); 1`);
    await guest.until('document.querySelector(".modal .ol-qr svg")', 20000); // scanned the fake camera, made an answer
    const answer = await guest.eval('document.querySelector(".modal textarea").value');
    console.log('guest scanned the host QR through the camera and produced an answer of', answer.length, 'chars');
    assert(answer.startsWith('OW1a~'));

    // the host reads the answer QR back through a video stream and connects
    const opened = host.eval(`(async () => {
      const svg = ${JSON.stringify((await guest.eval('document.querySelector(".modal .ol-qr").innerHTML')))};
      const img = new Image(); img.src = 'data:image/svg+xml;base64,' + btoa(svg); await img.decode();
      const c = document.createElement('canvas'); c.width = 640; c.height = 480; const x = c.getContext('2d');
      x.fillStyle = '#ddd'; x.fillRect(0, 0, 640, 480); x.drawImage(img, 110, 30, 420, 420);
      setInterval(() => x.drawImage(img, 110, 30, 420, 420), 100);
      const text = await new Promise(ok => { const s = Offline.scanner(c.captureStream(10), t => t.startsWith('OW1a~'), ok); });
      const peer = await Offline.acceptAnswer(text); return text === ${JSON.stringify(answer)} && peer.open;
    })()`);
    assert.strictEqual(await opened, true);
    await guest.until('S.state && S.state.room && S.state.room.players.length === 2');
    console.log('host scanned the answer QR; the guest joined the lobby');
    ok = true;
  } catch (e) { console.error('FAILED', e); }
  if (A) await A.close(); if (B) await B.close(); srv.close(); fs.rmSync(tmp, { recursive: true, force: true });
  console.log(ok ? 'offline scan OK' : 'offline scan FAILED'); process.exit(ok ? 0 : 1);
})();
