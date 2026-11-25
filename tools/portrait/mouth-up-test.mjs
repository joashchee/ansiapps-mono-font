#!/usr/bin/env node
// A test, not parts: the mouth moved up into the nose's cell (row 2: a short nose in the top rows, the mouth in the bottom rows),
// which leaves row 3 for the chin, neck and collar. The composite is made from the approved nose and mouth tiles: the nose is
// shortened to at most 8 rows (the line cut in the middle, the wings kept), the mouth is placed with its lowest ink on cell row 14.
// Row 3's cells hold the portrait's own chin, neck and collar (its rows 9-15) under skin, to show the proportions; a real chin part
// would have to draw those in two colours. One ink for the whole composite, since a cell has two colours.
// usage: node tools/portrait/mouth-up-test.mjs   writes portrait/mouth-up-test.png and portrait/nosemouth-sheet.png
import fs from 'node:fs';
import path from 'node:path';
import { buildGlyphSet } from '../lib/glyphset.mjs';
import { loadHand } from './hand.mjs';
import { cellsOf, CW, CH, COLS } from './fit.mjs';
import { SIZE } from './corpus.mjs';
import { pngRGB } from '../lib/png.mjs';
import { ROOT } from '../lib/pixels.mjs';
const { glyphs } = buildGlyphSet(); const part = n => glyphs.find(g => g.name === n);
const inkRows = rows => { let a = -1, b = -1; rows.forEach((v, i) => { if (v) { if (a < 0) a = i; b = i; } }); return [a, b]; };
/** The nose cut to at most `max` rows: keep the first rows (they meet the bridge) and the last `tail` rows (the wings). */
function shortNose(rows, max = 8, tail = 3) { const [a, b] = inkRows(rows), h = b - a + 1; if (h <= max) return Array.from(rows.slice(a, b + 1)).concat([]); const keep = max - tail; return [...rows.slice(a, a + keep), ...rows.slice(b - tail + 1, b + 1)]; }
/** A cell with the short nose at row `noseTop` and the mouth with its lowest ink on `mouthBottom`. */
function composite(noseRows, mouthRows, noseTop, mouthBottom) { const out = new Uint8Array(16), nr = shortNose(noseRows), [ma, mb] = inkRows(mouthRows), mh = mb - ma + 1, mtop = mouthBottom - mh + 1;
  nr.forEach((v, i) => { out[noseTop + i] |= v; }); for (let i = 0; i < mh; i++) out[mtop + i] |= mouthRows[ma + i]; return { rows: out, noseEnd: noseTop + nr.length - 1, mouthTop: mtop }; }
const noses = ['small', 'long', 'wide', 'button', 'pointed', 'broken', 'upturned', 'flat'], mouths = ['neutral', 'smile', 'grin', 'frown', 'open', 'smirk', 'small', 'teeth', 'tongue', 'pout', 'bite', 'fangs', 'tusks', 'surprised'];
const SKIN = [232, 188, 150], shade = (c, k) => c.map(v => Math.round(v * k));
const mode = c => { const m = new Map(); for (let k = 0; k < CW * CH; k++) { const key = [c.px[k * 3], c.px[k * 3 + 1], c.px[k * 3 + 2]].join(','); m.set(key, (m.get(key) || 0) + 1); } return [...m.entries()].sort((a, b) => b[1] - a[1])[0][0].split(',').map(Number); };
function blit(img, W, rows, x, y, s, ink, paper) { for (let r = 0; r < CH; r++) for (let c = 0; c < CW; c++) { const col = (rows[r] >> (7 - c)) & 1 ? ink : paper; for (let dy = 0; dy < s; dy++) for (let dx = 0; dx < s; dx++) { const o = ((y + r * s + dy) * W + x + c * s + dx) * 3; img[o] = col[0]; img[o + 1] = col[1]; img[o + 2] = col[2]; } } }
const bottomFor = mouthRows => { const [a, b] = inkRows(mouthRows); return Math.min(14, 15 - 0); };
// sheet: a few composites on skin
{ const pairs = [['small', 'smile'], ['long', 'neutral'], ['wide', 'grin'], ['button', 'open'], ['pointed', 'frown'], ['broken', 'smirk'], ['upturned', 'pout'], ['flat', 'teeth'], ['small', 'tusks'], ['long', 'surprised']];
  const s = 4, pad = 8, cw = CW * s * 2 + pad, ch = CH * s + pad, per = 5, W = per * cw + pad, H = Math.ceil(pairs.length / per) * ch + pad, img = new Uint8Array(W * H * 3).fill(60);
  pairs.forEach(([n, m], i) => { const x = pad + (i % per) * cw, y = pad + Math.floor(i / per) * ch; for (const [k, side] of ['L', 'R'].entries()) { const c = composite(part(`portrait.nose.${n}.${side}`).rows, part(`portrait.mouth.${m}.${side}`).rows, 0, 14); blit(img, W, c.rows, x + k * CW * s, y, s, shade(SKIN, 0.55), SKIN); } });
  fs.writeFileSync(path.join(ROOT, 'portrait', 'nosemouth-sheet.png'), pngRGB(W, H, img)); }
// in context
{ const hand = loadHand(), pick = ['ines', 'omar', 'kai', 'yuki', 'sol', 'rex', 'pip', 'ada'], portraits = pick.map(n => hand.find(h => h.name.startsWith(n))).filter(Boolean);
  const combos = [['small', 'smile'], ['long', 'neutral'], ['wide', 'grin'], ['button', 'open'], ['pointed', 'frown']];
  const s = 2, gap = 4, P = SIZE * s, W = (combos.length + 1) * (P + gap) + gap, H = portraits.length * (P + gap) + gap, img = new Uint8Array(W * H * 3).fill(60);
  const put = (px, ox, oy) => { for (let y = 0; y < P; y++) for (let x = 0; x < P; x++) for (let c = 0; c < 3; c++) img[((oy + y) * W + ox + x) * 3 + c] = px[(((y / s) | 0) * SIZE + ((x / s) | 0)) * 3 + c]; };
  portraits.forEach((p, i) => { const oy = gap + i * (P + gap); put(p.px, gap, oy); const cells = cellsOf(p.px);
    combos.forEach(([n, m], j) => { const px = Uint8Array.from(p.px);
      for (const [col, side] of [[3, 'L'], [4, 'R']]) {
        const c = composite(part(`portrait.nose.${n}.${side}`).rows, part(`portrait.mouth.${m}.${side}`).rows, 0, 14), paper = mode(cells[2 * COLS + col]), ink = shade(paper, 0.5);
        for (let r = 0; r < CH; r++) for (let q = 0; q < CW; q++) { const o = ((2 * CH + r) * SIZE + col * CW + q) * 3, c2 = (c.rows[r] >> (7 - q)) & 1 ? ink : paper; px[o] = c2[0]; px[o + 1] = c2[1]; px[o + 2] = c2[2]; }
        const below = cells[3 * COLS + col], skin = mode(cells[2 * COLS + col]);   // row 3: skin down to the portrait's own chin line (its row 9), then its own chin, neck and collar
        for (let r = 0; r < 9; r++) for (let q = 0; q < CW; q++) { const o = ((3 * CH + r) * SIZE + col * CW + q) * 3; px[o] = skin[0]; px[o + 1] = skin[1]; px[o + 2] = skin[2]; }
        void below; }
      put(px, gap + (j + 1) * (P + gap), oy); }); });
  fs.writeFileSync(path.join(ROOT, 'portrait', 'mouth-up-test.png'), pngRGB(W, H, img)); }
console.log('wrote portrait/nosemouth-sheet.png and portrait/mouth-up-test.png');
