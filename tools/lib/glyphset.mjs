// Assemble the whole glyph set: drawn source + generated geometry + accent composition.
import { loadSourceGlyphs, makeGlyph, emptyRows, unicodeNames } from './pixels.mjs';
import { blockGlyphs, brailleGlyphs, boxGlyphs, shapeGlyphs, powerlineGlyphs, legacyGlyphs, octantGlyphs } from './geom.mjs';
import { composeAccents, tickLetters, spacingMarks, DIALYTIKA_TONOS, rowStr } from './compose.mjs';
import { uiGlyphs } from './ui.mjs';
import { registryUsedGlyphs } from './registryused.mjs';
import { registryRestGlyphs } from './registryrest.mjs';
import { missingGlyphs, rawCp437Glyphs } from './missing.mjs';
import { eyeParts, tileParts, allNosemouthParts, chinParts, jawParts, cheekParts, cheekEarParts, sideParts, hairParts, hairSideParts } from './portraitparts.mjs';

// Letters that look the same in Latin, Cyrillic and Greek: [copy, source]. Both ends are
// allowed to share a bitmap (tools/check.mjs reads HOMOGLYPH_CPS).
export const HOMOGLYPHS = [
  [0x410, 0x41], [0x412, 0x42], [0x415, 0x45], [0x41A, 0x4B], [0x41C, 0x4D], [0x41D, 0x48], [0x41E, 0x4F], [0x420, 0x50], [0x421, 0x43], [0x422, 0x54], [0x425, 0x58],
  [0x406, 0x49], [0x408, 0x4A], [0x405, 0x53],
  [0x430, 0x61], [0x441, 0x63], [0x435, 0x65], [0x43E, 0x6F], [0x440, 0x70], [0x445, 0x78], [0x443, 0x79], [0x456, 0x69], [0x458, 0x6A], [0x455, 0x73],
  [0x391, 0x41], [0x392, 0x42], [0x395, 0x45], [0x396, 0x5A], [0x397, 0x48], [0x399, 0x49], [0x39A, 0x4B], [0x39C, 0x4D], [0x39D, 0x4E], [0x39F, 0x4F], [0x3A1, 0x50], [0x3A4, 0x54], [0x3A5, 0x59], [0x3A7, 0x58],
  [0x3A0, 0x41F],
  [0x3B9, 0x131], [0x3BA, 0x43A], [0x3BC, 0xB5], [0x3BD, 0x76], [0x3BF, 0x6F], [0x3C1, 0x70], [0x3C7, 0x78],
  [0x201A, 0x2C], [0x2212, 0x2014], [0x2215, 0x2044], [0xF001, 0xFB01], [0xF002, 0xFB02],
  [0x2126, 0x3A9], [0x2206, 0x394], [0x220F, 0x3A0], [0x2211, 0x3A3],
];
HOMOGLYPHS.push([0x387, 0xB7]);
// Phase 2: letters that look the same in another script, and Cyrillic and Latin letters that are another letter's copy
HOMOGLYPHS.push([0x4AE, 0x59], [0x4AF, 0x79], [0x4BA, 0x48], [0x4BB, 0x68], [0x4C0, 0x49], [0x4CF, 0x6C], [0x474, 0x56], [0x475, 0x76],
  [0x3F3, 0x6A], [0x3F2, 0x43], [0x3F9, 0x43], [0x3F4, 0x398], [0x3F5, 0x3B5], [0x3F8, 0x3C1], [0x3FD, 0x3FF],
  [0x251, 0x3B1], [0x263, 0x3B3], [0x25B, 0x3B5], [0x269, 0x3B9]);
export const HOMOGLYPH_CPS = new Set([...HOMOGLYPHS.flat(), 0x138, 0x77, 0x3C9]); // kra is the Cyrillic ka; omega is w

export const VERSION = '0.1.0-draft';

