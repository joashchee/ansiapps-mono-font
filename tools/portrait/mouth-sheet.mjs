#!/usr/bin/env node
// Looking at the mouth tiles: (1) all 14 on skin; (2) hand-drawn portraits with their mouth cells (row 3, columns 3 and 4) replaced
// by a mouth tile (ink is the lip colour, here a darker shade of the cell's commonest colour; the original chin is gone, the skin runs on).
// usage: node tools/portrait/mouth-sheet.mjs   writes portrait/mouth-sheet.png and portrait/mouth-in-context.png
import fs from 'node:fs';
import path from 'node:path';
import { buildGlyphSet } from '../lib/glyphset.mjs';
import { loadHand } from './hand.mjs';
import { cellsOf, CW, CH, COLS } from './fit.mjs';
import { SIZE } from './corpus.mjs';
import { pngRGB } from '../lib/png.mjs';
import { ROOT } from '../lib/pixels.mjs';
const { glyphs } = buildGlyphSet(); const part = n => glyphs.find(g => g.name === n);
const SKIN = [232, 188, 150], LIP = [150, 60, 62];
const forms = ['neutral', 'smile', 'grin', 'frown', 'open', 'smirk', 'small', 'teeth', 'tongue', 'pout', 'bite', 'fangs', 'tusks', 'surprised'];
const mode = c => { const m = new Map(); for (let k = 0; k < CW * CH; k++) { const key = [c.px[k * 3], c.px[k * 3 + 1], c.px[k * 3 + 2]].join(','); m.set(key, (m.get(key) || 0) + 1); } return [...m.entries()].sort((a, b) => b[1] - a[1])[0][0].split(',').map(Number); };
function blit(img, W, g, x, y, s, ink, paper) { for (let r = 0; r < CH; r++) for (let c = 0; c < CW; c++) { const col = g && (g.rows[r] >> (7 - c)) & 1 ? ink : paper; for (let dy = 0; dy < s; dy++) for (let dx = 0; dx < s; dx++) { const o = ((y + r * s + dy) * W + x + c * s + dx) * 3; img[o] = col[0]; img[o + 1] = col[1]; img[o + 2] = col[2]; } } }
{ const s = 4, pad = 8, per = 7, cw = CW * s * 2 + pad, ch = CH * s + pad, W = per * cw + pad, H = Math.ceil(forms.length / per) * ch + pad, img = new Uint8Array(W * H * 3).fill(60);
  forms.forEach((f, i) => { const x = pad + (i % per) * cw, y = pad + Math.floor(i / per) * ch; for (const [k, side] of ['L', 'R'].entries()) blit(img, W, part(`portrait.mouth.${f}.${side}`), x + k * CW * s, y, s, LIP, SKIN); });
  fs.writeFileSync(path.join(ROOT, 'portrait', 'mouth-sheet.png'), pngRGB(W, H, img)); }
{ const hand = loadHand(), pick = ['ines', 'omar', 'kai', 'yuki', 'sol', 'rex', 'pip'], portraits = pick.map(n => hand.find(h => h.name.startsWith(n))).filter(Boolean), combos = ['smile', 'grin', 'frown', 'open', 'smirk', 'tusks'];
  const s = 2, gap = 4, P = SIZE * s, W = (combos.length + 1) * (P + gap) + gap, H = portraits.length * (P + gap) + gap, img = new Uint8Array(W * H * 3).fill(60);
  const put = (px, ox, oy) => { for (let y = 0; y < P; y++) for (let x = 0; x < P; x++) for (let c = 0; c < 3; c++) img[((oy + y) * W + ox + x) * 3 + c] = px[(((y / s) | 0) * SIZE + ((x / s) | 0)) * 3 + c]; };
  portraits.forEach((p, i) => { const oy = gap + i * (P + gap); put(p.px, gap, oy); const cells = cellsOf(p.px);
    combos.forEach((cb, j) => { const px = Uint8Array.from(p.px);
      for (const [col, side] of [[3, 'L'], [4, 'R']]) { const paper = mode(cells[1 * COLS + col + 0 + 2 * COLS - 1 * COLS]), g = part(`portrait.mouth.${cb}.${side}`), ink = paper.map(v => Math.round(v * 0.5));
        for (let r = 0; r < CH; r++) for (let q = 0; q < CW; q++) { const o = ((3 * CH + r) * SIZE + col * CW + q) * 3, c2 = (g.rows[r] >> (7 - q)) & 1 ? ink : paper; px[o] = c2[0]; px[o + 1] = c2[1]; px[o + 2] = c2[2]; } }
      put(px, gap + (j + 1) * (P + gap), oy); }); });
  fs.writeFileSync(path.join(ROOT, 'portrait', 'mouth-in-context.png'), pngRGB(W, H, img)); }
console.log('wrote portrait/mouth-sheet.png and portrait/mouth-in-context.png');
