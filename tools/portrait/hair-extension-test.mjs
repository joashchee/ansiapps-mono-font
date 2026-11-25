#!/usr/bin/env node
// A test, not parts: can hair hang beside the face using only what exists? The cells' colours are free, so a cheek or jaw edge cell's
// backdrop colour (its paper) can be the hair colour, and the side cells (columns 0 and 7) can be filled with hair. Three lengths on faces
// assembled from real parts (as in builder-in-context.png), the portraits' own hair cap kept on row 0:
//   none:     the face as built; cheek:  rows 1 and 2 of the side cells in hair, the cheek edges' paper in hair (hair to the chin line);
//   jaw:      also row 3: the jaw edge cells beside the chin tile and the side cell in hair, ending square;
//   tapered:  as jaw, the side cell in row 3 ending in a taper (a rough mock of an end part).
// usage: node tools/portrait/hair-extension-test.mjs   writes portrait/hair-extension-test.png
import fs from 'node:fs';
import path from 'node:path';
import { buildGlyphSet } from '../lib/glyphset.mjs';
import { loadHand } from './hand.mjs';
import { cellsOf, CW, CH, COLS } from './fit.mjs';
import { SIZE } from './corpus.mjs';
import { pngRGB } from '../lib/png.mjs';
import { ROOT } from '../lib/pixels.mjs';
const { glyphs, aliases } = buildGlyphSet(); const byName = new Map([...glyphs.filter(g => g.name), ...aliases].map(g => [g.name, g])); const part = n => { const g = byName.get(n); if (!g) throw new Error('no part ' + n); return g; };
const shade = (c, k) => c.map(v => Math.round(v * k));
const mode = c => { const m = new Map(); for (let k = 0; k < CW * CH; k++) { const key = [c.px[k * 3], c.px[k * 3 + 1], c.px[k * 3 + 2]].join(','); m.set(key, (m.get(key) || 0) + 1); } return [...m.entries()].sort((a, b) => b[1] - a[1])[0][0].split(',').map(Number); };
const hand = loadHand(), pick = ['kai', 'rex', 'pip', 'omar', 'tomas', 'sol'], portraits = pick.map(n => hand.find(h => h.name.startsWith(n))).filter(Boolean);
const modes = ['none', 'cheek', 'jaw', 'tapered'];
const base = { eye: 'round_thin', nm: 'small_smile', chin: 'round', cheek: 'w4', mark: 'dimple', jaw: 'round', ear: 'simple', bridge: 'shade_long' };
const s = 2, gap = 4, P = SIZE * s, W = (modes.length + 1) * (P + gap) + gap, H = portraits.length * (P + gap) + gap, img = new Uint8Array(W * H * 3).fill(60);
const put = (px, ox, oy) => { for (let y = 0; y < P; y++) for (let x = 0; x < P; x++) for (let c = 0; c < 3; c++) img[((oy + y) * W + ox + x) * 3 + c] = px[(((y / s) | 0) * SIZE + ((x / s) | 0)) * 3 + c]; };
const fill = (px, col, row, g, ink, paper, rowsLimit = 16, taper = false) => { for (let r = 0; r < CH; r++) for (let q = 0; q < CW; q++) { const o = ((row * CH + r) * SIZE + col * CW + q) * 3; let on = g === 'all' ? (r < rowsLimit && (!taper || q >= Math.max(0, r - (rowsLimit - 8))) ? 1 : 0) : g ? (g.rows[r] >> (7 - q)) & 1 : 0; const c2 = on ? ink : paper; px[o] = c2[0]; px[o + 1] = c2[1]; px[o + 2] = c2[2]; } };
portraits.forEach((p, i) => { const oy = gap + i * (P + gap); put(p.px, gap, oy); const cells = cellsOf(p.px), back = [p.px[0], p.px[1], p.px[2]], hair = mode(cells[0 * COLS + 3]);
  modes.forEach((mode_, j) => { const px = Uint8Array.from(p.px), cb = base;
    const hairHere = mode_ !== 'none', toJaw = mode_ === 'jaw' || mode_ === 'tapered';
    for (const [side, cheekA, cheekB, eye, bridge, nm, jaA, jaB, chinCol, sc] of [['L', 1, 2, 2, 3, 3, 1, 2, 3, 0], ['R', 6, 5, 5, 4, 4, 6, 5, 4, 7]]) {
      const skin = mode(cells[2 * COLS + cheekB]), line = shade(skin, 0.5), paper = hairHere ? shade(hair, side === 'L' ? 1 : 0.8) : back, edgePaper = paper;
      fill(px, cheekA, 1, part(`portrait.cheek.${cb.cheek}_eu_a.${side}`), skin, edgePaper); fill(px, cheekA, 2, part(`portrait.cheek.${cb.cheek}_el_a.${side}`), skin, edgePaper);
      if (hairHere) { fill(px, sc, 1, 'all', paper, paper); fill(px, sc, 2, 'all', paper, paper); } else { fill(px, sc, 1, part(`portrait.side.${cb.ear}_a.${side}`), skin, back); fill(px, sc, 2, part(`portrait.side.${cb.ear}_b.${side}`), skin, back); }
      fill(px, cheekB, 2, part(`portrait.cheek.${cb.mark}_b.${side}`), shade(skin, 0.78), skin);
      fill(px, eye, 1, part(`portrait.eye.${cb.eye}.${side}`), line, skin); fill(px, bridge, 1, part(`portrait.bridge.${cb.bridge}.${side}`), shade(skin, 0.62), skin);
      fill(px, nm, 2, part(`portrait.nosemouth.${cb.nm}.${side}`), line, skin); fill(px, chinCol, 3, part(`portrait.chin.${cb.chin}.${side}`), shade(skin, 0.72), skin);
      fill(px, jaA, 3, part(`portrait.jaw.${cb.jaw}_a.${side}`), skin, toJaw ? paper : back); fill(px, jaB, 3, part(`portrait.jaw.${cb.jaw}_b.${side}`), skin, toJaw ? paper : back);
      fill(px, sc, 3, toJaw ? 'all' : null, paper, back, 10, mode_ === 'tapered'); }
    put(px, gap + (j + 1) * (P + gap), oy); }); });
fs.writeFileSync(path.join(ROOT, 'portrait', 'hair-extension-test.png'), pngRGB(W, H, img)); console.log('wrote portrait/hair-extension-test.png');
