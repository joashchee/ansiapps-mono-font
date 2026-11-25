// Assemble the whole glyph set: drawn source + generated geometry + accent composition.
import { loadSourceGlyphs, makeGlyph, emptyRows } from './pixels.mjs';
import { blockGlyphs, brailleGlyphs, boxGlyphs, shapeGlyphs, powerlineGlyphs, legacyGlyphs } from './geom.mjs';
import { composeAccents } from './compose.mjs';
import { uiGlyphs } from './ui.mjs';

export const VERSION = '0.1.0-draft';

export function buildGlyphSet() {
  const byCp = new Map();
  const add = g => { if (byCp.has(g.cp)) throw new Error('duplicate code point U+' + g.cp.toString(16)); byCp.set(g.cp, g); };
  for (const g of loadSourceGlyphs()) add(g);
  add(makeGlyph(0x20, emptyRows(), { source: 'build:space' }));
  add(makeGlyph(0xA0, emptyRows(), { source: 'build:nbsp' }));
  add(makeGlyph(0xAD, byCp.get(0x2D).rows, { source: 'build:shy' }));
  for (const g of [...blockGlyphs(), ...brailleGlyphs(), ...boxGlyphs(), ...shapeGlyphs(), ...powerlineGlyphs(), ...legacyGlyphs()]) add(g);
  // vulgar fractions: small digits (3 x 5) either side of a slash, built from the digit shapes below
  const SD = { 1: ['.#.', '##.', '.#.', '.#.', '###'], 2: ['##.', '..#', '.#.', '#..', '###'], 3: ['##.', '..#', '.#.', '..#', '##.'], 4: ['#.#', '#.#', '###', '..#', '..#'] };
  const frac = (cp, a, b) => { const r = emptyRows(); const put = (d, r0, c0) => SD[d].forEach((s, i) => { for (let c = 0; c < 3; c++) if (s[c] === '#') r[r0 + i] |= 0x80 >> (c0 + c); });
    put(a, 3, 0); put(b, 8, 4); for (let y = 3; y <= 12; y++) r[y] |= 0x80 >> Math.round(6 - (y - 3) * 6 / 9); add(makeGlyph(cp, r, { source: 'build:fractions' })); };
  frac(0xBC, 1, 4); frac(0xBD, 1, 2); frac(0xBE, 3, 4);
  for (const g of uiGlyphs()) add(g);
  const wanted = [];
  for (let cp = 0xC0; cp <= 0xFF; cp++) wanted.push(cp);
  for (let cp = 0x100; cp <= 0x17F; cp++) wanted.push(cp);
  const { glyphs, missing } = composeAccents(byCp, wanted.filter(cp => !byCp.has(cp)));
  for (const g of glyphs) add(g);
  // stroke letters: overlays on drawn bases
  const overlay = (cp, base, px) => { if (byCp.has(cp) || !byCp.get(base)) return; const r = Array.from(byCp.get(base).rows); for (const [y, x] of px) r[y] |= 0x80 >> x; add(makeGlyph(cp, r, { source: 'compose:overlay' })); };
  overlay(0x0111, 0x64, [[4, 4], [4, 5]]);                                   // đ
  overlay(0x0110, 0xD0, []);                                                 // Đ (same shape as Ð)
  overlay(0x0126, 0x48, [[5, 1], [5, 2], [5, 3], [5, 4], [5, 5]]);           // Ħ
  overlay(0x0127, 0x68, [[3, 1], [3, 2], [3, 3]]);                           // ħ
  overlay(0x0141, 0x4C, [[7, 1], [6, 2], [8, 1]]);                           // Ł
  overlay(0x0142, 0x6C, [[9, 2], [7, 4]]);                                   // ł
  overlay(0x0166, 0x54, [[8, 2], [8, 4]]);                                   // Ŧ
  overlay(0x0167, 0x74, [[9, 0], [9, 2]]);                                   // ŧ
  overlay(0x014B, 0x6E, [[13, 6], [14, 1], [14, 2], [14, 3], [14, 4], [14, 5]]); // ŋ
  overlay(0x014A, 0x4E, [[13, 6], [14, 1], [14, 2], [14, 3], [14, 4], [14, 5]]); // Ŋ
  const stillMissing = missing.filter(([cp]) => !byCp.has(cp));
  const notdef = makeGlyph(-1, (() => { const r = emptyRows(); for (let y = 3; y <= 12; y++) r[y] = (y === 3 || y === 12) ? 0b11111100 : 0b10000100; return r; })(), { name: '.notdef', source: 'build:notdef' });
  const list = [...byCp.values()].sort((a, b) => a.cp - b.cp);
  return { glyphs: [notdef, ...list], missing: stillMissing };
}

export const glyphId = g => g.cp < 0 ? '.notdef' : (g.cp <= 0xFFFF ? 'uni' + g.cp.toString(16).toUpperCase().padStart(4, '0') : 'u' + g.cp.toString(16).toUpperCase());
