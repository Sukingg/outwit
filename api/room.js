// Vercel serverless function: every room request (create, join, poll, actions).
const { httpHandler } = require('../lib/hub');
module.exports = httpHandler;
