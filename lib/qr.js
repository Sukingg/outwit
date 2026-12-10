// QR code (SVG) for a room's join link, built from the request's own host.
const QRCode = require('qrcode');
async function qrHandler(req, res) {
  const url = new URL(req.url, 'http://x');
  const code = String(url.searchParams.get('code') || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4);
  const proto = req.headers['x-forwarded-proto'] || (req.socket && req.socket.encrypted ? 'https' : 'http');
  const host = req.headers['x-forwarded-host'] || req.headers.host;
  const svg = await QRCode.toString(`${proto}://${host}/room/${code}`, { type: 'svg', margin: 1, errorCorrectionLevel: 'M', color: { dark: '#16132b', light: '#ffffff' } });
  res.statusCode = 200;
  res.setHeader('Content-Type', 'image/svg+xml');
  res.setHeader('Cache-Control', 'public, max-age=3600');
  res.end(svg);
}
module.exports = { qrHandler };
