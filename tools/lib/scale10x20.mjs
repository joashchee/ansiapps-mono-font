// The 10 x 20 size: every 8 x 16 glyph carried to the 10 x 20 cell by a per-axis map
// (each source column and row becomes one or two output columns or rows), so the result
// is made of this font's own pixels only, nothing from any other font. docs/SIZE-10X20.md.
//
// TEXT   letters, digits, punctuation, symbols. Baseline on row 15 (the r3i6nos theme's),
//        capitals rows 3-14 (12 tall), x-height 10 tall, descenders 4. A new line is INSERTED
//        after source columns 4 and 7 and after source rows 8, 10, 13 and 14 (chosen by
//        tools/size10x20-search.mjs: the places that swell the fewest 2 pixel runs). An inserted
//        line is ink only where both its neighbours are, plus one pixel where two pixels touch
//        at a corner (so a diagonal stays joined). So a 1 pixel stem or bar stays 1 pixel, only
//        long runs grow, and the extra width lands in the right bearing (letters 6 wide become
//        7, the gap between letters 2 becomes 3).
// GRID   everything that has to meet its neighbour: box drawing, blocks, braille, sextants and
//        octants, powerline, geometric shapes, the UI, portrait and registry glyphs. Halves and
//        quarters stay exact (a half is 5 columns or 10 rows), a light box line stays 1 pixel
//        and half a pixel up and left of the centre as in the 8 x 16 source, heavy lines stay
//        centred, double lines symmetric, braille dots 2 x 2, sextant bands 7, 6 and 7 rows.
// A map acts on each axis alone, so the edges between cells line up exactly as they did.
export const W2 = 10, H2 = 20, BASE2 = 15;

export const TEXT = { insertAfterCols: [4, 7], insertAfterRows: [8, 10, 13, 14] };
export const GRID = { cols: [2, 1, 1, 1, 1, 1, 1, 2], rows: [2, 1, 1, 1, 2, 1, 1, 1, 1, 1, 1, 2, 1, 1, 1, 2] };

export function expand(copies) { const m = []; copies.forEach((n, i) => { for (let k = 0; k < n; k++) m.push(i); }); return m; }

/** Glyphs that must meet their neighbour cell (use GRID); all the rest use TEXT. */
export function isGridCp(cp) {
  return (cp >= 0x2300 && cp <= 0x23FF) || (cp >= 0x2500 && cp <= 0x25FF) || (cp >= 0x2800 && cp <= 0x28FF)
    || (cp >= 0xE0A0 && cp <= 0xE0D7) || (cp >= 0x1CC00 && cp <= 0x1CEBF) || (cp >= 0x1FB00 && cp <= 0x1FBFF) || (cp >= 0xF0B0 && cp <= 0xF0DF) || cp >= 0xF0000;
}

/** Insert a line after each listed line of a boolean grid g[y][x] (axis 'x': a column; 'y': a row). */
function insertLines(g, axis, after) {
  const h = g.length, w = g[0].length, n = axis === 'x' ? w : h, len = axis === 'x' ? h : w;
  const get = (a, p) => p < 0 || p >= len || a < 0 || a >= n ? 0 : axis === 'x' ? g[p][a] : g[a][p];
  const lines = [];
  for (let a = 0; a < n; a++) {
    lines.push(Array.from({ length: len }, (_, p) => get(a, p)));
    if (after.includes(a)) lines.push(Array.from({ length: len }, (_, p) => {
      const A = q => get(a, q), B = q => get(a + 1, q);
      return (A(p) && B(p)) || (A(p) && B(p + 1) && !B(p) && !A(p + 1)) || (B(p) && A(p + 1) && !A(p) && !B(p + 1)) ? 1 : 0; }));
  }
  return axis === 'x' ? Array.from({ length: len }, (_, p) => lines.map(l => l[p])) : lines;
}

/** Scale 16 source rows (bit 7 = column 0) to 20 rows of 10 bits (bit 9 = column 0). */
export function scaleRows(rows, map) {
  if (map.insertAfterCols) {
    let g = Array.from({ length: 16 }, (_, y) => Array.from({ length: 8 }, (_, x) => (rows[y] >> (7 - x)) & 1));
    g = insertLines(insertLines(g, 'x', map.insertAfterCols), 'y', map.insertAfterRows);
    if (g.length !== H2 || g[0].length !== W2) throw new Error('insertions do not add up to 10 x 20');
    return g.map(r => r.reduce((v, b) => (v << 1) | b, 0));
  }
  const cm = expand(map.cols), rm = expand(map.rows);
  if (cm.length !== W2 || rm.length !== H2) throw new Error('map does not add up to 10 x 20');
  return rm.map(sr => { let v = 0; cm.forEach((sc, oc) => { if ((rows[sr] >> (7 - sc)) & 1) v |= 1 << (W2 - 1 - oc); }); return v; });
}

/** The 10 x 20 glyph list for a built 8 x 16 glyph list: { cp, name, rows: number[20], source, grid }. */
export function scaleGlyphs(glyphs) {
  return glyphs.map(g => { const grid = g.cp >= 0 && isGridCp(g.cp);
    return { cp: g.cp, name: g.name, rows: scaleRows(g.rows, grid ? GRID : TEXT), source: g.source, grid }; });
}
