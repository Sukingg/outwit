// Secret Tyrant: hidden-role election game. Adapted from the game by Mike Boxleiter, Tommy Maranges and
// Max Temkin (secrethitler.com), licensed CC BY-NC-SA 4.0. This adaptation is shared under the same licence.
const { assert, shuffle } = require('./_util');

const LOYALISTS = { 5: 1, 6: 1, 7: 2, 8: 2, 9: 3, 10: 3 }; // not counting Tyrant
const POWERS = { // by number of Loyalist policies on the board (1st..5th)
  small: [null, null, 'peek', 'execute', 'execute'],
  medium: [null, 'investigate', 'special', 'execute', 'execute'],
  large: ['investigate', 'investigate', 'special', 'execute', 'execute'],
};
const powersFor = n => POWERS[n <= 6 ? 'small' : n <= 8 ? 'medium' : 'large'];

module.exports = {
  id: 'secret-tyrant', order: 9,
  name: 'Secret Tyrant',
  minPlayers: 5, maxPlayers: 10,
  blurb: 'Rebels against hidden Loyalists. Elect governments, pass policies, and work out who is lying.',
  rules: `<p>Everyone gets a secret role: <b>Rebel</b>, <b>Loyalist</b> or <b>Tyrant</b>. With 5–6 players the Loyalist and Tyrant know each other; with 7+ Loyalists know everyone on their side but Tyrant doesn't.</p>
<p><b>Each turn:</b> the President nominates a Chancellor and everyone votes. A majority of Aye votes elects them. The President draws 3 policies and discards 1; the Chancellor enacts 1 of the other 2.</p>
<p>The last elected Chancellor (and, with more than 5 alive, the last President) can't be nominated. Three failed governments in a row enact the top policy with no power.</p>
<p>Loyalist policies unlock <b>presidential powers</b>: peek, investigate, special election, execution. After 5 Loyalist policies the government may <b>veto</b>.</p>
<p><b>Rebels win</b> with 5 Rebel policies or by executing Tyrant. <b>Loyalists win</b> with 6 Loyalist policies, or if Tyrant is elected Chancellor after 3 Loyalist policies.</p>
<p class="muted">Adapted from Secret Hitler by Mike Boxleiter, Tommy Maranges and Max Temkin (secrethitler.com), CC BY-NC-SA 4.0.</p>`,
  create(players) { return new SecretTyrant(players); },
};

