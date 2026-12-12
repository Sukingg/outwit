// Pattern Memory screen: the shared memory screen with patterns drawn on this phone from their codes (public/pattern-art.js).
// Patterns have no names, so the answers are shown by colour of ring and a tick or cross only.
GameUI['pattern-memory'] = MemoryUI({
  cls: 'pm', noun: 'pattern', nouns: 'patterns', Noun: 'Pattern', Nouns: 'Patterns',
  frame: (code, cls = '') => { const s = h('span', { class: 'fm-flag fm-pat ' + cls }); s.innerHTML = PatternArt.svg(code); return s; },
});
