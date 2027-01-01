// The word-closeness judge needs a 40 MB word-vector file; the offline prototype leaves it (and Clue Me Not) out.
module.exports = { enabled: () => false, judgeClue: async () => { throw new Error('Not available offline'); }, aiClue: async () => { throw new Error('Not available offline'); } };
