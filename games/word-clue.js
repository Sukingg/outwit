// Clue Me Not: hidden-word game. Give one-word clues the game scores for closeness; others guess the word.
// Structure follows the show's "Hidden Word" as adapted by Mindverse: envelopes of 5 words, up to 10 scored
// clues, a 75% clue ends the clue phase, otherwise the AI adds its own strong clue; 2 attempts per word.
const { assert, shuffle } = require('./_util');

const ENVELOPE = 5, MAX_CLUES = 10, THRESHOLD = 75, ATTEMPTS = 2;
const PICK_MS = 45000, CLUE_MS = 120000, GUESS_MS = 120000;

const WORDS = `apple anchor island volcano pirate rocket mirror candle pyramid castle dragon ghost piano violin guitar
umbrella compass lighthouse desert jungle glacier tornado rainbow thunder diamond crown treasure museum library
hospital airport bridge tunnel subway elevator ladder hammer scissors needle blanket pillow kitchen garden forest
river ocean penguin dolphin octopus tiger giraffe kangaroo spider butterfly honey chocolate pizza sushi pancake
cheese coffee lemon pumpkin carrot mushroom popcorn wedding birthday holiday vacation passport camera telescope
microscope robot satellite planet comet moon sunset winter summer snowman fireplace chimney balloon kite circus
magician detective prison judge doctor teacher farmer astronaut chef soldier king queen knight wizard vampire
zombie mummy skeleton tattoo perfume lipstick wallet ticket stadium marathon trophy medal helmet bicycle train
submarine parachute volleyball chess puzzle dice casino lottery orchestra theater cinema newspaper radio
battery magnet engine wheel window keyboard password email headphones sandwich bakery market harbor canyon
waterfall cactus bamboo coral shark whale eagle owl parrot squirrel wolf horse saddle cowboy ninja samurai
igloo tent backpack map clock calendar shadow echo dream memory secret`.split(/\s+/).filter(Boolean);

const norm = s => String(s || '').toLowerCase().replace(/[^a-z]/g, '');
const stem = w => w.replace(/(ies|es|s)$/, '');
const same = (a, b) => { a = norm(a); b = norm(b); return !!a && (a === b || a + 's' === b || b + 's' === a || a + 'es' === b || b + 'es' === a || (a.endsWith('y') && a.slice(0, -1) + 'ies' === b) || (b.endsWith('y') && b.slice(0, -1) + 'ies' === a)); };

module.exports = {
  id: 'word-clue', order: 5,
  name: 'Clue Me Not',
  minPlayers: 2, maxPlayers: 8,
  blurb: 'Say everything but the word. Every clue gets a closeness score; your friends try to guess your hidden word.',
  rules: `<p>Everyone gets an <b>envelope of ${ENVELOPE} words</b> and secretly picks one as their <b>Hidden Word</b> (round 2 uses another word from the same envelope).</p>
<p>Players take turns as the <b>clue-giver</b>:</p>
<ol><li><b>Give clues</b> (2 minutes): up to ${MAX_CLUES} single words, one at a time. Any word is allowed, even a synonym. Each clue is scored for how close its meaning is to your word, and <b>everyone sees every clue and its score</b>. A clue at <b>${THRESHOLD}% or more</b> ends the clue phase at once.</li>
<li>If no clue reaches ${THRESHOLD}% after ${MAX_CLUES} clues, 2 minutes, or when you stop early, <b>the computer adds its own strong clue</b> (95% or more), which often gives the word away.</li>
<li><b>Guess</b> (2 minutes): everyone else makes one guess. Guesses are revealed together.</li></ol>
<p>Refused clues don't count: your word, its forms or derived words, and repeats.</p>
<p><b>Scoring:</b> each player who guesses right scores <b>+1</b> and the word ends. If nobody does, the clue-giver scores <b>+1</b> and gets a second attempt (earlier clues stay on the board); nobody again gives <b>+2</b> more. <b>Round 2 doubles</b> all points.</p>
<p class="muted">Scores come from ConceptNet Numberbatch word vectors (CC BY-SA 4.0), plus a hand-written list of give-away words that score 96% or more. Guesses ignore capitals and plurals; a synonym is still wrong.</p>`,
  create(players, opts) { return new WordClue(players, opts); },

  // Server-side async steps (AI calls) run before an action. Never trusts client-sent scores.
  async prepareAction(inst, pid, data, ctx) {
    delete data.judged;
    if (inst.mode === 'ai' && data.type === 'clue' && inst.phase === 'clue' && pid === inst.giver) {
      const clue = inst.checkClue(data.clue);
      data.judged = await ctx.judgeClue(inst.word, clue, inst.clues.map(c => c.text));
    }
    return data;
  },
  // Runs after every action or timer: fills in the AI's own clue when one is owed.
  async settle(inst, ctx) {
    if (inst.phase !== 'aiClue') return false;
    try { const c = await ctx.aiClue(inst.word, inst.clues.map(x => x.text)); inst.addAiClue(c.clue, c.score); }
    catch { inst.addAiClue(null, null); }
    return true;
  },
  _same: same,
};

