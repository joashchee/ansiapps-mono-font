// Visual check: a portrait next to the same portrait drawn with the existing glyphs (each cell: its best glyph in its best
// foreground and background colour), at an integer scale, as one PNG. node tools/portrait/render.mjs out.png [seeds...|hand]
import fs from 'node:fs';
import { makePortrait, SIZE } from './corpus.mjs';
import { existingGlyphs, cellsOf, fitCell, COLS, CW, CH } from './fit.mjs';
import { pngRGB } from '../lib/png.mjs';

const glyphs = existingGlyphs();
/** The fitted image of a 64 x 64 rgb portrait: { rgb, cells: [{ g, fg, bg, err }] }. */
export function fitted(rgb) {
  const out = new Uint8Array(SIZE * SIZE * 3), cells = [];
  for (const c of cellsOf(rgb, SIZE)) { const f = fitCell(c, glyphs); cells.push(f); const ink = new Uint8Array(CW * CH); for (const i of f.g.ink) ink[i] = 1;
    for (let r = 0; r < CH; r++) for (let q = 0; q < CW; q++) { const col = ink[r * CW + q] ? f.fg : f.bg, o = ((c.row * CH + r) * SIZE + c.col * CW + q) * 3; out[o] = col[0]; out[o + 1] = col[1]; out[o + 2] = col[2]; } }
  return { rgb: out, cells };
}
/** Sheet: for each portrait, original | fitted, scaled by `s`, `per` portraits across. */
export function sheet(portraits, s = 3, per = 3) {
  const gap = 6, cw = SIZE * s * 2 + gap * 3, ch = SIZE * s + gap, W = per * cw, H = Math.ceil(portraits.length / per) * ch, img = new Uint8Array(W * H * 3).fill(40);
  portraits.forEach((rgb, n) => { const f = fitted(rgb).rgb, ox = (n % per) * cw + gap, oy = Math.floor(n / per) * ch + gap / 2;
    for (const [k, src] of [[0, rgb], [1, f]]) for (let y = 0; y < SIZE * s; y++) for (let x = 0; x < SIZE * s; x++) for (let c = 0; c < 3; c++) img[((oy + y) * W + ox + k * (SIZE * s + gap) + x) * 3 + c] = src[(((y / s) | 0) * SIZE + ((x / s) | 0)) * 3 + c]; });
  return { W, H, rgb: img };
}
if (process.argv[1] && process.argv[1].endsWith('render.mjs')) {
  const [out, ...rest] = process.argv.slice(2); const seeds = rest.length ? rest.map(Number) : [1, 2, 3, 4, 5, 6];
  const sh = sheet(seeds.map(s => makePortrait(s).px), 3, 2); fs.writeFileSync(out, pngRGB(sh.W, sh.H, sh.rgb));
}