export function buildGlyphSet() {
  const byCp = new Map();
  const add = g => { if (byCp.has(g.cp)) throw new Error('duplicate code point U+' + g.cp.toString(16)); byCp.set(g.cp, g); };
  for (const g of loadSourceGlyphs()) add(g);
  add(makeGlyph(0x20, emptyRows(), { source: 'build:space' }));
  add(makeGlyph(0xA0, emptyRows(), { source: 'build:nbsp' }));
  add(makeGlyph(0xAD, byCp.get(0x2D).rows, { source: 'build:shy' }));
  for (const g of [...blockGlyphs(), ...brailleGlyphs(), ...boxGlyphs(), ...shapeGlyphs(), ...powerlineGlyphs(), ...legacyGlyphs(), ...octantGlyphs()]) add(g);
  // vulgar fractions: small digits (3 x 5) either side of a slash, built from the digit shapes below
  const SD = { 5: ['###', '#..', '##.', '..#', '##.'], 7: ['###', '..#', '.#.', '.#.', '.#.'], 8: ['.#.', '#.#', '.#.', '#.#', '.#.'], 1: ['.#.', '##.', '.#.', '.#.', '###'], 2: ['##.', '..#', '.#.', '#..', '###'], 3: ['##.', '..#', '.#.', '..#', '##.'], 4: ['#.#', '#.#', '###', '..#', '..#'] };
  const frac = (cp, a, b) => { const r = emptyRows(); const put = (d, r0, c0) => SD[d].forEach((s, i) => { for (let c = 0; c < 3; c++) if (s[c] === '#') r[r0 + i] |= 0x80 >> (c0 + c); });
    put(a, 3, 0); put(b, 8, 4); for (let y = 3; y <= 12; y++) r[y] |= 0x80 >> Math.round(6 - (y - 3) * 6 / 9); add(makeGlyph(cp, r, { source: 'build:fractions' })); };
  frac(0x215B, 1, 8); frac(0x215C, 3, 8); frac(0x215D, 5, 8); frac(0x215E, 7, 8); frac(0xBC, 1, 4); frac(0xBD, 1, 2); frac(0xBE, 3, 4);
  for (const g of uiGlyphs()) add(g);
  for (const g of registryUsedGlyphs()) add(g);
  for (const g of registryRestGlyphs(byCp)) add(g);
  for (const g of missingGlyphs(byCp)) add(g);
  const eyes = eyeParts(); for (const g of eyes.glyphs) add(g);
  for (const g of tileParts()) add(g);
  for (const g of allNosemouthParts()) add(g);
  for (const g of chinParts()) add(g);
  for (const g of jawParts()) add(g);
  const aliases = [...eyes.aliases];
  for (const set of [cheekParts, cheekEarParts, sideParts, hairParts, hairSideParts]) { const r = set([...byCp.values()]); for (const g of r.glyphs) add(g); aliases.push(...r.aliases); }
  for (const [cp, src] of HOMOGLYPHS) if (!byCp.has(cp) && byCp.get(src)) add(makeGlyph(cp, byCp.get(src).rows, { source: 'build:homoglyph', name: cp === 0xF001 ? 'WGL4 FI LIGATURE' : cp === 0xF002 ? 'WGL4 FL LIGATURE' : undefined }));
  // dotless j, and letters that do not fit a composition (drawn here from the brief)
  { const j = byCp.get(0x6A); if (j && !byCp.has(0x237)) { const r = Array.from(j.rows); for (let y = 0; y < 5; y++) r[y] = 0; add(makeGlyph(0x237, r, { source: 'compose:dotless' })); } }
  const art = (cp, top, rows, source = 'build:ligatures') => { const r = emptyRows(); rows.forEach((s, i) => { r[top + i] = rowStr(s); }); add(makeGlyph(cp, r, { source })); };
  art(0x133, 3, ['..#..#.', '.......', '..#..#.', '..#..#.', '..#..#.', '..#..#.', '..#..#.', '..#..#.', '..#..#.', '.....#.', '....#..']);                    // ĳ
  art(0x132, 3, ['..#..#.', '..#..#.', '..#..#.', '..#..#.', '..#..#.', '..#..#.', '..#..#.', '..#..#.', '..#..#.', '..#.##.']);                    // Ĳ
  art(0x17F, 2, ['...###.', '..#....', '..#....', '..#....', '..#....', '..#....', '..#....', '..#....', '..#....', '..#....', '..#....']);                   // ſ
  art(0x149, 3, ['#......', '#......', '..#.##.', '..##..#', '..#...#', '..#...#', '..#...#', '..#...#', '..#...#', '..#...#']);                           // ŉ
  { const l = byCp.get(0x6C), L = byCp.get(0x4C);
    if (l) { const r = Array.from(l.rows); for (const y of [8, 9]) r[y] |= 0b00000110; add(makeGlyph(0x140, r, { source: 'compose:overlay' })); }
    if (L) { const r = Array.from(L.rows); for (const y of [7, 8]) r[y] |= 0b00000110; add(makeGlyph(0x13F, r, { source: 'compose:overlay' })); } }
  { const i = byCp.get(0x131), u = byCp.get(0x3C5);
    for (const [cp, b] of [[0x390, i], [0x3B0, u]]) if (b) { const r = Array.from(b.rows); DIALYTIKA_TONOS.forEach((s, k) => { r[2 + k] |= rowStr(s); }); add(makeGlyph(cp, r, { source: 'compose' })); } }
  for (const g of spacingMarks()) if (!byCp.has(g.cp)) add(g);
  for (const g of tickLetters(byCp)) if (!byCp.has(g.cp)) add(g);
  const wanted = [];
  for (let cp = 0xC0; cp <= 0xFF; cp++) wanted.push(cp);
  for (let cp = 0x100; cp <= 0x17F; cp++) wanted.push(cp);
  for (let cp = 0x1FA; cp <= 0x1FF; cp++) wanted.push(cp);
  for (let cp = 0x384; cp <= 0x3CE; cp++) wanted.push(cp);
  for (let cp = 0x400; cp <= 0x4FF; cp++) wanted.push(cp);
  for (let cp = 0x180; cp <= 0x24F; cp++) wanted.push(cp);
  for (let cp = 0x1E00; cp <= 0x1EFF; cp++) wanted.push(cp);
  for (const cp of [0x1E80, 0x1E81, 0x1E82, 0x1E83, 0x1E84, 0x1E85, 0x1EF2, 0x1EF3]) wanted.push(cp);
  const { glyphs, missing } = composeAccents(byCp, [...new Set(wanted)].filter(cp => !byCp.has(cp) && unicodeNames()[cp.toString(16).toUpperCase().padStart(4, '0')]));
  for (const g of glyphs) add(g);
  // stroke letters: overlays on drawn bases
  const overlay = (cp, base, px) => { if (byCp.has(cp) || !byCp.get(base)) return; const r = Array.from(byCp.get(base).rows); for (const [y, x] of px) r[y] |= 0x80 >> x; add(makeGlyph(cp, r, { source: 'compose:overlay' })); };
  overlay(0x0111, 0x64, [[4, 4], [4, 5]]);                                   // đ
  overlay(0x0110, 0xD0, []);                                                 // Đ (same shape as Ð)
  overlay(0x20A3, 0x46, [[10, 0], [10, 1], [10, 2], [10, 3]]);                // ₣
  overlay(0x20A4, 0x4C, [[7, 0], [7, 1], [7, 2], [7, 3]]);                    // ₤
  overlay(0x0126, 0x48, [[5, 1], [5, 2], [5, 3], [5, 4], [5, 5]]);           // Ħ
  overlay(0x0127, 0x68, [[3, 1], [3, 2], [3, 3]]);                           // ħ
  overlay(0x0141, 0x4C, [[7, 1], [6, 2], [8, 1]]);                           // Ł
  overlay(0x0142, 0x6C, [[9, 2], [7, 4]]);                                   // ł
  overlay(0x0166, 0x54, [[8, 2], [8, 4]]);                                   // Ŧ
  overlay(0x0167, 0x74, [[9, 0], [9, 2]]);                                   // ŧ
  overlay(0x014B, 0x6E, [[13, 6], [14, 1], [14, 2], [14, 3], [14, 4], [14, 5]]); // ŋ
  overlay(0x014A, 0x4E, [[13, 6], [14, 1], [14, 2], [14, 3], [14, 4], [14, 5]]); // Ŋ
  // Phase 2: tails, bars, and turned or mirrored letters (rows are mirrored left to right within the cell, or rotated half a turn)
  const rev8 = v => { let r = 0; for (let i = 0; i < 8; i++) if (v & (1 << i)) r |= 0x80 >> i; return r; };
  const turn = (cp, base, sum, rot, shl = 0) => { if (byCp.has(cp) || !byCp.get(base)) return; const src = byCp.get(base).rows; const r = emptyRows(); for (let y = 0; y < 16; y++) { const t = rot ? sum - y : y; if (t >= 0 && t < 16) r[t] = (rev8(src[y]) << shl) & 0xFF; } add(makeGlyph(cp, r, { source: 'compose:turn' })); };
  turn(0x259, 0x65, 17, true);    // ə turned e
  turn(0x18F, 0x45, 15, true);    // Ə turned E
  turn(0x250, 0x61, 17, true);    // ɐ turned a
  turn(0x28C, 0x76, 17, true);    // ʌ turned v
  turn(0x254, 0x63, 0, false);    // ɔ open o: c mirrored
  turn(0x186, 0x43, 0, false);    // Ɔ open O: C mirrored
  turn(0x190, 0x33, 0, false, 1);    // Ɛ open E: 3 mirrored
  const tail = [[13, 6], [14, 6], [14, 5]];
  for (const [cp, base] of [[0x49A, 0x41A], [0x49B, 0x43A], [0x4A2, 0x41D], [0x4A3, 0x43D], [0x496, 0x416], [0x497, 0x436], [0x4B2, 0x425], [0x4B3, 0x445], [0x4B6, 0x427], [0x4B7, 0x447]]) overlay(cp, base, tail);
  overlay(0x492, 0x413, [[7, 0], [7, 2]]);                     // Ғ
  overlay(0x493, 0x433, [[8, 0], [8, 2]]);                     // ғ
  overlay(0x4E8, 0x41E, [[7, 2], [7, 3], [7, 4], [7, 5], [8, 2], [8, 3], [8, 4], [8, 5]]);   // Ө
  overlay(0x4E9, 0x43E, [[8, 2], [8, 3], [8, 4], [8, 5]]);     // ө
  overlay(0x4D8, 0x18F, []); overlay(0x4D9, 0x259, []);        // Ә ә (the same letters as Ə ə)
  overlay(0x472, 0x4E8, []); overlay(0x473, 0x4E9, []);        // Ѳ ѳ
  overlay(0x4B0, 0x4AE, [[8, 2], [8, 3], [8, 4]]);             // Ұ
  overlay(0x4B1, 0x4AF, [[9, 2], [9, 3], [9, 4]]);             // ұ
  for (const g of rawCp437Glyphs(byCp)) if (!byCp.has(g.cp)) add(g);
  const stillMissing = missing.filter(([cp]) => !byCp.has(cp));
  const notdef = makeGlyph(-1, (() => { const r = emptyRows(); for (let y = 3; y <= 12; y++) r[y] = (y === 3 || y === 12) ? 0b11111100 : 0b10000100; return r; })(), { name: '.notdef', source: 'build:notdef' });
  const list = [...byCp.values()].sort((a, b) => a.cp - b.cp);
  return { glyphs: [notdef, ...list], missing: stillMissing, aliases };
}

export const glyphId = g => g.cp < 0 ? '.notdef' : (g.cp <= 0xFFFF ? 'uni' + g.cp.toString(16).toUpperCase().padStart(4, '0') : 'u' + g.cp.toString(16).toUpperCase());
