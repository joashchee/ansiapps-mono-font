#!/usr/bin/env node
// Preview PNG of code points or text: node tools/preview.mjs out.png scale "text" | node tools/preview.mjs out.png scale --range 0x20 0x7e [cols]
import fs from 'node:fs';
import { buildGlyphSet } from './lib/glyphset.mjs';
import { pngGray } from './lib/png.mjs';
const [out, sc, ...rest] = process.argv.slice(2); const S = +sc || 3;
const { glyphs } = buildGlyphSet(); const by = new Map(glyphs.map(g => [g.cp, g]));
let cps; let cols = 32;
if (rest[0] === '--range') { const a = parseInt(rest[1]), b = parseInt(rest[2]); cols = +(rest[3] || 32); cps = []; for (let c = a; c <= b; c++) cps.push(c); }
else { cps = [...rest.join(' ')].map(c => c.codePointAt(0)); cols = 80; }
const rows = Math.ceil(cps.length / cols), cw = 8 * S, ch = 16 * S;
const W = cols * cw, H = rows * ch, img = new Uint8Array(W * H).fill(255);
cps.forEach((cp, i) => { const g = by.get(cp) || by.get(-1); const x0 = (i % cols) * cw, y0 = Math.floor(i / cols) * ch;
  for (let r = 0; r < 16; r++) for (let c = 0; c < 8; c++) if ((g.rows[r] >> (7 - c)) & 1) for (let dy = 0; dy < S; dy++) for (let dx = 0; dx < S; dx++) img[(y0 + r * S + dy) * W + x0 + c * S + dx] = 0; });
fs.writeFileSync(out, pngGray(W, H, img)); console.log(W + 'x' + H);
