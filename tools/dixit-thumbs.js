// Small copies (160px wide) of the sample cards shown in the lobby's pack preview: node tools/dixit-thumbs.js
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const dixit = require('../games/dixit'), dir = path.join(__dirname, '..', 'public', 'dixit'), out = path.join(dir, 'thumb');
fs.mkdirSync(out, { recursive: true });
const ids = new Set(Object.values(dixit._samples).flat());
for (const id of ids) {
  const to = path.join(out, id + '.jpg');
  if (!fs.existsSync(to)) execFileSync('sips', ['-Z', '200', '-s', 'formatOptions', '60', path.join(dir, id + '.jpg'), '--out', to], { stdio: 'ignore' });
}
console.log(ids.size, 'thumbnails,', Math.round(fs.readdirSync(out).reduce((n, f) => n + fs.statSync(path.join(out, f)).size, 0) / 1024), 'KB');
