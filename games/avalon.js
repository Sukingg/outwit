// Avalon: hidden-role quest game. Merlin knows who is evil but must not get caught knowing.
const { assert, shuffle } = require('./_util');

const EVIL = {
  5: ['assassin', 'morgana'], 6: ['assassin', 'morgana'], 7: ['assassin', 'morgana', 'oberon'],
  8: ['assassin', 'morgana', 'minion'], 9: ['assassin', 'morgana', 'mordred'], 10: ['assassin', 'morgana', 'mordred', 'oberon'],
};
const QUESTS = { 5: [2, 3, 2, 3, 3], 6: [2, 3, 4, 3, 4], 7: [2, 3, 3, 4, 4], 8: [3, 4, 4, 5, 5], 9: [3, 4, 4, 5, 5], 10: [3, 4, 4, 5, 5] };
const MAX_REJECTS = 5;
const isEvil = r => r !== 'merlin' && r !== 'percival' && r !== 'servant';

module.exports = {
  id: 'avalon', order: 10,
  name: 'Avalon',
  minPlayers: 5, maxPlayers: 10,
  blurb: 'Send trusted knights on quests while hidden traitors sabotage them. Protect Merlin.',
  rules: `<p>Everyone is secretly <b>Good</b> or <b>Evil</b>. Good wins by completing 3 of 5 quests; Evil wins by failing 3.</p>
<p><b>Each round</b> the leader proposes a team and everyone votes. A majority approves it; a tie rejects it. If ${MAX_REJECTS} teams in a row are rejected, Evil wins.</p>
<p>Team members secretly play <b>Success</b> or <b>Fail</b>. Good players must play Success. One Fail sinks the quest, except quest 4 with 7+ players, which needs two.</p>
<p>If Good completes 3 quests, the <b>Assassin</b> gets one shot: name Merlin and Evil wins instead.</p>
<ul><li><b>Merlin</b> sees Evil (except Mordred).</li><li><b>Percival</b> sees Merlin and Morgana, without knowing which is which.</li>
<li><b>Morgana</b> looks like Merlin to Percival.</li><li><b>Mordred</b> is hidden from Merlin.</li><li><b>Oberon</b> is Evil, but he and the other Evil players don't know each other.</li></ul>`,
  create(players) { return new Avalon(players); },
};

