#!/usr/bin/env node
// Looking at the chin family: (1) all 28 products on skin; (2) hand-drawn portraits with a nose-and-mouth part in row 2 and a chin part in
// row 3 (columns 3 and 4); the portrait's own jaw and neck cells at the sides stay as they were drawn.
// usage: node tools/portrait/chin-sheet.mjs   writes portrait/chin-sheet.png and portrait/chin-in-context.png
import fs from 'node:fs';
import path from 'node:path';
import { buildGlyphSet } from '../lib/glyphset.mjs';
import { loadHand } from './hand.mjs';
import { cellsOf, CW, CH, COLS } from './fit.mjs';
import { SIZE } from './corpus.mjs';
import { pngRGB } from '../lib/png.mjs';
import { ROOT } from '../lib/pixels.mjs';
const { glyphs } = buildGlyphSet(); const part = n => glyphs.find(g => g.name === n);
const chins = ['round', 'square', 'pointed', 'cleft', 'double', 'soft', 'jagged'], CHIN_INK = 0.72;   // the chin's ink is a soft skin shade; the eyes and mouth use the dark line colour (0.5)
const SKIN = [232, 188, 150], shade = (c, k) => c.map(v => Math.round(v * k));
const mode = c => { const m = new Map(); for (let k = 0; k < CW * CH; k++) { const key = [c.px[k * 3], c.px[k * 3 + 1], c.px[k * 3 + 2]].join(','); m.set(key, (m.get(key) || 0) + 1); } return [...m.entries()].sort((a, b) => b[1] - a[1])[0][0].split(',').map(Number); };
function blit(img, W, g, x, y, s, ink, paper) { for (let r = 0; r < CH; r++) for (let c = 0; c < CW; c++) { const col = g && (g.rows[r] >> (7 - c)) & 1 ? ink : paper; for (let dy = 0; dy < s; dy++) for (let dx = 0; dx < s; dx++) { const o = ((y + r * s + dy) * W + x + c * s + dx) * 3; img[o] = col[0]; img[o + 1] = col[1]; img[o + 2] = col[2]; } } }
{ const s = 3, pad = 6, cw = CW * s * 2 + pad, ch = CH * s + pad, W = chins.length * cw + pad, H = 2 * ch + pad, img = new Uint8Array(W * H * 3).fill(60);
  chins.forEach((c, j) => { for (const [q, side] of ['L', 'R'].entries()) { blit(img, W, part(`portrait.chin.${c}.${side}`), pad + j * cw + q * CW * s, pad, s, shade(SKIN, CHIN_INK), SKIN); blit(img, W, part(`portrait.chin.${c}.${side}`), pad + j * cw + q * CW * s, pad + ch, s, shade(SKIN, 0.5), SKIN); } });
  fs.writeFileSync(path.join(ROOT, 'portrait', 'chin-sheet.png'), pngRGB(W, H, img)); }
{ const hand = loadHand(), pick = ['ines', 'omar', 'kai', 'yuki', 'sol', 'rex', 'pip', 'ada'], portraits = pick.map(n => hand.find(h => h.name.startsWith(n))).filter(Boolean);
  const combos = [['small_smile', 'round'], ['wide_grin', 'square'], ['pointed_frown', 'pointed'], ['upturned_open', 'cleft'], ['small_smirk', 'double'], ['wide_tusks', 'jagged']];
  const s = 2, gap = 4, P = SIZE * s, W = (combos.length + 1) * (P + gap) + gap, H = portraits.length * (P + gap) + gap, img = new Uint8Array(W * H * 3).fill(60);
  const put = (px, ox, oy) => { for (let y = 0; y < P; y++) for (let x = 0; x < P; x++) for (let c = 0; c < 3; c++) img[((oy + y) * W + ox + x) * 3 + c] = px[(((y / s) | 0) * SIZE + ((x / s) | 0)) * 3 + c]; };
  const fill = (px, col, row, g, paper, k = 0.5) => { const ink = shade(paper, k); for (let r = 0; r < CH; r++) for (let q = 0; q < CW; q++) { const o = ((row * CH + r) * SIZE + col * CW + q) * 3, c2 = g && (g.rows[r] >> (7 - q)) & 1 ? ink : paper; px[o] = c2[0]; px[o + 1] = c2[1]; px[o + 2] = c2[2]; } };
  portraits.forEach((p, i) => { const oy = gap + i * (P + gap); put(p.px, gap, oy); const cells = cellsOf(p.px);
    combos.forEach(([nm, ch], j) => { const px = Uint8Array.from(p.px);
      for (const [col, side] of [[3, 'L'], [4, 'R']]) { const paper = mode(cells[2 * COLS + col]); fill(px, col, 2, part(`portrait.nosemouth.${nm}.${side}`), paper); fill(px, col, 3, part(`portrait.chin.${ch}.${side}`), paper, CHIN_INK); }
      put(px, gap + (j + 1) * (P + gap), oy); }); });
  fs.writeFileSync(path.join(ROOT, 'portrait', 'chin-in-context.png'), pngRGB(W, H, img)); }
console.log('wrote portrait/chin-sheet.png and portrait/chin-in-context.png');
