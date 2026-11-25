#!/usr/bin/env node
// Looking at the Eyes and brows parts: (1) every product on skin, 8 eyes x 5 brows; (2) hand-drawn portraits with their two eye
// cells replaced by the parts (ink = the dark of the portrait's lid colour, paper = the cell's commonest colour), beside the original.
// usage: node tools/portrait/eyes-sheet.mjs   writes portrait/eyes-sheet.png and portrait/eyes-in-context.png
import fs from 'node:fs';
import path from 'node:path';
import { buildGlyphSet } from '../lib/glyphset.mjs';
import { loadHand } from './hand.mjs';
import { cellsOf, CW, CH, COLS } from './fit.mjs';
import { SIZE } from './corpus.mjs';
import { pngRGB } from '../lib/png.mjs';
import { ROOT } from '../lib/pixels.mjs';

const { glyphs, aliases } = buildGlyphSet(); const part = n => [...glyphs, ...aliases].find(g => g.name === n);
const eyes = ['round', 'almond', 'narrow', 'big', 'sleepy', 'closed', 'flick', 'lashed', 'doe', 'doelash', 'cat', 'sparkle', 'lashlong', 'lashbottom', 'flutter', 'dolly'], brows = ['thin', 'thick', 'arched', 'flat', 'angled', 'soft', 'bushy', 'sad', 'short', 'none'];
const INK = [28, 22, 30], SKIN = [232, 188, 150];
function blit(img, W, g, x, y, s, ink, paper) { for (let r = 0; r < CH; r++) for (let c = 0; c < CW; c++) { const col = (g.rows[r] >> (7 - c)) & 1 ? ink : paper; for (let dy = 0; dy < s; dy++) for (let dx = 0; dx < s; dx++) { const o = ((y + r * s + dy) * W + x + c * s + dx) * 3; img[o] = col[0]; img[o + 1] = col[1]; img[o + 2] = col[2]; } } }
// sheet 1
{ const s = 4, pad = 6, cw = CW * s + pad, ch = CH * s + pad, W = brows.length * cw * 2 + pad, H = eyes.length * ch + pad, img = new Uint8Array(W * H * 3).fill(60);
  eyes.forEach((e, i) => brows.forEach((b, j) => { for (const [k, side] of ['L', 'R'].entries()) blit(img, W, part(`portrait.eye.${e}_${b}.${side}`), pad + (j * 2 + k) * cw, pad + i * ch, s, INK, SKIN); }));
  fs.writeFileSync(path.join(ROOT, 'portrait', 'eyes-sheet.png'), pngRGB(W, H, img)); }
// sheet 2
{ const hand = loadHand(), pick = ['01-ines', '02-omar', '04-kai', '06-yuki', '08-sol', '19-bibi'], combos = ['round_thin', 'almond_arched', 'big_thick', 'sleepy_flat', 'flick_angled'];
  const portraits = pick.map(n => hand.find(h => h.name.startsWith(n.slice(3)))).filter(Boolean); const s = 2, gap = 4, P = SIZE * s, W = (combos.length + 1) * (P + gap) + gap, H = portraits.length * (P + gap) + gap, img = new Uint8Array(W * H * 3).fill(60);
  const put = (px, ox, oy) => { for (let y = 0; y < SIZE * s; y++) for (let x = 0; x < SIZE * s; x++) for (let c = 0; c < 3; c++) img[((oy + y) * W + ox + x) * 3 + c] = px[(((y / s) | 0) * SIZE + ((x / s) | 0)) * 3 + c]; };
  portraits.forEach((p, i) => { const oy = gap + i * (P + gap); put(p.px, gap, oy);
    combos.forEach((cb, j) => { const px = Uint8Array.from(p.px); const cells = cellsOf(p.px);
      for (const [col, side] of [[2, 'L'], [5, 'R']]) { const c = cells[1 * COLS + col], count = new Map(); for (let k = 0; k < CW * CH; k++) { const key = [c.px[k * 3], c.px[k * 3 + 1], c.px[k * 3 + 2]].join(','); count.set(key, (count.get(key) || 0) + 1); }
        const paper = [...count.entries()].sort((a, b) => b[1] - a[1])[0][0].split(',').map(Number), g = part(`portrait.eye.${cb}.${side}`);
        for (let r = 0; r < CH; r++) for (let q = 0; q < CW; q++) { const o = ((CH + r) * SIZE + col * CW + q) * 3, col2 = (g.rows[r] >> (7 - q)) & 1 ? INK : paper; px[o] = col2[0]; px[o + 1] = col2[1]; px[o + 2] = col2[2]; } }
      put(px, gap + (j + 1) * (P + gap), oy); }); });
  fs.writeFileSync(path.join(ROOT, 'portrait', 'eyes-in-context.png'), pngRGB(W, H, img)); }
// sheet 3: the lower placement (docs/PORTRAIT-PARTS.md, "A lower row of eyes"): the eye parts in row 2 instead of row 1, the portrait's own eyes
// cleared from whichever of the two rows holds them, so there is one pair of eyes. Row 0 and 1 are then free for hair and headgear.
{ const hand = loadHand(), pick = ['ines', 'omar', 'kai', 'bibi', 'sol', 'sir'], combos = ['round_thin', 'big_thick', 'sleepy_arched'];
  const portraits = pick.map(n => hand.find(h => h.name.startsWith(n))).filter(Boolean); const s = 2, gap = 4, P = SIZE * s, W = (combos.length + 1) * (P + gap) + gap, H = portraits.length * (P + gap) + gap, img = new Uint8Array(W * H * 3).fill(60);
  const put = (px, ox, oy) => { for (let y = 0; y < SIZE * s; y++) for (let x = 0; x < SIZE * s; x++) for (let c = 0; c < 3; c++) img[((oy + y) * W + ox + x) * 3 + c] = px[(((y / s) | 0) * SIZE + ((x / s) | 0)) * 3 + c]; };
  const mode = c => { const count = new Map(); for (let k = 0; k < CW * CH; k++) { const key = [c.px[k * 3], c.px[k * 3 + 1], c.px[k * 3 + 2]].join(','); count.set(key, (count.get(key) || 0) + 1); } return [...count.entries()].sort((a, b) => b[1] - a[1])[0][0].split(',').map(Number); };
  const fill = (px, col, row, g, paper) => { for (let r = 0; r < CH; r++) for (let q = 0; q < CW; q++) { const o = ((row * CH + r) * SIZE + col * CW + q) * 3, c2 = g && (g.rows[r] >> (7 - q)) & 1 ? INK : paper; px[o] = c2[0]; px[o + 1] = c2[1]; px[o + 2] = c2[2]; } };
  portraits.forEach((p, i) => { const oy = gap + i * (P + gap); put(p.px, gap, oy);
    combos.forEach((cb, j) => { const px = Uint8Array.from(p.px), cells = cellsOf(p.px);
      for (const [col, side] of [[2, 'L'], [5, 'R']]) { const papers = [1, 2].map(r => mode(cells[r * COLS + col])); fill(px, col, 1, null, papers[0]); fill(px, col, 2, part(`portrait.eye.${cb}.${side}`), papers[1]); }
      put(px, gap + (j + 1) * (P + gap), oy); }); });
  fs.writeFileSync(path.join(ROOT, 'portrait', 'eyes-low-context.png'), pngRGB(W, H, img)); }
console.log('wrote portrait/eyes-sheet.png, eyes-in-context.png and eyes-low-context.png');
