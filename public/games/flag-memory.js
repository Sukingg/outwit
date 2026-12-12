// Flag Memory screen: the shared memory screen with flag pictures (flag-icons, MIT) and the country names on the answers.
GameUI['flag-memory'] = MemoryUI({
  noun: 'flag', nouns: 'flags', Noun: 'Flag', Nouns: 'Flags',
  // a flag in a fixed 4:3 frame with a thin border, so white flags don't vanish
  frame: (code, cls = '') => h('span', { class: 'fm-flag ' + cls }, h('img', { src: `/flags/${code}.svg`, alt: '', draggable: 'false' })),
  preload: codes => { for (const code of codes) new Image().src = `/flags/${code}.svg`; },
  caption: (v, code) => v.names[code],
});
