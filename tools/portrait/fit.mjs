// The fitter (docs/PORTRAIT-GLYPHS.md, sections 4 and 5): for each 8 x 16 cell of a 64 x 64 true-colour target,
// the glyph and the foreground and background colour with the least squared colour error. For a glyph the best
// foreground is the mean of the target over its ink pixels and the best background the mean over its paper
// pixels (closed form), so the cost of a glyph in a cell comes from sums, not a search over colours.
import { buildGlyphSet } from '../lib/glyphset.mjs';
export const CW = 8, CH = 16, COLS = 8, ROWS = 4, NPX = CW * CH;

/** The glyphs a portrait may use from the existing font: text, symbols, blocks, shades, quadrants, sextants, octants, braille, box drawing. Not the game or UI private-use glyphs. */
export function existingGlyphs() {
  const { glyphs } = buildGlyphSet();
  return glyphs.filter(g => g.cp >= 0 && (g.cp < 0xE000 || (g.cp >= 0x1CD00 && g.cp <= 0x1CDE5) || (g.cp >= 0x1FB00 && g.cp <= 0x1FBFF)) && !(g.cp >= 0xE000 && g.cp < 0xF900))
    .map(g => { const ink = []; for (let r = 0; r < CH; r++) for (let c = 0; c < CW; c++) if ((g.rows[r] >> (7 - c)) & 1) ink.push(r * CW + c); return { cp: g.cp, name: g.name, ink: Int16Array.from(ink), n: ink.length }; });
}
/** Pictorial subset: no letters, digits or punctuation, only the shapes made for tone and silhouette. */
export const isPictorial = cp => (cp >= 0x2500 && cp <= 0x25FF) || (cp >= 0x2800 && cp <= 0x28FF) || (cp >= 0x1CD00 && cp <= 0x1CDE5) || (cp >= 0x1FB00 && cp <= 0x1FBFF) || cp === 0x20;

/** The 32 cells of a portrait: Float64Array(128 * 3) each (r, g, b per pixel, row-major in the cell). */
export function cellsOf(rgb, size = 64) {
  const out = [];
  for (let cr = 0; cr < ROWS; cr++) for (let cc = 0; cc < COLS; cc++) { const a = new Float64Array(NPX * 3); for (let r = 0; r < CH; r++) for (let c = 0; c < CW; c++) for (let k = 0; k < 3; k++) a[(r * CW + c) * 3 + k] = rgb[((cr * CH + r) * size + cc * CW + c) * 3 + k]; out.push({ col: cc, row: cr, px: a }); }
  return out;
}
function stats(px) { let s0 = 0, s1 = 0, s2 = 0, sq = 0; for (let i = 0; i < NPX; i++) { const r = px[i * 3], g = px[i * 3 + 1], b = px[i * 3 + 2]; s0 += r; s1 += g; s2 += b; sq += r * r + g * g + b * b; } return { s: [s0, s1, s2], sq }; }
/** Squared error of the best two colours for a given ink mask (indices of ink pixels) in a cell. */
export function maskError(cell, ink, st = cell.st || (cell.st = stats(cell.px))) {
  const n = ink.length; if (n === 0 || n === NPX) return st.sq - (st.s[0] ** 2 + st.s[1] ** 2 + st.s[2] ** 2) / NPX;
  let a0 = 0, a1 = 0, a2 = 0; const px = cell.px; for (let j = 0; j < n; j++) { const i = ink[j] * 3; a0 += px[i]; a1 += px[i + 1]; a2 += px[i + 2]; }
  const b0 = st.s[0] - a0, b1 = st.s[1] - a1, b2 = st.s[2] - a2, m = NPX - n;
  return st.sq - (a0 * a0 + a1 * a1 + a2 * a2) / n - (b0 * b0 + b1 * b1 + b2 * b2) / m;
}
/** Best glyph from `glyphs` for a cell: { g, err (sum of squared error), fg, bg }. */
export function fitCell(cell, glyphs) {
  let best = null, be = Infinity;
  for (const g of glyphs) { const e = maskError(cell, g.ink); if (e < be) { be = e; best = g; } }
  const px = cell.px, n = best.n; let a = [0, 0, 0], b = [0, 0, 0]; const inkSet = new Uint8Array(NPX); for (const i of best.ink) inkSet[i] = 1;
  for (let i = 0; i < NPX; i++) for (let k = 0; k < 3; k++) (inkSet[i] ? a : b)[k] += px[i * 3 + k];
  const fg = a.map(v => Math.round(n ? v / n : 0)), bg = b.map(v => Math.round(NPX - n ? v / (NPX - n) : 0));
  return { g: best, err: Math.max(0, be), fg, bg };
}
/** Root mean squared error per colour channel for a cell error. */
export const rmse = err => Math.sqrt(Math.max(0, err) / (NPX * 3));
/** The best binary partition of a cell (two colours, any mask) by 2-means: { mask: Uint8Array, err }. A lower bound on what any 2-colour glyph could do. */
export function idealMask(cell) {
  const px = cell.px; let lo = 0, hi = 0, lv = Infinity, hv = -Infinity;
  for (let i = 0; i < NPX; i++) { const l = px[i * 3] * 0.3 + px[i * 3 + 1] * 0.59 + px[i * 3 + 2] * 0.11; if (l < lv) { lv = l; lo = i; } if (l > hv) { hv = l; hi = i; } }
  let c0 = [px[lo * 3], px[lo * 3 + 1], px[lo * 3 + 2]], c1 = [px[hi * 3], px[hi * 3 + 1], px[hi * 3 + 2]]; const mask = new Uint8Array(NPX);
  for (let it = 0; it < 10; it++) { const s0 = [0, 0, 0], s1 = [0, 0, 0]; let n0 = 0, n1 = 0;
    for (let i = 0; i < NPX; i++) { const d0 = (px[i * 3] - c0[0]) ** 2 + (px[i * 3 + 1] - c0[1]) ** 2 + (px[i * 3 + 2] - c0[2]) ** 2, d1 = (px[i * 3] - c1[0]) ** 2 + (px[i * 3 + 1] - c1[1]) ** 2 + (px[i * 3 + 2] - c1[2]) ** 2; const m = d1 < d0 ? 1 : 0; mask[i] = m; const s = m ? s1 : s0; for (let k = 0; k < 3; k++) s[k] += px[i * 3 + k]; m ? n1++ : n0++; }
    if (n0) c0 = s0.map(v => v / n0); if (n1) c1 = s1.map(v => v / n1); }
  const ink = []; for (let i = 0; i < NPX; i++) if (mask[i]) ink.push(i);
  return { mask, ink: Int16Array.from(ink), err: maskError(cell, Int16Array.from(ink)) };
}