class Avalon {
  constructor(players) {
    this.order = players.map(p => p.id);
    const n = this.order.length;
    const good = ['merlin', 'percival', ...Array(n - EVIL[n].length - 2).fill('servant')];
    const roles = shuffle([...good, ...EVIL[n]]);
    this.role = Object.fromEntries(this.order.map((id, i) => [id, roles[i]]));
    this.leaderIdx = Math.floor(Math.random() * n);
    this.quest = 0; this.results = []; this.rejects = 0;
    this.team = []; this.votes = {}; this.cards = {}; this.lastVote = null; this.lastQuest = null;
    this.phase = 'propose'; this.winner = null; this.reason = null; this.target = null;
  }
  get leader() { return this.order[this.leaderIdx]; }
  size() { return QUESTS[this.order.length][this.quest]; }
  failsNeeded() { return this.quest === 3 && this.order.length >= 7 ? 2 : 1; }
  end(winner, reason) { this.winner = winner; this.reason = reason; this.phase = 'over'; }
  nextLeader() { this.leaderIdx = (this.leaderIdx + 1) % this.order.length; this.team = []; this.votes = {}; this.phase = 'propose'; }
  action(id, d) {
    assert(this.role[id], 'You are not in this game');
    if (this.phase === 'propose') {
      assert(d.type === 'propose' && id === this.leader, 'Waiting for the leader to pick a team');
      const team = [...new Set(d.team || [])];
      assert(team.length === this.size() && team.every(x => this.role[x]), `Pick ${this.size()} players`);
      this.team = team; this.votes = {}; this.phase = 'vote';
      return;
    }
    if (this.phase === 'vote') {
      assert(d.type === 'vote', 'Vote now');
      assert(!(id in this.votes), 'Already voted');
      this.votes[id] = !!d.approve;
      if (!this.order.every(x => x in this.votes)) return;
      const passed = this.order.filter(x => this.votes[x]).length * 2 > this.order.length;
      this.lastVote = { leader: this.leader, team: this.team, passed, votes: { ...this.votes } };
      if (passed) { this.rejects = 0; this.cards = {}; this.phase = 'quest'; return; }
      this.rejects++;
      if (this.rejects >= MAX_REJECTS) return this.end('evil', `${MAX_REJECTS} teams in a row were rejected.`);
      return this.nextLeader();
    }
    if (this.phase === 'quest') {
      assert(d.type === 'quest' && this.team.includes(id), 'Only the team goes on the quest');
      assert(!(id in this.cards), 'Already played');
      const success = !!d.success;
      assert(success || isEvil(this.role[id]), 'Good players must play Success');
      this.cards[id] = success;
      if (!this.team.every(x => x in this.cards)) return;
      const fails = this.team.filter(x => !this.cards[x]).length;
      const ok = fails < this.failsNeeded();
      this.results.push(ok); this.lastQuest = { quest: this.quest + 1, fails, ok }; this.cards = {};
      if (this.results.filter(r => !r).length >= 3) return this.end('evil', 'Three quests failed.');
      if (this.results.filter(r => r).length >= 3) { this.phase = 'assassinate'; return; }
      this.quest++;
      return this.nextLeader();
    }
    if (this.phase === 'assassinate') {
      assert(d.type === 'assassinate' && this.role[id] === 'assassin', 'Waiting for the Assassin');
      assert(this.role[d.target] && !isEvil(this.role[d.target]), 'Pick a Good player');
      this.target = d.target;
      if (this.role[d.target] === 'merlin') return this.end('evil', 'The Assassin found Merlin.');
      return this.end('good', 'Three quests succeeded and Merlin survived.');
    }
    throw new Error('Game over');
  }
  knows(me) { // id -> what this player is allowed to learn about them
    const mine = this.role[me], others = this.order.filter(id => id !== me), out = {};
    if (!mine) return out;
    for (const id of others) {
      const r = this.role[id];
      if (mine === 'merlin') { if (isEvil(r) && r !== 'mordred') out[id] = 'Evil'; }
      else if (mine === 'percival') { if (r === 'merlin' || r === 'morgana') out[id] = 'Merlin?'; }
      else if (isEvil(mine) && mine !== 'oberon') { if (isEvil(r) && r !== 'oberon') out[id] = 'Evil'; }
    }
    return out;
  }
  view(me) {
    const mine = this.role[me];
    const showEvil = this.phase === 'assassinate'; // Evil players pick together out loud
    return {
      phase: this.phase, order: this.order, leader: this.leader, quest: this.quest + 1,
      sizes: QUESTS[this.order.length], twoFails: this.order.length >= 7, results: this.results, rejects: this.rejects, maxRejects: MAX_REJECTS,
      teamSize: this.size(), team: this.team,
      me: mine ? { role: mine, evil: isEvil(mine), knows: this.knows(me) } : null,
      rolesInPlay: Object.values(this.role).slice().sort(),
      voted: Object.keys(this.votes), myVote: me in this.votes ? this.votes[me] : null,
      lastVote: this.lastVote, lastQuest: this.lastQuest,
      played: Object.keys(this.cards), myCard: me in this.cards ? this.cards[me] : null,
      goodPlayers: showEvil && mine === 'assassin' ? this.order.filter(id => !isEvil(this.role[id])) : [],
      winner: this.winner, reason: this.reason, target: this.target,
      roles: this.phase === 'over' ? this.role : null,
    };
  }
}

module.exports.Class = Avalon;
module.exports._data = { EVIL, QUESTS };
