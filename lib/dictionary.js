// The word list Bananagrams checks against: ENABLE, a public-domain list of about 173,000 words (see lib/data/LICENSE.md).
const fs = require('fs');
const path = require('path');

let words = null;
function isWord(w) {
  words ||= new Set(fs.readFileSync(path.join(__dirname, 'data', 'enable1.txt'), 'utf8').split(/\r?\n/).filter(Boolean));
  return words.has(String(w).toLowerCase());
}
module.exports = { isWord };
