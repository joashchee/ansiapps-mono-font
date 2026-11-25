#!/usr/bin/env node
// Looking at the jaw contours: (1) each of the 12 forms as the lower outline of a face (outer and inner halves, a plain chin tile, then
// the mirror); (2) hand-drawn portraits with their row 3 replaced: jaw parts in columns 1, 2, 5, 6 (skin on the backdrop colour), a
// nose-and-mouth part in row 2 and a chin part in row 3 between them; the portrait's own neck cells (columns 0 and 7) and everything
// above row 2 stay as drawn.
// usage: node tools/portrait/jaw-sheet.mjs   writes portrait/jaw-sheet.png and portrait/jaw-in-context.png
import fs from 'node:fs';
import path from 'node:path';
import { buildGlyphSet } from '../lib/glyphset.mjs';
import { loadHand } from './hand.mjs';
import { cellsOf, CW, CH, COLS } from './fit.mjs';
import { SIZE } from './corpus.mjs';
import { pngRGB } from '../lib/png.mjs';
import { ROOT } from '../lib/pixels.mjs';
const { glyphs } = buildGlyphSet(); const part = n => glyphs.find(g => g.name === n);
const forms = ['round', 'oval', 'square', 'narrow', 'heart', 'long', 'wide', 'double', 'jowls', 'bearded', 'orc', 'elf'];
const SKIN = [232, 188, 150], BACK = [60, 70, 95], shade = (c, k) => c.map(v => Math.round(v * k));
const mode = c => { const m = new Map(); for (let k = 0; k < CW * CH; k++) { const key = [c.px[k * 3], c.px[k * 3 + 1], c.px[k * 3 + 2]].join(','); m.set(key, (m.get(key) || 0) + 1); } return [...m.entries()].sort((a, b) => b[1] - a[1])[0][0].split(',').map(Number); };
function blit(img, W, g, x, y, s, ink, paper) { for (let r = 0; r < CH; r++) for (let c = 0; c < CW; c++) { const col = g && (g.rows[r] >> (7 - c)) & 1 ? ink : paper; for (let dy = 0; dy < s; dy++) for (let dx = 0; dx < s; dx++) { const o = ((y + r * s + dy) * W + x + c * s + dx) * 3; img[o] = col[0]; img[o + 1] = col[1]; img[o + 2] = col[2]; } } }
{ const s = 3, pad = 6, per = 4, cw = CW * s * 6 + pad, ch = CH * s + pad, W = per * cw + pad, H = Math.ceil(forms.length / per) * ch + pad, img = new Uint8Array(W * H * 3).fill(60);
  forms.forEach((f, i) => { const x = pad + (i % per) * cw, y = pad + Math.floor(i / per) * ch, cell = n => x + n * CW * s;
    blit(img, W, part(`portrait.jaw.${f}_a.L`), cell(0), y, s, SKIN, BACK); blit(img, W, part(`portrait.jaw.${f}_b.L`), cell(1), y, s, SKIN, BACK);
    blit(img, W, null, cell(2), y, s, SKIN, SKIN); blit(img, W, null, cell(3), y, s, SKIN, SKIN);
    blit(img, W, part(`portrait.jaw.${f}_b.R`), cell(4), y, s, SKIN, BACK); blit(img, W, part(`portrait.jaw.${f}_a.R`), cell(5), y, s, SKIN, BACK); });
  fs.writeFileSync(path.join(ROOT, 'portrait', 'jaw-sheet.png'), pngRGB(W, H, img)); }
{ const hand = loadHand(), pick = ['ines', 'omar', 'kai', 'yuki', 'sol', 'rex', 'pip', 'ada'], portraits = pick.map(n => hand.find(h => h.name.startsWith(n))).filter(Boolean);
  const combos = [['round', 'small_smile', 'round'], ['square', 'wide_grin', 'square'], ['narrow', 'pointed_frown', 'pointed'], ['heart', 'upturned_open', 'cleft'], ['wide', 'small_smirk', 'double'], ['orc', 'wide_tusks', 'jagged']];
  const s = 2, gap = 4, P = SIZE * s, W = (combos.length + 1) * (P + gap) + gap, H = portraits.length * (P + gap) + gap, img = new Uint8Array(W * H * 3).fill(60);
  const put = (px, ox, oy) => { for (let y = 0; y < P; y++) for (let x = 0; x < P; x++) for (let c = 0; c < 3; c++) img[((oy + y) * W + ox + x) * 3 + c] = px[(((y / s) | 0) * SIZE + ((x / s) | 0)) * 3 + c]; };
  const fill = (px, col, row, g, ink, paper) => { for (let r = 0; r < CH; r++) for (let q = 0; q < CW; q++) { const o = ((row * CH + r) * SIZE + col * CW + q) * 3, c2 = g && (g.rows[r] >> (7 - q)) & 1 ? ink : paper; px[o] = c2[0]; px[o + 1] = c2[1]; px[o + 2] = c2[2]; } };
  portraits.forEach((p, i) => { const oy = gap + i * (P + gap); put(p.px, gap, oy); const cells = cellsOf(p.px), back = [p.px[0], p.px[1], p.px[2]];
    combos.forEach(([jf, nm, ch], j) => { const px = Uint8Array.from(p.px), skinL = mode(cells[2 * COLS + 2]), skinR = mode(cells[2 * COLS + 5]);   // each side's own tone: the right half of a portrait is drawn one step darker
      for (const [col, name, skin] of [[1, `portrait.jaw.${jf}_a.L`, skinL], [2, `portrait.jaw.${jf}_b.L`, skinL], [5, `portrait.jaw.${jf}_b.R`, skinR], [6, `portrait.jaw.${jf}_a.R`, skinR]]) fill(px, col, 3, part(name), skin, back);
      for (const [col, side] of [[3, 'L'], [4, 'R']]) { const paper = mode(cells[2 * COLS + col]); fill(px, col, 2, part(`portrait.nosemouth.${nm}.${side}`), shade(paper, 0.5), paper); fill(px, col, 3, part(`portrait.chin.${ch}.${side}`), shade(paper, 0.72), paper); }
      put(px, gap + (j + 1) * (P + gap), oy); }); });
  fs.writeFileSync(path.join(ROOT, 'portrait', 'jaw-in-context.png'), pngRGB(W, H, img)); }
console.log('wrote portrait/jaw-sheet.png and portrait/jaw-in-context.png');
