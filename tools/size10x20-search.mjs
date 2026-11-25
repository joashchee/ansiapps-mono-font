#!/usr/bin/env node
// Search the TEXT map of the 10 x 20 size: which source rows and columns to repeat.
// Reads only this font's own glyphs. node tools/size10x20-search.mjs
import { buildGlyphSet } from './lib/glyphset.mjs';
import { px } from './lib/pixels.mjs';

const { glyphs } = buildGlyphSet();
const text = glyphs.filter(g => (g.cp >= 0x21 && g.cp <= 0x7E) || (g.cp >= 0xA1 && g.cp <= 0x24F) || (g.cp >= 0x370 && g.cp <= 0x4FF));
const cell = (g, r, c) => (r < 0 || r > 15 || c < 0 || c > 7) ? 0 : px(g, r, c);

// penalty of repeating row r (axis 'r') or column c (axis 'c') once: thickened 1 pixel strokes, plus diagonal steps
function cost(axis, i) {
  let p = 0;
  for (const g of text) {
    const n = axis === 'r' ? 8 : 16;               // length along the line
    const at = (k, d) => axis === 'r' ? cell(g, i + d, k) : cell(g, k, i + d);
    let run = 0;
    for (let k = 0; k <= n; k++) {
      const stroke = k < n && at(k, 0) && !at(k, -1) && !at(k, 1);
      if (stroke) run++; else { if (run >= 2) p += 1; run = 0; }
    }
    for (let k = 0; k < n; k++) { if (at(k, 0) !== at(k, 1)) p += 0.05; if (at(k, 0) !== at(k, -1)) p += 0.05; }
  }
  return p;
}
const R = Array.from({ length: 16 }, (_, i) => cost('r', i));
const C = Array.from({ length: 8 }, (_, i) => cost('c', i));
console.log('row cost  ', R.map((v, i) => i + ':' + v.toFixed(0)).join(' '));
console.log('col cost  ', C.map((v, i) => i + ':' + v.toFixed(0)).join(' '));
// a row repeated twice (3 copies) costs about 3x; two separate repeats cost the sum
const rowPairs = []; for (let a = 3; a <= 12; a++) for (let b = a; b <= 12; b++) rowPairs.push([R[a] * (a === b ? 3 : 1) + (a === b ? 0 : R[b]), a, b]);
const descPairs = []; for (let a = 13; a <= 15; a++) for (let b = a; b <= 15; b++) descPairs.push([R[a] * (a === b ? 3 : 1) + (a === b ? 0 : R[b]), a, b]);
const colPairs = []; for (let a = 1; a <= 6; a++) for (let b = a; b <= 6; b++) colPairs.push([C[a] * (a === b ? 3 : 1) + (a === b ? 0 : C[b]), a, b]);
for (const [name, l] of [['caps and x-height rows', rowPairs], ['descender rows', descPairs], ['columns', colPairs]])
  console.log(name, l.sort((x, y) => x[0] - y[0]).slice(0, 6).map(([c, a, b]) => `${a},${b}=${c.toFixed(0)}`).join('  '));
