#!/usr/bin/env node
// Looking at the cheeks: (1) the left side of a face in cells: row 1 cheek edge + eye cell, row 2 cheek edge + cheek marks, row 3 jaw,
// for each outer form with the jaw it may sit under; (2) hand-drawn portraits with every part cell of rows 1-3 replaced by real parts
// (eyes, bridge, nose and mouth, chin, jaw, cheek edge and cheek marks): only the hair and the side cells (columns 0 and 7) stay as drawn.
// usage: node tools/portrait/cheek-sheet.mjs   writes portrait/cheek-sheet.png and portrait/builder-in-context.png
import fs from 'node:fs';
import path from 'node:path';
import { buildGlyphSet } from '../lib/glyphset.mjs';
import { loadHand } from './hand.mjs';
import { cellsOf, CW, CH, COLS } from './fit.mjs';
import { SIZE } from './corpus.mjs';
import { pngRGB } from '../lib/png.mjs';
import { ROOT } from '../lib/pixels.mjs';
import { fixHair } from '../lib/portraitcolour.mjs';
const { glyphs, aliases } = buildGlyphSet(); const byName = new Map([...glyphs.filter(g => g.name), ...aliases].map(g => [g.name, g])); const part = n => { const g = byName.get(n); if (!g) throw new Error('no part ' + n); return g; };
const S_JAW = { bob: false, flip: false, long: true, wave: true, straight: true, curly: true, puff: true };
const SKIN = [232, 188, 150], BACK = [60, 70, 95], shade = (c, k) => c.map(v => Math.round(v * k));
const mode = c => { const m = new Map(); for (let k = 0; k < CW * CH; k++) { const key = [c.px[k * 3], c.px[k * 3 + 1], c.px[k * 3 + 2]].join(','); m.set(key, (m.get(key) || 0) + 1); } return [...m.entries()].sort((a, b) => b[1] - a[1])[0][0].split(',').map(Number); };
function blit(img, W, g, x, y, s, ink, paper) { for (let r = 0; r < CH; r++) for (let c = 0; c < CW; c++) { const col = g && (g.rows[r] >> (7 - c)) & 1 ? ink : paper; for (let dy = 0; dy < s; dy++) for (let dx = 0; dx < s; dx++) { const o = ((y + r * s + dy) * W + x + c * s + dx) * 3; img[o] = col[0]; img[o + 1] = col[1]; img[o + 2] = col[2]; } } }
const pairs = [['w2', 'wide', 'dimple'], ['w3', 'heart', 'blush'], ['w4', 'round', 'freckles'], ['w5', 'oval', 'wrinkle'], ['t2_4', 'square', 'cheekbone'], ['t3_5', 'narrow', 'scar'], ['w4', 'long', 'stubble']];
{ const s = 3, pad = 8, cw = CW * s * 2 + pad, ch = CH * s * 3 + pad, W = pairs.length * cw + pad, H = ch + pad, img = new Uint8Array(W * H * 3).fill(60);
  pairs.forEach(([a, j, m], i) => { const x = pad + i * cw, y = pad;
    blit(img, W, part(`portrait.cheek.${a}_a.L`), x, y, s, SKIN, BACK); blit(img, W, null, x + CW * s, y, s, SKIN, SKIN);                                  // row 1: edge, then the eye cell (plain skin here)
    blit(img, W, part(`portrait.cheek.${a}_a.L`), x, y + CH * s, s, SKIN, BACK); blit(img, W, part(`portrait.cheek.${m}_b.L`), x + CW * s, y + CH * s, s, shade(SKIN, 0.78), SKIN);   // row 2
    blit(img, W, part(`portrait.jaw.${j}_a.L`), x, y + 2 * CH * s, s, SKIN, BACK); blit(img, W, part(`portrait.jaw.${j}_b.L`), x + CW * s, y + 2 * CH * s, s, SKIN, BACK); });   // row 3
  fs.writeFileSync(path.join(ROOT, 'portrait', 'cheek-sheet.png'), pngRGB(W, H, img)); }
{ const hand = loadHand(), pick = ['kai', 'rex', 'pip', 'ada', 'omar', 'brun', 'tomas'], portraits = pick.map(n => hand.find(h => h.name.startsWith(n))).filter(Boolean);
  const bridgeFor = { small: 'shade_long', wide: 'wide', pointed: 'shade', upturned: 'dot' };
  const hairFor = ['dome', 'round', 'flat', 'tall', 'bun', 'hat'];
  const combos = [
    { hair: 'dome', hs: 'bob', eye: 'round_thin', nm: 'small_smile', chin: 'round', cheek: 'w4', mark: 'blush', jaw: 'oval' },
    { hair: 'round', hs: 'long', eye: 'lashed_thin', nm: 'wide_grin', chin: 'soft', cheek: 'w3', mark: 'dimple', jaw: 'heart' },
    { hair: 'flat', hs: 'straight', eye: 'big_thick', nm: 'pointed_frown', chin: 'pointed', cheek: 't3_5', mark: 'cheekbone', jaw: 'narrow' },
    { hair: 'round', hs: 'curly', eye: 'sleepy_flat', nm: 'upturned_open', chin: 'round', cheek: 'w3', mark: 'freckles', jaw: 'round' },
    { hair: 'tall', hs: 'puff', eye: 'flick_angled', nm: 'small_smirk', chin: 'double', cheek: 't2_4', mark: 'blush', jaw: 'long' },
    { hair: 'dome', hs: 'flip', eye: 'almond_arched', nm: 'small_smile', chin: 'soft', cheek: 'w4', mark: 'wrinkle', jaw: 'round' },
    { hair: 'hat', eye: 'almond_arched', nm: 'wide_tusks', chin: 'jagged', cheek: 'w4', mark: 'scar', jaw: 'square' }];
  const s = 2, gap = 4, P = SIZE * s, W = (combos.length + 1) * (P + gap) + gap, H = portraits.length * (P + gap) + gap, img = new Uint8Array(W * H * 3).fill(60);
  const put = (px, ox, oy) => { for (let y = 0; y < P; y++) for (let x = 0; x < P; x++) for (let c = 0; c < 3; c++) img[((oy + y) * W + ox + x) * 3 + c] = px[(((y / s) | 0) * SIZE + ((x / s) | 0)) * 3 + c]; };
  const fill = (px, col, row, g, ink, paper) => { for (let r = 0; r < CH; r++) for (let q = 0; q < CW; q++) { const o = ((row * CH + r) * SIZE + col * CW + q) * 3, c2 = g && (g.rows[r] >> (7 - q)) & 1 ? ink : paper; px[o] = c2[0]; px[o + 1] = c2[1]; px[o + 2] = c2[2]; } };
  portraits.forEach((p, i) => { const oy = gap + i * (P + gap); put(p.px, gap, oy); const cells = cellsOf(p.px), back = [p.px[0], p.px[1], p.px[2]];
    combos.forEach((cb, j) => { const px = Uint8Array.from(p.px), [nose, mouth] = cb.nm.split('_');
      const hairCol = mode(cells[0 * COLS + 3]), hairRaw = (hairCol[0] === back[0] && hairCol[1] === back[1] && hairCol[2] === back[2]) ? [60, 40, 30] : hairCol, hairInk = fixHair(hairRaw, mode(cells[2 * COLS + 2])).colour;   // the colour rule: hair must differ from the skin   // the portrait's own cap colour (its skin if the cell is only backdrop)
      for (const [col, tier, side] of [[0, 'a', 'L'], [1, 'b', 'L'], [2, 'c', 'L'], [3, 'd', 'L'], [4, 'd', 'R'], [5, 'c', 'R'], [6, 'b', 'R'], [7, 'a', 'R']]) { const g = byName.get(`portrait.hair.${cb.hair}_${tier}.${side}`); fill(px, col, 0, g || null, side === 'L' ? hairInk : shade(hairInk, 0.8), back); }
      for (const [side, cheekA, cheekB, eye, bridge, nm, jaA, jaB, chinCol, sc] of [['L', 1, 2, 2, 3, 3, 1, 2, 3, 0], ['R', 6, 5, 5, 4, 4, 6, 5, 4, 7]]) {
        const skin = mode(cells[2 * COLS + cheekB]), line = shade(skin, 0.5), hh = side === 'L' ? hairInk : shade(hairInk, 0.8);
        const hanging = !!cb.hs, edgePaper = hanging ? hh : back, jawPaper = hanging && S_JAW[cb.hs] ? hh : back;                  // hanging hair: the cheek edges (and, past the jaw, the jaw) take the hair colour
        const eu = cb.ear ? `${cb.cheek}_eu_a` : `${cb.cheek}_a`, el = cb.ear ? `${cb.cheek}_el_a` : `${cb.cheek}_a`;
        fill(px, cheekA, 1, part(`portrait.cheek.${eu}.${side}`), skin, edgePaper); fill(px, cheekA, 2, part(`portrait.cheek.${el}.${side}`), skin, edgePaper);
        if (hanging) { fill(px, sc, 1, part(`portrait.hairside.${cb.hs}_a.${side}`), hh, back); fill(px, sc, 2, part(`portrait.hairside.${cb.hs}_b.${side}`), hh, back); fill(px, sc, 3, part(`portrait.hairend.${cb.hs}.${side}`), hh, back); }
        else { fill(px, sc, 1, cb.ear ? part(`portrait.side.${cb.ear}_a.${side}`) : null, skin, back); fill(px, sc, 2, cb.ear ? part(`portrait.side.${cb.ear}_b.${side}`) : null, skin, back); }
        fill(px, cheekB, 2, part(`portrait.cheek.${cb.mark}_b.${side}`), shade(skin, 0.78), skin);
        fill(px, eye, 1, part(`portrait.eye.${cb.eye}.${side}`), line, skin);
        fill(px, bridge, 1, part(`portrait.bridge.${bridgeFor[nose]}.${side}`), shade(skin, 0.62), skin);
        fill(px, nm, 2, part(`portrait.nosemouth.${cb.nm}.${side}`), line, skin);
        fill(px, chinCol, 3, part(`portrait.chin.${cb.chin}.${side}`), shade(skin, 0.72), skin);
        fill(px, jaA, 3, part(`portrait.jaw.${cb.jaw}_a.${side}`), skin, jawPaper); fill(px, jaB, 3, part(`portrait.jaw.${cb.jaw}_b.${side}`), skin, jawPaper); }
      put(px, gap + (j + 1) * (P + gap), oy); }); });
  fs.writeFileSync(path.join(ROOT, 'portrait', 'builder-in-context.png'), pngRGB(W, H, img)); }
console.log('wrote portrait/cheek-sheet.png and portrait/builder-in-context.png');
