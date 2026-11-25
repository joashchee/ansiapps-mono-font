#!/usr/bin/env node
// Looking at the lips and the larger eyes: (1) each of the five lips (with a small nose above it, as in a nose-and-mouth part) in the dark line
// colour, a rose and a red, on skin; (2) faces assembled from parts with doe and cat eyes, the lips in rose or red and a pink blush: hints of makeup.
// The nose-and-mouth cell has one ink, so the nose line takes the lip colour too.   usage: node tools/portrait/lips-sheet.mjs
// writes portrait/lips-sheet.png and portrait/lips-in-context.png; with the argument `lashes`, portrait/lashes-in-context.png (the long, lower and fluttering lashes and the extra brows)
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
const SKIN = [232, 188, 150], BACK = [60, 70, 95], shade = (c, k) => c.map(v => Math.round(v * k)), mix = (a, b, t) => a.map((v, i) => Math.round(v * (1 - t) + b[i] * t));
const RED = [194, 59, 75], ROSE = [208, 106, 122], BERRY = [154, 48, 80], BLUSH = [232, 138, 138];
const mode = c => { const m = new Map(); for (let k = 0; k < CW * CH; k++) { const key = [c.px[k * 3], c.px[k * 3 + 1], c.px[k * 3 + 2]].join(','); m.set(key, (m.get(key) || 0) + 1); } return [...m.entries()].sort((a, b) => b[1] - a[1])[0][0].split(',').map(Number); };
function blit(img, W, g, x, y, s, ink, paper) { for (let r = 0; r < CH; r++) for (let c = 0; c < CW; c++) { const col = g && (g.rows[r] >> (7 - c)) & 1 ? ink : paper; for (let dy = 0; dy < s; dy++) for (let dx = 0; dx < s; dx++) { const o = ((y + r * s + dy) * W + x + c * s + dx) * 3; img[o] = col[0]; img[o + 1] = col[1]; img[o + 2] = col[2]; } } }
const LASHES = process.argv[2] === 'lashes';
const lips = ['full', 'bow', 'cupid', 'smilefull', 'heart'], inks = [['line', shade(SKIN, 0.5)], ['rose', ROSE], ['red', RED], ['berry', BERRY]];
{ const s = 3, pad = 8, cw = CW * s * 2 + pad, ch = CH * s + pad, W = lips.length * cw + pad, H = inks.length * ch + pad, img = new Uint8Array(W * H * 3).fill(60);
  inks.forEach(([, ink], i) => lips.forEach((l, j) => { for (const [k, side] of ['L', 'R'].entries()) blit(img, W, part(`portrait.nosemouth.small_${l}.${side}`), pad + j * cw + k * CW * s, pad + i * ch, s, ink, SKIN); }));
  fs.writeFileSync(path.join(ROOT, 'portrait', 'lips-sheet.png'), pngRGB(W, H, img)); }
{ const hand = loadHand(), pick = ['kai', 'rex', 'pip', 'omar', 'tomas', 'sol'], portraits = pick.map(n => hand.find(h => h.name.startsWith(n))).filter(Boolean);
  const bridgeFor = { small: 'shade_long', wide: 'wide', pointed: 'shade', upturned: 'dot' };
  const combos = LASHES ? [
    { hair: 'dome', hs: 'long', eye: 'lashlong_soft', nm: 'small_full', lip: RED, chin: 'round', cheek: 'w4', mark: 'blush', jaw: 'oval' },
    { hair: 'round', hs: 'wave', eye: 'dolly_soft', nm: 'small_heart', lip: ROSE, chin: 'soft', cheek: 'w3', mark: 'blush', jaw: 'heart' },
    { hair: 'flat', hs: 'straight', eye: 'lashbottom_short', nm: 'upturned_bow', lip: BERRY, chin: 'pointed', cheek: 't3_5', mark: 'cheekbone', jaw: 'narrow' },
    { hair: 'round', hs: 'curly', eye: 'flutter_arched', nm: 'small_smilefull', lip: RED, chin: 'round', cheek: 'w3', mark: 'blush', jaw: 'round' },
    { hair: 'tall', hs: 'puff', eye: 'doe_sad', nm: 'pointed_cupid', lip: ROSE, chin: 'soft', cheek: 't2_4', mark: 'dimple', jaw: 'heart' },
    { hair: 'dome', hs: 'flip', eye: 'dolly_none', nm: 'small_smile', lip: ROSE, chin: 'soft', cheek: 'w4', mark: 'blush', jaw: 'round' }] : [
    { hair: 'dome', hs: 'long', eye: 'doelash_thin', nm: 'small_full', lip: RED, chin: 'round', cheek: 'w4', mark: 'blush', jaw: 'oval' },
    { hair: 'round', hs: 'wave', eye: 'doe_arched', nm: 'small_heart', lip: ROSE, chin: 'soft', cheek: 'w3', mark: 'blush', jaw: 'heart' },
    { hair: 'flat', hs: 'straight', eye: 'cat_thin', nm: 'upturned_bow', lip: BERRY, chin: 'pointed', cheek: 't3_5', mark: 'cheekbone', jaw: 'narrow' },
    { hair: 'round', hs: 'curly', eye: 'sparkle_arched', nm: 'small_smilefull', lip: RED, chin: 'round', cheek: 'w3', mark: 'blush', jaw: 'round' },
    { hair: 'tall', hs: 'puff', eye: 'doelash_arched', nm: 'pointed_cupid', lip: ROSE, chin: 'soft', cheek: 't2_4', mark: 'dimple', jaw: 'heart' },
    { hair: 'dome', hs: 'flip', eye: 'cat_arched', nm: 'wide_full', lip: RED, chin: 'round', cheek: 'w4', mark: 'blush', jaw: 'oval' }];
  const S_JAW = { bob: false, flip: false, long: true, wave: true, straight: true, curly: true, puff: true };
  const s = 2, gap = 4, P = SIZE * s, W = (combos.length + 1) * (P + gap) + gap, H = portraits.length * (P + gap) + gap, img = new Uint8Array(W * H * 3).fill(60);
  const put = (px, ox, oy) => { for (let y = 0; y < P; y++) for (let x = 0; x < P; x++) for (let c = 0; c < 3; c++) img[((oy + y) * W + ox + x) * 3 + c] = px[(((y / s) | 0) * SIZE + ((x / s) | 0)) * 3 + c]; };
  const fill = (px, col, row, g, ink, paper) => { for (let r = 0; r < CH; r++) for (let q = 0; q < CW; q++) { const o = ((row * CH + r) * SIZE + col * CW + q) * 3, c2 = g && (g.rows[r] >> (7 - q)) & 1 ? ink : paper; px[o] = c2[0]; px[o + 1] = c2[1]; px[o + 2] = c2[2]; } };
  portraits.forEach((p, i) => { const oy = gap + i * (P + gap); put(p.px, gap, oy); const cells = cellsOf(p.px), back = [p.px[0], p.px[1], p.px[2]];
    combos.forEach((cb, j) => { const px = Uint8Array.from(p.px), [nose] = cb.nm.split('_');
      const hairCol = mode(cells[0 * COLS + 3]), hairRaw = (hairCol[0] === back[0] && hairCol[1] === back[1] && hairCol[2] === back[2]) ? [60, 40, 30] : hairCol, hairInk = fixHair(hairRaw, mode(cells[2 * COLS + 2])).colour;
      for (const [col, tier, side] of [[0, 'a', 'L'], [1, 'b', 'L'], [2, 'c', 'L'], [3, 'd', 'L'], [4, 'd', 'R'], [5, 'c', 'R'], [6, 'b', 'R'], [7, 'a', 'R']]) fill(px, col, 0, byName.get(`portrait.hair.${cb.hair}_${tier}.${side}`) || null, side === 'L' ? hairInk : shade(hairInk, 0.8), back);
      for (const [side, cheekA, cheekB, eye, bridge, nm, jaA, jaB, chinCol, sc] of [['L', 1, 2, 2, 3, 3, 1, 2, 3, 0], ['R', 6, 5, 5, 4, 4, 6, 5, 4, 7]]) {
        const skin = mode(cells[2 * COLS + cheekB]), line = shade(skin, 0.5), hh = side === 'L' ? hairInk : shade(hairInk, 0.8), lip = side === 'L' ? mix(cb.lip, skin, 0.15) : mix(shade(cb.lip, 0.85), skin, 0.15), blush = mix(BLUSH, skin, 0.45);
        fill(px, cheekA, 1, part(`portrait.cheek.${cb.cheek}_a.${side}`), skin, hh); fill(px, cheekA, 2, part(`portrait.cheek.${cb.cheek}_a.${side}`), skin, hh);
        fill(px, sc, 1, part(`portrait.hairside.${cb.hs}_a.${side}`), hh, back); fill(px, sc, 2, part(`portrait.hairside.${cb.hs}_b.${side}`), hh, back); fill(px, sc, 3, part(`portrait.hairend.${cb.hs}.${side}`), hh, back);
        fill(px, cheekB, 2, part(`portrait.cheek.${cb.mark}_b.${side}`), cb.mark === 'blush' ? blush : shade(skin, 0.78), skin);
        fill(px, eye, 1, part(`portrait.eye.${cb.eye}.${side}`), line, skin); fill(px, bridge, 1, part(`portrait.bridge.${bridgeFor[nose]}.${side}`), shade(skin, 0.62), skin);
        fill(px, nm, 2, part(`portrait.nosemouth.${cb.nm}.${side}`), lip, skin); fill(px, chinCol, 3, part(`portrait.chin.${cb.chin}.${side}`), shade(skin, 0.72), skin);
        fill(px, jaA, 3, part(`portrait.jaw.${cb.jaw}_a.${side}`), skin, S_JAW[cb.hs] ? hh : back); fill(px, jaB, 3, part(`portrait.jaw.${cb.jaw}_b.${side}`), skin, S_JAW[cb.hs] ? hh : back); }
      put(px, gap + (j + 1) * (P + gap), oy); }); });
  fs.writeFileSync(path.join(ROOT, 'portrait', LASHES ? 'lashes-in-context.png' : 'lips-in-context.png'), pngRGB(W, H, img)); }
console.log('wrote portrait/lips-sheet.png and portrait/' + (LASHES ? 'lashes-in-context.png' : 'lips-in-context.png'));