class WordClue {
  constructor(players, opts = {}) {
    this.mode = opts.ai ? 'ai' : 'plain';
    this.order = players.map(p => p.id);
    this.score = Object.fromEntries(this.order.map(id => [id, 0]));
    const deck = shuffle(WORDS.slice());
    this.envelope = Object.fromEntries(this.order.map(id => [id, deck.splice(0, ENVELOPE)]));
    this.used = Object.fromEntries(this.order.map(id => [id, []]));
    this.round = 0; this.history = [];
    this.startRound();
  }
  get mult() { return this.round === 2 ? 2 : 1; }
  guessers() { return this.order.filter(id => id !== this.giver); }
  startRound() {
    this.round++;
    if (this.round > 2) { this.phase = 'over'; this.giver = null; this.deadline = null; return; }
    this.picks = {}; this.giverIdx = -1; this.giver = null;
    this.phase = 'pick'; this.deadline = Date.now() + PICK_MS;
  }
  available(id) { return this.envelope[id].filter(w => !this.used[id].includes(w)); }
  finishPick() {
    for (const id of this.order) if (!this.picks[id]) this.picks[id] = this.available(id)[0];
    for (const id of this.order) this.used[id].push(this.picks[id]);
    this.nextGiver();
  }
  nextGiver() {
    this.giverIdx++;
    if (this.giverIdx >= this.order.length) return this.startRound();
    this.giver = this.order[this.giverIdx];
    this.word = this.picks[this.giver];
    this.clues = []; this.attempt = 1; this.reveal = null; this.aiClueFailed = false;
    this.startClues();
  }
  startClues() { this.phase = 'clue'; this.attemptClues = 0; this.guesses = {}; this.deadline = Date.now() + CLUE_MS; }
  endClues() { // no 75% clue: the AI owes a clue (or, without AI, go straight to guessing)
    if (this.mode === 'ai') { this.phase = 'aiClue'; this.deadline = null; }
    else this.startGuess();
  }
  startGuess() { this.phase = 'guess'; this.guesses = {}; this.deadline = Date.now() + GUESS_MS; }
  addAiClue(text, score) {
    if (text) this.clues.push({ text, score, by: 'ai', attempt: this.attempt });
    else this.aiClueFailed = true;
    this.startGuess();
  }
  tick(now) {
    if (!this.deadline || now < this.deadline) return false;
    if (this.phase === 'pick') this.finishPick();
    else if (this.phase === 'clue') this.endClues();
    else if (this.phase === 'guess') this.resolve();
    else return false;
    return true;
  }
  nextDeadline() { return this.phase === 'aiClue' ? 0 : this.deadline; }
  checkClue(raw) {
    const clue = String(raw || '').trim();
    assert(/^[A-Za-z][A-Za-z'-]{0,23}$/.test(clue), 'One word, letters only');
    const c = norm(clue), w = norm(this.word);
    assert(!same(clue, this.word) && !c.includes(stem(w)) && !(stem(c).length >= 4 && w.includes(stem(c))), 'Refused: that’s your word or a form of it');
    assert(!this.clues.some(x => same(x.text, clue)), 'Refused: already used');
    return clue;
  }
  action(id, d) {
    if (d.type === 'next') { assert(this.phase === 'turnEnd', 'Not yet'); return this.nextGiver(); }
    if (this.phase === 'pick') {
      assert(d.type === 'pick', 'Pick your hidden word');
      assert(!this.picks[id], 'Already picked');
      assert(this.available(id).includes(d.word), 'Pick a word from your envelope');
      this.picks[id] = d.word;
      if (this.order.every(x => this.picks[x])) this.finishPick();
      return;
    }
    if (this.phase === 'clue') {
      assert(id === this.giver, 'Waiting for the clue-giver');
      if (d.type === 'stop') { assert(this.mode === 'ai' || this.attemptClues > 0, 'Give at least one clue first'); return this.endClues(); }
      assert(d.type === 'clue', 'Give a clue');
      const clue = this.checkClue(d.clue);
      let score = null;
      if (this.mode === 'ai') {
        assert(d.judged && Number.isFinite(d.judged.score), 'That clue could not be scored');
        assert(!d.judged.refused, 'Refused: ' + (d.judged.reason || 'too close to your word'));
        score = Math.max(0, Math.min(100, Math.round(d.judged.score)));
      }
      this.clues.push({ text: clue, score, by: 'giver', attempt: this.attempt });
      this.attemptClues++;
      if (score != null && score >= THRESHOLD) return this.startGuess();
      if (this.attemptClues >= MAX_CLUES) return this.endClues();
      return;
    }
    if (this.phase === 'guess') {
      assert(id !== this.giver && d.type === 'guess', 'Guessers guess now');
      assert(!(id in this.guesses), 'Already guessed');
      const gs = String(d.guess || '').trim().slice(0, 30);
      assert(gs, 'Type a guess');
      this.guesses[id] = gs;
      if (this.guessers().every(x => x in this.guesses)) this.resolve();
      return;
    }
    throw new Error('Not now');
  }
  resolve() {
    const right = this.guessers().filter(id => same(this.guesses[id], this.word));
    const entry = { attempt: this.attempt, guesses: { ...this.guesses }, right };
    if (right.length) {
      right.forEach(id => (this.score[id] += this.mult));
      this.reveal = { ...entry, giverPoints: 0 };
      return this.endWord();
    }
    const pts = this.attempt * this.mult; // +1 after attempt 1, +2 more after attempt 2
    this.score[this.giver] += pts;
    this.reveal = { ...entry, giverPoints: pts };
    if (this.attempt >= ATTEMPTS) return this.endWord();
    this.attempt++; this.aiClueFailed = false;
    this.startClues();
  }
  endWord() {
    this.phase = 'turnEnd'; this.deadline = null;
    this.history.push({ round: this.round, giver: this.giver, word: this.word, clues: this.clues.map(c => ({ text: c.text, score: c.score, by: c.by })), solvedBy: this.reveal.right });
  }
  view(me) {
    const isGiver = me === this.giver;
    const showWord = isGiver || this.phase === 'turnEnd' || this.phase === 'over';
    return {
      phase: this.phase, mode: this.mode, round: this.round, mult: this.mult, giver: this.giver, attempt: this.attempt, attempts: ATTEMPTS,
      threshold: THRESHOLD, maxClues: MAX_CLUES, cluesThisAttempt: this.attemptClues || 0,
      deadlineIn: this.deadline ? Math.max(0, this.deadline - Date.now()) : null,
      envelope: this.envelope[me] ? this.available(me) : null,
      myPick: this.picks ? this.picks[me] || null : null,
      picked: this.picks ? Object.keys(this.picks) : [],
      word: showWord ? this.word : null,
      clues: this.clues || [],
      aiClueFailed: !!this.aiClueFailed,
      guessed: Object.keys(this.guesses || {}), myGuess: this.guesses ? this.guesses[me] || null : null,
      reveal: this.reveal,
      scores: this.order.map(id => ({ id, score: this.score[id] })).sort((a, b) => (this.phase === 'over' ? b.score - a.score : 0)),
      history: this.history,
    };
  }
}

module.exports.Class = WordClue;
module.exports._data = { WORDS };