class SecretTyrant {
  constructor(players) {
    this.order = players.map(p => p.id);
    const n = this.order.length;
    const roles = shuffle(['tyrant', ...Array(LOYALISTS[n]).fill('loyalist'), ...Array(n - LOYALISTS[n] - 1).fill('rebel')]);
    this.role = Object.fromEntries(this.order.map((id, i) => [id, roles[i]]));
    this.dead = []; this.investigated = []; this.notTyrant = [];
    this.draw = shuffle([...Array(6).fill('L'), ...Array(11).fill('F')]); this.discard = [];
    this.rebel = 0; this.loyalist = 0; this.tracker = 0;
    this.presIdx = Math.floor(Math.random() * n); this.president = this.order[this.presIdx];
    this.chancellor = null; this.lastPresident = null; this.lastChancellor = null;
    this.votes = {}; this.lastVote = null; this.hand = null; this.vetoRefused = false;
    this.notes = {}; this.log = []; this.phase = 'nominate'; this.winner = null; this.reason = null;
  }
  alive() { return this.order.filter(id => !this.dead.includes(id)); }
  eligible() {
    const many = this.alive().length > 5;
    return this.alive().filter(id => id !== this.president && id !== this.lastChancellor && !(many && id === this.lastPresident));
  }
  end(winner, reason) { this.winner = winner; this.reason = reason; this.phase = 'over'; }
  nextPresident() { // rotation continues from presIdx, even after a special election
    do { this.presIdx = (this.presIdx + 1) % this.order.length; } while (this.dead.includes(this.order[this.presIdx]));
    this.president = this.order[this.presIdx];
  }
  startTurn(special) {
    if (special) this.president = special; else this.nextPresident();
    this.chancellor = null; this.votes = {}; this.hand = null; this.vetoRefused = false; this.phase = 'nominate';
  }
  reshuffle() { if (this.draw.length < 3) { this.draw = shuffle([...this.draw, ...this.discard]); this.discard = []; } }
  enact(policy) {
    if (policy === 'L') this.rebel++; else this.loyalist++;
    this.tracker = 0;
    this.log.push(`A ${policy === 'L' ? 'Rebel' : 'Loyalist'} policy was enacted.`);
    if (this.rebel >= 5) this.end('rebel', 'Five Rebel policies were enacted.');
    else if (this.loyalist >= 6) this.end('loyalist', 'Six Loyalist policies were enacted.');
  }
  failedGovernment() {
    this.tracker++;
    if (this.tracker >= 3) { // chaos: top policy, no power, term limits forgotten
      this.lastPresident = null; this.lastChancellor = null;
      this.enact(this.draw.shift()); this.reshuffle();
    }
    if (this.phase !== 'over') this.startTurn();
  }
  action(id, d) {
    assert(this.phase !== 'over', 'Game over');
    assert(!this.dead.includes(id), 'You have been executed');
    if (this.phase === 'nominate') {
      assert(d.type === 'nominate' && id === this.president, 'Waiting for the President to nominate');
      assert(this.eligible().includes(d.target), 'That player can’t be Chancellor right now');
      this.chancellor = d.target; this.votes = {}; this.phase = 'vote';
      return;
    }
    if (this.phase === 'vote') {
      assert(d.type === 'vote', 'Vote now');
      assert(!(id in this.votes), 'Already voted');
      this.votes[id] = !!d.ja;
      if (this.alive().every(x => x in this.votes)) this.countVotes();
      return;
    }
    if (this.phase === 'presDiscard') {
      assert(d.type === 'discard' && id === this.president, 'Waiting for the President');
      const i = Number(d.index);
      assert(Number.isInteger(i) && i >= 0 && i < this.hand.length, 'Pick a policy to discard');
      this.discard.push(...this.hand.splice(i, 1)); this.phase = 'chanEnact';
      return;
    }
    if (this.phase === 'chanEnact') {
      assert(id === this.chancellor, 'Waiting for the Chancellor');
      if (d.type === 'veto') {
        assert(this.loyalist >= 5 && !this.vetoRefused, 'Veto isn’t available');
        this.phase = 'veto'; return;
      }
      const i = Number(d.index);
      assert(d.type === 'enact' && (i === 0 || i === 1), 'Pick a policy to enact');
      const policy = this.hand[i];
      this.discard.push(this.hand[1 - i]); this.hand = null; this.reshuffle();
      this.enact(policy);
      if (this.phase === 'over') return;
      const power = policy === 'F' ? powersFor(this.order.length)[this.loyalist - 1] : null;
      if (power) this.phase = power; else this.startTurn();
      return;
    }
    if (this.phase === 'veto') {
      assert(d.type === 'vetoReply' && id === this.president, 'Waiting for the President');
      if (!d.agree) { this.vetoRefused = true; this.phase = 'chanEnact'; return; }
      this.discard.push(...this.hand); this.hand = null; this.reshuffle();
      this.log.push('The government vetoed the agenda.');
      this.failedGovernment();
      return;
    }
    assert(id === this.president, 'Waiting for the President');
    if (this.phase === 'peek') { assert(d.type === 'done', 'Look, then continue'); return this.startTurn(); }
    if (this.phase === 'investigate') {
      assert(d.type === 'investigate' && d.target !== id && this.alive().includes(d.target), 'Pick another player');
      assert(!this.investigated.includes(d.target), 'That player was already investigated');
      this.investigated.push(d.target);
      (this.notes[id] ||= []).push({ target: d.target, party: this.role[d.target] === 'rebel' ? 'Rebel' : 'Loyalist' });
      this.log.push('The President investigated a player.');
      return this.startTurn();
    }
    if (this.phase === 'special') {
      assert(d.type === 'special' && d.target !== id && this.alive().includes(d.target), 'Pick another player');
      return this.startTurn(d.target);
    }
    if (this.phase === 'execute') {
      assert(d.type === 'execute' && d.target !== id && this.alive().includes(d.target), 'Pick another player');
      this.dead.push(d.target); this.log.push('A player was executed.');
      if (this.role[d.target] === 'tyrant') return this.end('rebel', 'Tyrant was executed.');
      return this.startTurn();
    }
    throw new Error('Not now');
  }
  countVotes() {
    const alive = this.alive();
    const passed = alive.filter(x => this.votes[x]).length * 2 > alive.length;
    this.lastVote = { president: this.president, chancellor: this.chancellor, passed, votes: { ...this.votes } };
    if (!passed) return this.failedGovernment();
    this.lastPresident = this.president; this.lastChancellor = this.chancellor;
    if (this.loyalist >= 3) {
      if (this.role[this.chancellor] === 'tyrant') return this.end('loyalist', 'Tyrant was elected Chancellor.');
      if (!this.notTyrant.includes(this.chancellor)) this.notTyrant.push(this.chancellor);
    }
    this.hand = this.draw.splice(0, 3); this.phase = 'presDiscard';
  }
  knows(me) { // what this player's role lets them see
    const mine = this.role[me];
    if (!mine || mine === 'rebel' || (mine === 'tyrant' && this.order.length > 6)) return {};
    return Object.fromEntries(this.order.filter(id => id !== me && this.role[id] !== 'rebel').map(id => [id, this.role[id]]));
  }
  view(me) {
    const playing = !!this.role[me];
    const seesHand = (this.phase === 'presDiscard' && me === this.president)
      || ((this.phase === 'chanEnact' || this.phase === 'veto') && me === this.chancellor);
    return {
      phase: this.phase, order: this.order, dead: this.dead, president: this.president, chancellor: this.chancellor,
      rebel: this.rebel, loyalist: this.loyalist, tracker: this.tracker, powers: powersFor(this.order.length),
      drawCount: this.draw.length, discardCount: this.discard.length,
      me: playing ? { role: this.role[me], knows: this.knows(me), notes: this.notes[me] || [] } : null,
      eligible: this.phase === 'nominate' ? this.eligible() : [],
      investigated: this.investigated, notTyrant: this.notTyrant,
      voted: Object.keys(this.votes), myVote: me in this.votes ? this.votes[me] : null,
      lastVote: this.lastVote,
      hand: seesHand ? this.hand : null,
      canVeto: this.loyalist >= 5 && !this.vetoRefused,
      peek: this.phase === 'peek' && me === this.president ? this.draw.slice(0, 3) : null,
      log: this.log.slice(-6),
      winner: this.winner, reason: this.reason,
      roles: this.phase === 'over' ? this.role : null,
    };
  }
}

module.exports.Class = SecretTyrant;
