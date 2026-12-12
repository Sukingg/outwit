// Draws a Pattern Memory pattern from its code, the same way on every phone: "p" + a colour set (0-5) + 16 tiles (0-7)
// for a 4 × 4 board. Every tile is a different shape, so the patterns can be told apart by shape and position and not only
// by colour, and each colour set pairs a dark with a light for strong contrast. games/pattern-memory.js makes the codes.
const PatternArt = (() => {
  // background, main colour, accent
  const PALETTES = [['#1b1740', '#ffd24a', '#ff7aa8'], ['#fff4d6', '#2b3a9a', '#e8336b'], ['#0d6a6f', '#fff3c4', '#ff9248'],
    ['#efe9ff', '#5a3fe0', '#16132b'], ['#2d1f66', '#7fe0a8', '#ffffff'], ['#ffd24a', '#16132b', '#3d8bff']];
  const CELLS = 4;
  // one tile, drawn in a 10 × 10 square at (x, y): 0 empty, 1 solid, 2 dot, 3 bar across, 4 bar down, 5 and 6 corner triangles, 7 diamond (accent)
  const tile = (t, x, y) => [
    '',
    `<rect x="${x - .1}" y="${y - .1}" width="10.2" height="10.2" class="m"/>`, // a hair wider, so no line shows between two solid tiles
    `<circle cx="${x + 5}" cy="${y + 5}" r="3.6" class="m"/>`,
    `<rect x="${x}" y="${y + 3.5}" width="10" height="3" class="m"/>`,
    `<rect x="${x + 3.5}" y="${y}" width="3" height="10" class="m"/>`,
    `<polygon points="${x},${y} ${x},${y + 10} ${x + 10},${y + 10}" class="m"/>`,
    `<polygon points="${x},${y} ${x + 10},${y} ${x + 10},${y + 10}" class="m"/>`,
    `<polygon points="${x + 5},${y + 1} ${x + 9},${y + 5} ${x + 5},${y + 9} ${x + 1},${y + 5}" class="a"/>`,
  ][t];
  const valid = code => /^p[0-5][0-7]{16}$/.test(code);
  // the picture as SVG markup; an invalid code gives an empty board, never anything else
  function svg(code) {
    const [bg, main, accent] = PALETTES[valid(code) ? Number(code[1]) : 0], tiles = valid(code) ? code.slice(2) : '0'.repeat(16);
    let body = '';
    for (let i = 0; i < tiles.length; i++) body += tile(Number(tiles[i]), (i % CELLS) * 10, Math.floor(i / CELLS) * 10);
    return `<svg viewBox="0 0 40 40" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false"><rect width="40" height="40" fill="${bg}"/><g fill="${main}">${body.replace(/ class="a"/g, ` fill="${accent}"`).replace(/ class="m"/g, '')}</g></svg>`;
  }
  return { PALETTES, svg, valid };
})();
