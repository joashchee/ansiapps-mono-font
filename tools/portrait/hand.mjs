// The hand-drawn corpus: portraits drawn pixel by pixel as text, in portrait/hand/*.txt (docs/PORTRAIT-GAP-ANALYSIS.md).
// A file has colour lines, then 64 rows. A row is the LEFT half, four groups of 8 letters (one group a cell column),
// optionally ` | ` and the four groups of the RIGHT half. With no right half the left is mirrored and shaded one step darker
// (light from the left). `~N` repeats the previous row N more times. Lines starting with # are comments.
//   skin RRGGBB   hair RRGGBB   cloth RRGGBB   bg RRGGBB   lip RRGGBB      colours (each makes its ramp)
// Letters: . , background (base, alt)   a b c d skin light to deep   h i j k hair light to deep   u v w cloth
//          p q lip, lip deep   x ink (lid, pupil, glasses)   z white   e gold   l scar
import fs from 'node:fs';
import path from 'node:path';
import { SIZE } from './corpus.mjs';
import { ROOT } from '../lib/pixels.mjs';

const clamp = v => Math.max(0, Math.min(255, Math.round(v)));
const hex = h => [(parseInt(h, 16) >> 16) & 255, (parseInt(h, 16) >> 8) & 255, parseInt(h, 16) & 255];
const ramp = c => [[1.14, 1.12, 1.08], [1, 1, 1], [0.8, 0.77, 0.84], [0.6, 0.55, 0.68]].map(m => c.map((v, i) => clamp(v * m[i])));
const SHADE = { a: 'b', b: 'c', c: 'd', h: 'i', i: 'j', j: 'k', u: 'v', v: 'w', p: 'q' };

export function parseHand(text, file = '?') {
  const col = { skin: 'F6D2B0', hair: '1E1A1A', cloth: '3B6E9E', bg: '2B3A55', lip: 'C46262' }; const rows = []; let name = path.basename(file, '.txt');
  for (const raw of text.split('\n')) {
    const l = raw.replace(/#.*$/, '').trim(); if (!l) continue;
    let m;
    if ((m = /^name\s+(.+)$/.exec(l))) { name = m[1]; continue; }
    if ((m = /^(skin|hair|cloth|bg|lip)\s+([0-9A-Fa-f]{6})$/.exec(l))) { col[m[1]] = m[2]; continue; }
    if ((m = /^~(\d+)$/.exec(l))) { for (let k = 0; k < +m[1]; k++) rows.push(rows[rows.length - 1]); continue; }
    const [L, R] = l.split('|').map(s => s.replace(/\s+/g, ''));
    if (L.length !== 32 || (R !== undefined && R.length !== 32)) throw new Error(`${file}: row ${rows.length} (after the colour lines) has ${L.length}${R !== undefined ? ' | ' + R.length : ''} letters, not 32`);
    rows.push(L + (R !== undefined ? R : [...L].reverse().map(c => SHADE[c] || c).join('')));
  }
  if (rows.length !== SIZE) throw new Error(`${file}: ${rows.length} rows, not ${SIZE}`);
  const skin = ramp(hex(col.skin)), hair = ramp(hex(col.hair)), cloth = ramp(hex(col.cloth)), bg = ramp(hex(col.bg)), lip = ramp(hex(col.lip));
  const P = { '.': bg[1], ',': bg[2], a: skin[0], b: skin[1], c: skin[2], d: skin[3], h: hair[0], i: hair[1], j: hair[2], k: hair[3], u: cloth[1], v: cloth[2], w: cloth[3], p: lip[1], q: lip[3], x: [28, 22, 30], z: [244, 240, 236], e: [240, 200, 60], l: skin[0] };
  const px = new Uint8Array(SIZE * SIZE * 3);
  rows.forEach((r, y) => { if (r.length !== SIZE) throw new Error(`${file}: row ${y} is ${r.length} wide`); for (let x = 0; x < SIZE; x++) { const c = P[r[x]]; if (!c) throw new Error(`${file}: unknown letter "${r[x]}" at row ${y} column ${x}`); px.set(c, (y * SIZE + x) * 3); } });
  return { px, name, rows };
}
export function loadHand() {
  const dir = path.join(ROOT, 'portrait', 'hand');
  return fs.readdirSync(dir).filter(f => f.endsWith('.txt')).sort().map(f => parseHand(fs.readFileSync(path.join(dir, f), 'utf8'), f));
}
