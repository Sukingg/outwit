// Word-closeness judge for Clue Me Not, using ConceptNet Numberbatch word vectors (the approach chainle.io uses).
// No API calls and no key: the same clue always gets the same score. Licence and source: lib/data/LICENSE.md.
const fs = require('fs');
const path = require('path');
const { CLUES } = require('./clues');

const DIM = 300;
// [cosine similarity, score shown]. Looser associations ("pirate" / "treasure") sit low in cosine, so the bottom
// is lifted; same-category words ("piano" / "violin") sit high, so few pairs besides near-synonyms reach the threshold (which ends the clue phase).
const CURVE = [[0, 4], [0.05, 14], [0.1, 28], [0.15, 40], [0.2, 50], [0.3, 62], [0.4, 69], [0.5, 75], [0.6, 80], [0.7, 85], [0.8, 91], [0.85, 95], [0.9, 98], [1, 100]];

// The hand-written give-aways score this much, whether the computer or a player says them.
const HAND = [98, 97, 96];
const handScore = (secret, clue) => { const i = (CLUES[secret] || []).indexOf(clue); return i < 0 ? 0 : HAND[i]; };

let data = null;
function load() {
  if (data) return data;
  const words = fs.readFileSync(path.join(__dirname, 'data', 'words.txt'), 'utf8').split('\n');
  const raw = fs.readFileSync(path.join(__dirname, 'data', 'vectors.bin'));
  const vec = new Int8Array(raw.buffer, raw.byteOffset, raw.length);
  const norm = new Float64Array(words.length);
  for (let w = 0; w < words.length; w++) { let s = 0; for (let i = w * DIM, end = i + DIM; i < end; i++) s += vec[i] * vec[i]; norm[w] = Math.sqrt(s); }
  return (data = { words, vec, norm, index: new Map(words.map((w, i) => [w, i])) });
}
function cosine(a, b) {
  const { vec, norm } = load();
  let s = 0;
  for (let i = 0; i < DIM; i++) s += vec[a * DIM + i] * vec[b * DIM + i];
  return s / (norm[a] * norm[b]);
}
function toScore(cos) {
  if (cos <= 0) return 1;
  const i = CURVE.findIndex(([c]) => c >= cos);
  if (i < 0) return 100;
  const [c0, s0] = CURVE[i - 1], [c1, s1] = CURVE[i];
  return Math.floor(s0 + (s1 - s0) * (cos - c0) / (c1 - c0));
}

async function judgeClue(secret, clue) {
  const { index } = load();
  const s = index.get(secret.toLowerCase()), c = index.get(clue.toLowerCase());
  const hand = handScore(secret.toLowerCase(), clue.toLowerCase());
  if (hand) return { refused: false, reason: '', score: Math.max(hand, c === undefined ? 0 : toScore(cosine(s, c))) };
  if (c === undefined) return { refused: true, reason: 'not a word I know', score: 0 };
  return { refused: false, reason: '', score: toScore(cosine(s, c)) };
}

// The computer's own clue: the strongest hand-written one not already used. For a word without any,
// the closest everyday word that isn't a form of the secret.
async function aiClue(secret, previous = []) {
  const key = secret.toLowerCase(), used = previous.map(w => w.toLowerCase());
  const ready = (CLUES[key] || []).find(c => !used.some(u => c.startsWith(u) || u.startsWith(c)));
  if (ready) return { clue: ready, score: (await judgeClue(key, ready)).score };
  const { words, index } = load();
  const s = index.get(key);
  const stem = key.slice(0, Math.max(4, key.length - 2));
  let best = null, bestCos = -1;
  for (let i = 0; i < Math.min(20000, words.length); i++) {
    const w = words[i];
    if (w.length < 3 || w.includes(stem) || key.includes(w) || used.some(u => w.startsWith(u) || u.startsWith(w))) continue;
    const cos = cosine(s, i);
    if (cos > bestCos) { best = w; bestCos = cos; }
  }
  return { clue: best, score: toScore(bestCos) };
}

const enabled = () => true;
module.exports = { enabled, judgeClue, aiClue };
