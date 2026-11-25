#!/usr/bin/env node
// Preview PNG of the 10 x 20 size: node tools/preview20.mjs out.png scale "text" | out.png scale --range 0x2500 0x257f [cols]
import fs from 'node:fs';
import { buildAll20 } from './build10x20.mjs';
import { pngGray } from './lib/png.mjs';
const [out, sc, ...rest] = process.argv.slice(2); const S = +sc || 2;
const { glyphs } = buildAll20(); const by = new Map(glyphs.map(g => [g.cp, g]));
let cps, cols = 40, lines = null;
if (rest[0] === '--range') { const a = parseInt(rest[1]), b = parseInt(rest[2]); cols = +(rest[3] || 32); cps = []; for (let c = a; c <= b; c++) cps.push(c); }
else { lines = rest.join(' ').split('\\n').map(l => [...l].map(c => c.codePointAt(0))); cols = Math.max(...lines.map(l => l.length)); cps = lines.flat(); }
const grid = lines ? lines.map(l => l.concat(Array(cols - l.length).fill(0x20))) : Array.from({ length: Math.ceil(cps.length / cols) }, (_, r) => cps.slice(r * cols, (r + 1) * cols));
const cw = 10 * S, ch = 20 * S, W = cols * cw, H = grid.length * ch, img = new Uint8Array(W * H).fill(255);
grid.forEach((row, ry) => row.forEach((cp, cx) => { const g = by.get(cp) || by.get(-1); const x0 = cx * cw, y0 = ry * ch;
  for (let r = 0; r < 20; r++) for (let c = 0; c < 10; c++) if ((g.rows[r] >> (9 - c)) & 1) for (let dy = 0; dy < S; dy++) for (let dx = 0; dx < S; dx++) img[(y0 + r * S + dy) * W + x0 + c * S + dx] = 0; }));
fs.writeFileSync(out, pngGray(W, H, img)); console.log(W + 'x' + H);
