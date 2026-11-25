#!/usr/bin/env node
// Looking at the sides and neck: each ear as its two cells (row 1, row 2) beside the cheek edge cells that carry its attachment, over a
// shoulder wedge in row 3, for a few cheek widths; and the four shoulder wedges alone.  usage: node tools/portrait/sides-sheet.mjs  (writes portrait/sides-sheet.png)
import fs from 'node:fs';
import path from 'node:path';
import { buildGlyphSet } from '../lib/glyphset.mjs';
import { CW, CH } from './fit.mjs';
import { pngRGB } from '../lib/png.mjs';
import { ROOT } from '../lib/pixels.mjs';
const { glyphs, aliases } = buildGlyphSet(); const byName = new Map([...glyphs.filter(g => g.name), ...aliases].map(g => [g.name, g])); const part = n => { const g = byName.get(n); if (!g) throw new Error('no part ' + n); return g; };
const SKIN = [232, 188, 150], BACK = [60, 70, 95], CLOTH = [120, 140, 190];
function blit(img, W, g, x, y, s, ink, paper) { for (let r = 0; r < CH; r++) for (let c = 0; c < CW; c++) { const col = g && (g.rows[r] >> (7 - c)) & 1 ? ink : paper; for (let dy = 0; dy < s; dy++) for (let dx = 0; dx < s; dx++) { const o = ((y + r * s + dy) * W + x + c * s + dx) * 3; img[o] = col[0]; img[o + 1] = col[1]; img[o + 2] = col[2]; } } }
const cols = [['simple', 'w3'], ['simple', 'w4'], ['small', 'w4'], ['small', 'w5'], ['big', 'w4'], ['big', 'w5'], ['pointed', 'w2'], ['pointed', 't2_4'], [null, 'w4']];
const s = 3, pad = 8, cw = CW * s * 4 + pad, ch = CH * s * 2 + pad, W = cols.length * cw + pad, H = ch + pad, img = new Uint8Array(W * H * 3).fill(60);
cols.forEach(([ear, cheek], i) => { const x = pad + i * cw, y = pad, cell = (c, r) => [x + c * CW * s, y + r * CH * s];
  for (const [side, order] of [['L', [0, 1, 2, 3]], ['R', [3, 2, 1, 0]]]) {
    const base = side === 'L' ? 0 : 2; // the left half uses cells 0-1, the right half cells 2-3 (a mirrored pair around the middle)
    const outer = side === 'L' ? 0 : 3, edge = side === 'L' ? 1 : 2;
    blit(img, W, ear ? part(`portrait.side.${ear}_a.${side}`) : null, ...cell(outer, 0), s, SKIN, BACK); blit(img, W, part(`portrait.cheek.${ear ? cheek + '_eu' : cheek}_a.${side}`), ...cell(edge, 0), s, SKIN, BACK);
    blit(img, W, ear ? part(`portrait.side.${ear}_b.${side}`) : null, ...cell(outer, 1), s, SKIN, BACK); blit(img, W, part(`portrait.cheek.${ear ? cheek + '_el' : cheek}_a.${side}`), ...cell(edge, 1), s, SKIN, BACK);
    void base; void order; } });
fs.writeFileSync(path.join(ROOT, 'portrait', 'sides-sheet.png'), pngRGB(W, H, img)); console.log('wrote portrait/sides-sheet.png');
