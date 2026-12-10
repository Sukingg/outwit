// Vercel serverless function: QR code SVG for a room's join link.
const { qrHandler } = require('../lib/qr');
module.exports = qrHandler;
