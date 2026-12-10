// Prints what players sent through "Suggest a game", newest first. Run with: npm run suggestions
const { getStore } = require('../lib/store');

(async () => {
  const store = getStore();
  if (store.kind !== 'redis') throw new Error('No Redis settings found. Run this with: npm run suggestions');
  const items = (await store.feedback()).map(x => JSON.parse(x));
  if (!items.length) return console.log('No suggestions yet.');
  // strip control characters so a message can't mess with your terminal
  const clean = s => String(s).replace(/[\u0000-\u001f\u007f-\u009f]+/g, ' ');
  for (const f of items) console.log(`${f.at.slice(0, 16).replace('T', ' ')} UTC  ${clean(f.name) || 'anonymous'}: ${clean(f.text)}`);
})().catch(e => { console.error(e.message); process.exit(1); });
