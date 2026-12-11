// Code Names: two teams, a 5x5 grid of words, one-word clues from each team's spymaster.
const { assert, shuffle } = require('./_util');

const WORDS = `apple anchor island volcano pirate rocket mirror candle pyramid castle dragon ghost piano violin guitar
umbrella compass lighthouse desert jungle glacier tornado rainbow thunder diamond crown treasure museum library
hospital airport bridge tunnel subway elevator ladder hammer scissors needle blanket pillow kitchen garden forest
river ocean penguin dolphin octopus tiger giraffe kangaroo spider butterfly honey chocolate pizza sushi pancake
cheese coffee lemon pumpkin carrot mushroom wedding birthday passport camera telescope robot satellite planet
comet moon winter fireplace balloon kite circus magician detective prison judge doctor teacher farmer astronaut
chef soldier king queen knight wizard vampire mummy skeleton perfume wallet ticket stadium trophy medal helmet
bicycle train submarine parachute chess puzzle dice casino orchestra theater newspaper radio battery magnet
engine wheel window keyboard bakery market harbor canyon waterfall cactus coral shark whale eagle owl parrot
wolf horse saddle cowboy ninja igloo tent map clock shadow bank bark bat bow crane date fan jam key light
match mouse nail net palm park pitch ring rock seal spring star strike suit table watch wave`.split(/\s+/).filter(Boolean);

const TEAMS = ['red', 'blue'];
const other = t => (t === 'red' ? 'blue' : 'red');

module.exports = {
  id: 'code-names', order: 11,
  name: 'Code Names',
  minPlayers: 4, maxPlayers: 12,
  blurb: 'Two teams, 25 words, one-word clues. Find your agents and never touch the assassin.',
  rules: `<p>Two teams, each with one <b>spymaster</b> and at least one <b>operative</b>. The grid has 25 words. Only the spymasters see which are red agents, blue agents, bystanders, or the <b>assassin</b>. The team that starts has 9 agents, the other 8.</p>
<p>On your turn the spymaster gives <b>one word and a number</b>, e.g. <code>ocean 2</code>. The word can't be one on the board or part of one.</p>
<p>Operatives guess one word at a time, up to the number plus one. A number of 0 means no limit. You must guess at least once, then you may pass.</p>
<p>Your agent: keep going. A bystander or the other team's agent ends your turn. The <b>assassin</b> loses the game at once.</p>
<p>First team to find all its agents wins.</p>`,
  create(players) { return new CodeNames(players); },
};

class CodeNames {
  constructor(players) {
    this.order = players.map(p => p.id);
    this.team = {}; this.spy = {};
    shuffle(this.order.slice()).forEach((id, i) => { this.team[id] = TEAMS[i % 2]; if (i < 2) this.spy[TEAMS[i]] = id; });
    this.start = TEAMS[Math.floor(Math.random() * 2)]; this.turn = this.start;
    this.words = shuffle(WORDS.slice()).slice(0, 25);
    this.key = shuffle([...Array(9).fill(this.start), ...Array(8).fill(other(this.start)), ...Array(7).fill('neutral'), 'assassin']);
    this.shown = Array(25).fill(false);
    this.phase = 'teams'; this.clue = null; this.guessesLeft = 0; this.guessed = 0; this.log = [];
    this.winner = null; this.reason = null; this.turnNo = 0;
  }
  isSpy(id) { return TEAMS.some(t => this.spy[t] === id); }
  operatives(t) { return this.order.filter(id => this.team[id] === t && this.spy[t] !== id); }
  ready() { return TEAMS.every(t => this.spy[t] && this.operatives(t).length > 0); }
  left(t) { return this.key.filter((k, i) => k === t && !this.shown[i]).length; }
  end(winner, reason) { this.winner = winner; this.reason = reason; this.phase = 'over'; }
  pass() { this.turn = other(this.turn); this.clue = null; this.phase = 'clue'; }
  action(id, d) {
    const mine = this.team[id];
    assert(mine, 'You are not in this game');
    if (this.phase === 'teams') {
      if (d.type === 'seat') {
        assert(TEAMS.includes(d.team), 'Pick a team');
        for (const t of TEAMS) if (this.spy[t] === id) delete this.spy[t];
        this.team[id] = d.team;
        if (d.spy) this.spy[d.team] = id;
        return;
      }
      assert(d.type === 'begin', 'Choose teams');
      assert(this.ready(), 'Each team needs a spymaster and an operative');
      this.phase = 'clue';
      return;
    }
    if (this.phase === 'clue') {
      assert(d.type === 'clue' && this.spy[this.turn] === id, 'Waiting for the spymaster’s clue');
      const word = String(d.word || '').trim().toLowerCase();
      assert(/^[a-z][a-z'-]{0,23}$/.test(word), 'One word, letters only');
      assert(!this.words.some((w, i) => !this.shown[i] && (w.includes(word) || word.includes(w))), 'That clue is too close to a word on the board');
      const n = Number(d.count);
      assert(Number.isInteger(n) && n >= 0 && n <= 9, 'Pick a number from 0 to 9');
      this.clue = { word, count: n }; this.guessesLeft = n === 0 ? 25 : n + 1; this.guessed = 0;
      this.turnNo++; this.log.push({ team: this.turn, word, count: n });
      this.phase = 'guess';
      return;
    }
    if (this.phase === 'guess') {
      assert(mine === this.turn && !this.isSpy(id), 'Only the current team’s operatives guess');
      if (d.type === 'pass') { assert(this.guessed > 0, 'Guess at least once first'); return this.pass(); }
      const i = Number(d.index);
      assert(d.type === 'guess' && Number.isInteger(i) && i >= 0 && i < 25 && !this.shown[i], 'Pick a hidden word');
      this.shown[i] = true; this.guessed++; this.guessesLeft--;
      const k = this.key[i];
      if (k === 'assassin') return this.end(other(this.turn), `The ${this.turn} team picked the assassin.`);
      for (const t of TEAMS) if (this.left(t) === 0) return this.end(t, `All ${t} agents were found.`);
      if (k !== this.turn || this.guessesLeft <= 0) this.pass();
      return;
    }
    throw new Error('Game over');
  }
  view(me) {
    const seeAll = this.phase === 'over' || (this.phase !== 'teams' && this.isSpy(me));
    return {
      phase: this.phase, turn: this.turn, turnNo: this.turnNo,
      teams: this.order.map(id => ({ id, team: this.team[id], spy: this.isSpy(id) })),
      me: this.team[me] ? { team: this.team[me], spy: this.isSpy(me) } : null,
      ready: this.ready(),
      cards: this.phase === 'teams' ? [] : this.words.map((w, i) => ({ word: w, shown: this.shown[i], color: this.shown[i] || seeAll ? this.key[i] : null })),
      left: { red: this.left('red'), blue: this.left('blue') },
      clue: this.clue, guessed: this.guessed, guessesLeft: this.guessesLeft, log: this.log.slice(-8),
      winner: this.winner, reason: this.reason,
    };
  }
}

module.exports.Class = CodeNames;
module.exports._data = { WORDS };
