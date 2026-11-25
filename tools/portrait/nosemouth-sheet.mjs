#!/usr/bin/env node
// Looking at the nose-and-mouth family (the real glyphs, not the mouth-up test composites): (1) all 28 products under a bridge that
// joins them, on skin; (2) hand-drawn portraits with the nose-and-mouth cells of row 2 replaced and row 3 left as the skin down to the
// portrait's own chin line, then its own chin, neck and collar (a real chin part will replace that).
// usage: node tools/portrait/nosemouth-sheet.mjs   writes portrait/nosemouth-all.png and portrait/nosemouth-in-context.png
import fs from 'node:fs';
import path from 'node:path';
import { buildGlyphSet } from '../lib/glyphset.mjs';
import { NOSEMOUTH } from '../lib/portraitparts.mjs';
import { loadHand } from './hand.mjs';
import { cellsOf, CW, CH, COLS } from './fit.mjs';
import { SIZE } from './corpus.mjs';
import { pngRGB } from '../lib/png.mjs';
import { ROOT } from '../lib/pixels.mjs';
const { glyphs } = buildGlyphSet(); const part = n => glyphs.find(g => g.name === n);
const SKIN = [232, 188, 150], shade = (c, k) => c.map(v => Math.round(v * k)), bridgeFor = { small: 'shade_long', wide: 'wide', pointed: 'shade', upturned: 'dot' };
const mode = c => { const m = new Map(); for (let k = 0; k < CW * CH; k++) { const key = [c.px[k * 3], c.px[k * 3 + 1], c.px[k * 3 + 2]].join(','); m.set(key, (m.get(key) || 0) + 1); } return [...m.entries()].sort((a, b) => b[1] - a[1])[0][0].split(',').map(Number); };
function blit(img, W, g, x, y, s, ink, paper) { for (let r = 0; r < CH; r++) for (let c = 0; c < CW; c++) { const col = g && (g.rows[r] >> (7 - c)) & 1 ? ink : paper; for (let dy = 0; dy < s; dy++) for (let dx = 0; dx < s; dx++) { const o = ((y + r * s + dy) * W + x + c * s + dx) * 3; img[o] = col[0]; img[o + 1] = col[1]; img[o + 2] = col[2]; } } }
{ const s = 2, pad = 6, cw = CW * s * 2 + pad, ch = CH * s * 2 + pad, W = NOSEMOUTH.mouths.length * cw + pad, H = NOSEMOUTH.noses.length * ch + pad, img = new Uint8Array(W * H * 3).fill(60);
  NOSEMOUTH.noses.forEach((n, i) => NOSEMOUTH.mouths.forEach((m, j) => { const x = pad + j * cw, y = pad + i * ch; for (const [k, side] of ['L', 'R'].entries()) { blit(img, W, part(`portrait.bridge.${bridgeFor[n]}.${side}`), x + k * CW * s, y, s, shade(SKIN, 0.55), SKIN); blit(img, W, part(`portrait.nosemouth.${n}_${m}.${side}`), x + k * CW * s, y + CH * s, s, shade(SKIN, 0.55), SKIN); } }));
  fs.writeFileSync(path.join(ROOT, 'portrait', 'nosemouth-all.png'), pngRGB(W, H, img)); }
{ const hand = loadHand(), pick = ['ines', 'omar', 'kai', 'yuki', 'sol', 'rex', 'pip', 'ada'], portraits = pick.map(n => hand.find(h => h.name.startsWith(n))).filter(Boolean);
  const combos = [['small', 'smile'], ['wide', 'grin'], ['pointed', 'frown'], ['upturned', 'open'], ['small', 'smirk'], ['wide', 'tusks']];
  const s = 2, gap = 4, P = SIZE * s, W = (combos.length + 1) * (P + gap) + gap, H = portraits.length * (P + gap) + gap, img = new Uint8Array(W * H * 3).fill(60);
  const put = (px, ox, oy) => { for (let y = 0; y < P; y++) for (let x = 0; x < P; x++) for (let c = 0; c < 3; c++) img[((oy + y) * W + ox + x) * 3 + c] = px[(((y / s) | 0) * SIZE + ((x / s) | 0)) * 3 + c]; };
  portraits.forEach((p, i) => { const oy = gap + i * (P + gap); put(p.px, gap, oy); const cells = cellsOf(p.px);
    combos.forEach(([n, m], j) => { const px = Uint8Array.from(p.px);
      for (const [col, side] of [[3, 'L'], [4, 'R']]) { const g = part(`portrait.nosemouth.${n}_${m}.${side}`), paper = mode(cells[2 * COLS + col]), ink = shade(paper, 0.5);
        for (let r = 0; r < CH; r++) for (let q = 0; q < CW; q++) { const o = ((2 * CH + r) * SIZE + col * CW + q) * 3, c2 = (g.rows[r] >> (7 - q)) & 1 ? ink : paper; px[o] = c2[0]; px[o + 1] = c2[1]; px[o + 2] = c2[2]; }
        for (let r = 0; r < 9; r++) for (let q = 0; q < CW; q++) { const o = ((3 * CH + r) * SIZE + col * CW + q) * 3; px[o] = paper[0]; px[o + 1] = paper[1]; px[o + 2] = paper[2]; } }
      put(px, gap + (j + 1) * (P + gap), oy); }); });
  fs.writeFileSync(path.join(ROOT, 'portrait', 'nosemouth-in-context.png'), pngRGB(W, H, img)); }
console.log('wrote portrait/nosemouth-all.png and portrait/nosemouth-in-context.png');
