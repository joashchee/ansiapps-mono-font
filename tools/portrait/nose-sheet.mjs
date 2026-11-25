#!/usr/bin/env node
// Looking at the nose tiles and bridges: (1) each nose under a bridge that joins it, on skin; (2) hand-drawn portraits with their
// bridge and nose cells replaced (ink is a darker shade of the cell's commonest colour), beside the original.
// usage: node tools/portrait/nose-sheet.mjs   writes portrait/nose-sheet.png and portrait/nose-in-context.png
import fs from 'node:fs';
import path from 'node:path';
import { buildGlyphSet } from '../lib/glyphset.mjs';
import { loadHand } from './hand.mjs';
import { cellsOf, CW, CH, COLS } from './fit.mjs';
import { SIZE } from './corpus.mjs';
import { pngRGB } from '../lib/png.mjs';
import { ROOT } from '../lib/pixels.mjs';
const { glyphs } = buildGlyphSet(); const part = n => glyphs.find(g => g.name === n);
const SKIN = [232, 188, 150], shade = c => c.map(v => Math.round(v * 0.62));
const mode = c => { const m = new Map(); for (let k = 0; k < CW * CH; k++) { const key = [c.px[k * 3], c.px[k * 3 + 1], c.px[k * 3 + 2]].join(','); m.set(key, (m.get(key) || 0) + 1); } return [...m.entries()].sort((a, b) => b[1] - a[1])[0][0].split(',').map(Number); };
function blit(img, W, g, x, y, s, ink, paper) { for (let r = 0; r < CH; r++) for (let c = 0; c < CW; c++) { const col = g && (g.rows[r] >> (7 - c)) & 1 ? ink : paper; for (let dy = 0; dy < s; dy++) for (let dx = 0; dx < s; dx++) { const o = ((y + r * s + dy) * W + x + c * s + dx) * 3; img[o] = col[0]; img[o + 1] = col[1]; img[o + 2] = col[2]; } } }
const stacks = [['shade_long', 'small'], ['shade', 'long'], ['shade_short', 'pointed'], ['shade', 'broken'], ['wide', 'wide'], [null, 'button'], ['dot', 'upturned'], [null, 'flat']];
{ const s = 4, pad = 8, cw = CW * s * 2 + pad, ch = CH * s * 2 + pad, W = stacks.length * cw + pad, H = ch + pad, img = new Uint8Array(W * H * 3).fill(60);
  stacks.forEach(([b, n], i) => { const x = pad + i * cw, y = pad; for (const [k, side] of ['L', 'R'].entries()) { blit(img, W, b && part(`portrait.bridge.${b}.${side}`), x + k * CW * s, y, s, shade(SKIN), SKIN); blit(img, W, part(`portrait.nose.${n}.${side}`), x + k * CW * s, y + CH * s, s, shade(SKIN), SKIN); } });
  fs.writeFileSync(path.join(ROOT, 'portrait', 'nose-sheet.png'), pngRGB(W, H, img)); }
{ const hand = loadHand(), pick = ['ines', 'omar', 'kai', 'yuki', 'sol', 'rex', 'pip'], portraits = pick.map(n => hand.find(h => h.name.startsWith(n))).filter(Boolean);
  const s = 2, gap = 4, P = SIZE * s, cols = stacks.length + 1, W = cols * (P + gap) + gap, H = portraits.length * (P + gap) + gap, img = new Uint8Array(W * H * 3).fill(60);
  const put = (px, ox, oy) => { for (let y = 0; y < P; y++) for (let x = 0; x < P; x++) for (let c = 0; c < 3; c++) img[((oy + y) * W + ox + x) * 3 + c] = px[(((y / s) | 0) * SIZE + ((x / s) | 0)) * 3 + c]; };
  const fill = (px, col, row, g, paper) => { const ink = shade(paper); for (let r = 0; r < CH; r++) for (let q = 0; q < CW; q++) { const o = ((row * CH + r) * SIZE + col * CW + q) * 3, c2 = g && (g.rows[r] >> (7 - q)) & 1 ? ink : paper; px[o] = c2[0]; px[o + 1] = c2[1]; px[o + 2] = c2[2]; } };
  portraits.forEach((p, i) => { const oy = gap + i * (P + gap); put(p.px, gap, oy); const cells = cellsOf(p.px);
    stacks.forEach(([b, n], j) => { const px = Uint8Array.from(p.px);
      for (const [col, side] of [[3, 'L'], [4, 'R']]) { fill(px, col, 1, b && part(`portrait.bridge.${b}.${side}`), mode(cells[1 * COLS + col])); fill(px, col, 2, part(`portrait.nose.${n}.${side}`), mode(cells[2 * COLS + col])); }
      put(px, gap + (j + 1) * (P + gap), oy); }); });
  fs.writeFileSync(path.join(ROOT, 'portrait', 'nose-in-context.png'), pngRGB(W, H, img)); }
console.log('wrote portrait/nose-sheet.png and portrait/nose-in-context.png');
