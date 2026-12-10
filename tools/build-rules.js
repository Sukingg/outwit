// Writes docs/how-to-play.md from each game's in-app rules, so the two never drift. Run with: npm run docs
const fs = require('fs');
const path = require('path');
const { list } = require('../games');

const entities = { '&amp;': '&', '&lt;': '<', '&gt;': '>' };
const markdown = html => html
  .replace(/\r?\n/g, ' ')
  .replace(/<li>/g, '\n- ').replace(/<\/(p|ul|ol)>/g, '\n\n').replace(/<(p|ul|ol)[^>]*>|<\/li>/g, '')
  .replace(/<\/?b>/g, '**').replace(/<\/?code>/g, '`')
  .replace(/<[^>]+>/g, '')
  .replace(/&(amp|lt|gt);/g, m => entities[m])
  .replace(/[ \t]+\n/g, '\n').replace(/\n[ \t]+/g, '\n').replace(/\n{3,}/g, '\n\n').replace(/\n\n(?=- )/g, '\n\n').trim();
const shots = path.join(__dirname, '..', 'docs', 'screenshots', 'games');
const captions = fs.existsSync(path.join(shots, 'captions.json')) ? JSON.parse(fs.readFileSync(path.join(shots, 'captions.json'), 'utf8')) : {};
// pictures side by side, each with a line saying what you're looking at
const pictures = g => (captions[g.id] ? ['<table><tr>' + captions[g.id].map((c, i) =>
  `<td width="320" valign="top"><img src="screenshots/games/${g.id}-${i + 1}.png" width="300" alt="${g.name}: ${c}"><br><sub>${c}</sub></td>`).join('') + '</tr></table>', ''] : []);
const players = g => (g.minPlayers === g.maxPlayers ? `${g.minPlayers} players` : `${g.minPlayers}–${g.maxPlayers} players`);

const out = ['# How to play', '', '_Generated from the in-app rules by `npm run docs`. Edit the rules in `games/`, not here._', '',
  ...list.map(g => `- [${g.name}](#${g.name.toLowerCase().replace(/[^a-z0-9 -]/g, '').replace(/ /g, '-')}) (${players(g)})`), '',
  ...list.flatMap(g => [`## ${g.name}`, '', `*${players(g)}.* ${g.blurb}`, '', markdown(g.rules), '', ...pictures(g)])];
fs.writeFileSync(path.join(__dirname, '..', 'docs', 'how-to-play.md'), out.join('\n'));
console.log(`wrote docs/how-to-play.md (${list.length} games)`);
