// The 519 code points R3i6nos Mono had and this font did not (docs/MISSING-519.md). Every shape is drawn here from the
// design brief and the Unicode character name: small art tables and code that builds shapes from this font's own
// glyphs. Nothing is read from, traced from or matched to any other font (CLAUDE.md, rule one).
import { makeGlyph, emptyRows, loadJSON, W } from './pixels.mjs';
import { rowStr } from './compose.mjs';

const SRC = 'build:missing519';
const set = (r, y, x) => { if (y >= 0 && y < 16 && x >= 0 && x < 8) r[y] |= 0x80 >> x; };
const clr = (r, y, x) => { if (y >= 0 && y < 16 && x >= 0 && x < 8) r[y] &= ~(0x80 >> x) & 0xFF; };
const get = (r, y, x) => (y >= 0 && y < 16 && x >= 0 && x < 8) ? (r[y] >> (7 - x)) & 1 : 0;
/** Draw art (rows of # and .) with its top-left at (y0, x0). A space is transparent. */
const put = (r, y0, x0, art) => art.forEach((s, i) => { for (let c = 0; c < s.length; c++) if (s[c] === '#') set(r, y0 + i, x0 + c); else if (s[c] === '.' && s[c] !== ' ') { /* leave */ } });
const erase = (r, y0, x0, art) => art.forEach((s, i) => { for (let c = 0; c < s.length; c++) if (s[c] === '#') clr(r, y0 + i, x0 + c); });
const fromArt = (top, art) => { const r = emptyRows(); art.forEach((s, i) => { r[top + i] = rowStr(s); }); return r; };
const rect = (r, y0, y1, x0, x1) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) set(r, y, x); };
const flipH = r => r.map(v => { let o = 0; for (let c = 0; c < 7; c++) if (v & (0x80 >> c)) o |= 0x80 >> (6 - c); return o; });
const flipV = r => { const o = emptyRows(); for (let y = 0; y < 16; y++) o[y] = r[15 - y]; return o; };
/** One pixel outline of a filled shape: ink with a non-ink 4-neighbour. */
const outline = r => { const o = emptyRows(); for (let y = 0; y < 16; y++) for (let x = 0; x < 8; x++) if (get(r, y, x) && !(get(r, y - 1, x) && get(r, y + 1, x) && get(r, y, x - 1) && get(r, y, x + 1))) set(o, y, x); return o; };
const mask = (r, f) => { const o = emptyRows(); for (let y = 0; y < 16; y++) for (let x = 0; x < 8; x++) if (get(r, y, x) && f(y, x)) set(o, y, x); return o; };
const union = (...a) => { const o = emptyRows(); for (const r of a) for (let y = 0; y < 16; y++) o[y] |= r[y]; return o; };

// ---- small letters and digits, 3 x 5 -----------------------------------------------------------------------------
const D = {
  0: ['###', '#.#', '#.#', '#.#', '###'], 1: ['.#.', '##.', '.#.', '.#.', '###'], 2: ['##.', '..#', '.#.', '#..', '###'], 3: ['##.', '..#', '.#.', '..#', '##.'],
  4: ['#.#', '#.#', '###', '..#', '..#'], 5: ['###', '#..', '##.', '..#', '##.'], 6: ['.##', '#..', '###', '#.#', '###'], 7: ['###', '..#', '.#.', '.#.', '.#.'],
  8: ['###', '#.#', '###', '#.#', '###'], 9: ['###', '#.#', '###', '..#', '##.'],
  '+': ['...', '.#.', '###', '.#.', '...'], '-': ['...', '...', '###', '...', '...'], '=': ['...', '###', '...', '###', '...'],
  '(': ['.#.', '#..', '#..', '#..', '.#.'], ')': ['.#.', '..#', '..#', '..#', '.#.'],
};
const L = {
  A: ['.#.', '#.#', '###', '#.#', '#.#'], B: ['##.', '#.#', '##.', '#.#', '##.'], C: ['.##', '#..', '#..', '#..', '.##'], D: ['##.', '#.#', '#.#', '#.#', '##.'],
  E: ['###', '#..', '##.', '#..', '###'], F: ['###', '#..', '##.', '#..', '#..'], G: ['.##', '#..', '#.#', '#.#', '.##'], H: ['#.#', '#.#', '###', '#.#', '#.#'],
  I: ['###', '.#.', '.#.', '.#.', '###'], J: ['..#', '..#', '..#', '#.#', '.#.'], K: ['#.#', '#.#', '##.', '#.#', '#.#'], L: ['#..', '#..', '#..', '#..', '###'],
  M: ['#.#', '###', '###', '#.#', '#.#'], N: ['##.', '#.#', '#.#', '#.#', '#.#'], O: ['.#.', '#.#', '#.#', '#.#', '.#.'], P: ['##.', '#.#', '##.', '#..', '#..'],
  Q: ['.#.', '#.#', '#.#', '##.', '.##'], R: ['##.', '#.#', '##.', '#.#', '#.#'], S: ['.##', '#..', '.#.', '..#', '##.'], T: ['###', '.#.', '.#.', '.#.', '.#.'],
  U: ['#.#', '#.#', '#.#', '#.#', '###'], V: ['#.#', '#.#', '#.#', '#.#', '.#.'], W: ['#.#', '#.#', '###', '###', '#.#'], X: ['#.#', '#.#', '.#.', '#.#', '#.#'],
  Y: ['#.#', '#.#', '.#.', '.#.', '.#.'], Z: ['###', '..#', '.#.', '#..', '###'],
};

const NAMES = {
  0x0: 'NULL',
  0xE0A3: 'POWERLINE COLUMN NUMBER',
  0xE0B8: 'POWERLINE LOWER LEFT TRIANGLE',
  0xE0B9: 'POWERLINE LOWER LEFT OUTLINE',
  0xE0BA: 'POWERLINE LOWER RIGHT TRIANGLE',
  0xE0BB: 'POWERLINE LOWER RIGHT OUTLINE',
  0xE0BC: 'POWERLINE UPPER LEFT TRIANGLE',
  0xE0BD: 'POWERLINE UPPER LEFT OUTLINE',
  0xE0BE: 'POWERLINE UPPER RIGHT TRIANGLE',
  0xE0BF: 'POWERLINE UPPER RIGHT OUTLINE',
  0x1D100: 'MUSICAL SYMBOL SINGLE BARLINE',
  0x1D101: 'MUSICAL SYMBOL DOUBLE BARLINE',
  0x1D102: 'MUSICAL SYMBOL FINAL BARLINE',
  0x1D103: 'MUSICAL SYMBOL REVERSE FINAL BARLINE',
  0x1D104: 'MUSICAL SYMBOL DASHED BARLINE',
  0x1D105: 'MUSICAL SYMBOL SHORT BARLINE',
  0x1D106: 'MUSICAL SYMBOL LEFT REPEAT SIGN',
  0x1D107: 'MUSICAL SYMBOL RIGHT REPEAT SIGN',
  0x1D10B: 'MUSICAL SYMBOL SEGNO',
  0x1D10C: 'MUSICAL SYMBOL CODA',
  0x1D110: 'MUSICAL SYMBOL FERMATA',
  0x1D112: 'MUSICAL SYMBOL FERMATA BELOW',
  0x1D11E: 'MUSICAL SYMBOL G CLEF',
  0x1D121: 'MUSICAL SYMBOL C CLEF',
  0x1D122: 'MUSICAL SYMBOL F CLEF',
  0x1D12A: 'MUSICAL SYMBOL DOUBLE SHARP',
  0x1D12B: 'MUSICAL SYMBOL DOUBLE FLAT',
  0x1D13B: 'MUSICAL SYMBOL WHOLE REST',
  0x1D13C: 'MUSICAL SYMBOL HALF REST',
  0x1D13D: 'MUSICAL SYMBOL QUARTER REST',
  0x1D13E: 'MUSICAL SYMBOL EIGHTH REST',
  0x1D13F: 'MUSICAL SYMBOL SIXTEENTH REST',
  0x1D15D: 'MUSICAL SYMBOL WHOLE NOTE',
  0x1D15E: 'MUSICAL SYMBOL HALF NOTE',
  0x1D15F: 'MUSICAL SYMBOL QUARTER NOTE',
  0x1D160: 'MUSICAL SYMBOL EIGHTH NOTE',
  0x1D161: 'MUSICAL SYMBOL SIXTEENTH NOTE'
};
export function missingGlyphs(byCp) {
  const out = [];
  const have = cp => byCp.has(cp) || out.some(g => g.cp === cp);
  const add = (cp, rows, extra = {}) => { if (byCp.has(cp)) return; const i = out.findIndex(g => g.cp === cp); const g = makeGlyph(cp, rows, { source: SRC, name: NAMES[cp], ...extra }); if (i >= 0) out[i] = g; else out.push(g); }; // a later call for the same code point replaces the earlier draft
  const art = (cp, top, a, extra) => add(cp, fromArt(top, a), extra);
  const base = cp => { const g = byCp.get(cp) || out.find(x => x.cp === cp); if (!g) throw new Error('missing base U+' + cp.toString(16)); return Array.from(g.rows); };

  // NUL, and the hyphens and leader
  add(0x0, emptyRows());
  add(0x2010, base(0x2D)); add(0x2011, base(0x2D));
  art(0x2024, 11, ['.......', '..##...'].slice(1).map(s => s)); // one dot leader: a full stop

  // ---- superscripts (3 x 5 at rows 3-7) and subscripts (rows 10-14), columns 2-4 -----------------------------------
  const sup = { 0x2070: '0', 0x2074: '4', 0x2075: '5', 0x2076: '6', 0x2077: '7', 0x2078: '8', 0x2079: '9', 0x207A: '+', 0x207B: '-', 0x207D: '(', 0x207E: ')' };
  for (const [cp, k] of Object.entries(sup)) { const r = emptyRows(); put(r, 3, 2, D[k]); add(+cp, r); }
  const sub = { 0x2080: '0', 0x2081: '1', 0x2082: '2', 0x2083: '3', 0x2084: '4', 0x2085: '5', 0x2086: '6', 0x2087: '7', 0x2088: '8', 0x2089: '9', 0x208A: '+', 0x208B: '-', 0x208D: '(', 0x208E: ')' };
  for (const [cp, k] of Object.entries(sub)) { const r = emptyRows(); put(r, 9, 2, D[k]); add(+cp, r); }

  // ---- arrows ------------------------------------------------------------------------------------------------------
  const hook = fromArt(5, ['.....##', '.#....#', '#.....#', '#######', '#......', '.#.....']);
  add(0x21A9, hook); add(0x21AA, flipH(hook));
  const turnR = fromArt(3, ['..###..', '.#...#.', '#.....#', '#.....#', '#....##', '#.....#', '.#...#.', '..###..'].map((s, i) => s));
  // clockwise and anticlockwise open circle arrows: a ring open at the top, an arrow head at one end
  const cw = fromArt(4, ['..##.#.', '.#..###', '#....#.', '#......', '#......', '.#...#.', '..###..']);
  add(0x21BB, cw); add(0x21BA, flipH(cw));
  art(0x21D5, 3, ['...#...', '..###..', '.#.#.#.', '...#...', '...#...', '...#...', '...#...', '...#...', '.#.#.#.', '..###..', '...#...'].map((s, i) => s)); // placeholder replaced below
  // double-headed double arrow: two lines with a head each end
  art(0x21D5, 3, ['...#...', '..###..', '.#.#.#.', '..#.#..', '..#.#..', '..#.#..', '..#.#..', '..#.#..', '.#.#.#.', '..###..', '...#...'].slice(0, 11));
  // white arrows (outlines): left, up, right, down
  const wr = fromArt(4, ['....#..', '.....#.', '#######', '#.....#', '#######', '.....#.', '....#..'].map(s => s));
  add(0x21E8, wr); add(0x21E6, flipH(wr));
  const wu = fromArt(3, ['...#...', '..#.#..', '.#...#.', '###.###', '..#.#..', '..#.#..', '..#.#..', '..#.#..', '..###..']);
  add(0x21E7, wu); add(0x21E9, flipV(wu));

  // ---- mathematical ------------------------------------------------------------------------------------------------
  art(0x2207, 4, ['#######', '.#...#.', '.#...#.', '..#.#..', '..#.#..', '...#...', '...#...'].map(s => s)); // nabla: white down triangle
  art(0x2262, 5, ['.....#.', '#######', '....#..', '#######', '...#...', '#######', '..#....']);  // not identical to: three bars, one slash
  art(0x22A2, 4, ['#......', '#......', '#......', '#######', '#......', '#......', '#......'].map(s => s)); // right tack
  art(0x22EE, 4, ['...#...', '.......', '.......', '...#...', '.......', '.......', '...#...']);
  art(0x22EF, 8, ['.......', '#.#.#.#'].slice(1));

  // ---- technical: keyboard, media ------------------------------------------------------------------------------------
  art(0x2303, 4, ['...#...', '..#.#..', '.#...#.']);                                             // up arrowhead: control
  art(0x2315, 4, ['..###..', '.#...#.', '.#...#.', '.#...#.', '..###..', '....#..', '.....#.'].map(s => s)); // telephone recorder: magnifier-like search sign
  art(0x2318, 3, ['##...##', '#.#.#.#', '.#####.', '..#.#..', '.#####.', '#.#.#.#', '##...##'].map(s => s)); // place of interest sign (command)
  art(0x2325, 4, ['##..###', '..#.#..', '..#.#..', '.#..#..', '#...###'].map(s => s)); // option
  { const e = fromArt(4, ['..#####', '.#.....', '#..#.#.', '#...#..', '#..#.#.', '.#.....', '..#####'.slice(0)]); /* point on the left */ }
  { const e = fromArt(4, ['..#####', '.#....#', '#.#..#.', '#..##..', '#.#..#.', '.#....#', '..#####']); add(0x232B, e); add(0x2326, flipH(e)); }
  art(0x2328, 4, ['#######', '#.#.#.#', '#######', '#.#.#.#', '#.###.#', '#######'].map(s => s)); // keyboard
  art(0x23CE, 5, ['.....#.', '.....#.', '.....#.', '.#...#.', '##...#.', '#######'].slice(0, 6)); // return symbol
  art(0x23CF, 5, ['...#...', '..###..', '.#####.', '.......', '#######', '#######']);               // eject

  // media: fast forward, rewind, next, previous, play/pause, stopwatch, hourglass, then the triangles and bars
  const trR = (h, w) => { const r = emptyRows(); const top = 8 - (h >> 1) ; for (let i = 0; i < h; i++) { const k = Math.min(i, h - 1 - i); const ww = Math.max(1, Math.round((k + 1) * w / ((h + 1) >> 1))); for (let c = 0; c < ww; c++) set(r, top + i, c); } return r; };
  const shift = (r, dx) => r.map(v => dx >= 0 ? (v >> dx) : (v << -dx) & 0xFF);
  const tri = trR(9, 4);               // a right triangle, 9 rows, 4 wide
  add(0x23E9, union(tri, shift(tri, 3)));                   // fast forward
  add(0x23EA, flipH(union(tri, shift(tri, 3))));           // rewind
  { const nx = union(shift(tri, 0), fromArt(4, Array(9).fill('.....#.'))); add(0x23ED, nx); add(0x23EE, flipH(nx)); }


  { const r = emptyRows(); const t5 = trR(9, 4); for (let y = 0; y < 16; y++) r[y] = t5[y]; rect(r, 4, 12, 5, 5); rect(r, 4, 12, 6, 6); add(0x23EF, r); } // play and pause
  art(0x23F1, 3, ['.#####.', '...#...', '.#####.', '#..#..#', '#..##.#', '#.....#', '.#####.'].map(s => s)); // stopwatch
  art(0x23F3, 3, ['#######', '.#####.', '..###..', '...#...', '..#.#..', '.#...#.', '.#####.', '#######'].map(s => s)); // hourglass with flowing sand
  // geometric media: black right-pointing double triangle is above; these are the single triangles and the bars
  { const r = trR(11, 5); add(0x23F5, r); add(0x23F4, flipH(r)); }
  { const r = emptyRows(); for (let i = 0; i < 6; i++) { const w = 1 + 2 * Math.min(i, 5 - i) * 0 ; } 
    const up = fromArt(4, ['...#...', '..###..', '.#####.', '#######'].map(s => s)); add(0x23F6, up); add(0x23F7, flipV(fromArt(11, ['...#...', '..###..', '.#####.', '#######'].map(s => s)))); }
  add(0x23F8, (() => { const r = emptyRows(); rect(r, 4, 12, 1, 2); rect(r, 4, 12, 4, 5); return r; })());          // pause
  add(0x23F9, (() => { const r = emptyRows(); rect(r, 4, 12, 0, 5); return r; })());                                   // stop
  add(0x23FA, (() => { const r = emptyRows(); put(r, 4, 0, ['..###..', '.#####.', '#######', '#######', '#######', '.#####.', '..###..']); return r; })()); // record

  // ---- control pictures U+2400-2421 and the open box ---------------------------------------------------------------
  const ctl = ['NUL', 'SOH', 'STX', 'ETX', 'EOT', 'ENQ', 'ACK', 'BEL', 'BS', 'HT', 'LF', 'VT', 'FF', 'CR', 'SO', 'SI', 'DLE', 'DC1', 'DC2', 'DC3', 'DC4', 'NAK', 'SYN', 'ETB', 'CAN', 'EM', 'SUB', 'ESC', 'FS', 'GS', 'RS', 'US', 'SP', 'DEL'];
  ctl.forEach((n, i) => {
    const r = emptyRows();
    const first = n.length === 2 ? n : n.slice(0, 2);
    const y = n.length === 2 ? 5 : 2;
    put(r, y, 0, L[first[0]]); put(r, y, 4, L[first[1]]);
    if (n.length === 3) { const ch = n[2]; put(r, 9, 2, D[ch] || L[ch]); }
    add(0x2400 + i, r);
  });
  art(0x2423, 9, ['#.....#', '#.....#', '#######']);   // open box

  // ---- enclosed alphanumerics: a tall ring (rows 1-14) with the number inside -------------------------------------
  const ring = ['..###..', '.#...#.', '#.....#', '#.....#', '#.....#', '#.....#', '#.....#', '#.....#', '#.....#', '#.....#', '#.....#', '#.....#', '.#...#.', '..###..'];
  const ringR = fromArt(1, ring);
  const discArt = ['..###..', '.#####.', '#######', '#######', '#######', '#######', '#######', '#######', '#######', '#######', '#######', '#######', '.#####.', '..###..'];
  const num = (n, filled) => {
    const r = filled ? fromArt(1, discArt) : Array.from(ringR);
    const digs = String(n).split('');
    const pen = filled ? erase : put;
    if (digs.length === 1) pen(r, 5, 2, D[digs[0]]);
    else { pen(r, 3, 2, D[digs[0]]); pen(r, 9, 2, D[digs[1]]); }
    return r;
  };
  add(0x24EA, num(0, false));
  for (let n = 1; n <= 20; n++) add(0x245F + n, num(n, false));
  for (let n = 1; n <= 10; n++) add(0x2775 + n, num(n, true));

  // ---- geometric shapes ------------------------------------------------------------------------------------------
  const sq = byCp.get(0x25A1) ? Array.from(byCp.get(0x25A1).rows) : null;
  add(0x25A2, (() => { const r = fromArt(4, ['.#####.', '#.....#', '#.....#', '#.....#', '#.....#', '#.....#', '#.....#', '.#####.']); return r; })());
  add(0x25AE, fromArt(3, ['.#####.'.replace(/\./g, '#').slice(0, 0) + '.####..', '.####..', '.####..', '.####..', '.####..', '.####..', '.####..', '.####..', '.####..', '.####..']));
  add(0x25AF, fromArt(3, ['.####..', '.#..#..', '.#..#..', '.#..#..', '.#..#..', '.#..#..', '.#..#..', '.#..#..', '.#..#..', '.####..']));
  add(0x25B0, fromArt(7, ['..#####', '.#####.', '#####..'].map(s => s)));
  add(0x25B1, fromArt(7, ['..#####', '.#...#.', '#####..'].map(s => s)));
  // triangles from the black ones already drawn: up, down, and the right and left ones built here
  const up = base(0x25B2), dn = base(0x25BC);
  add(0x25B3, outline(up)); add(0x25BD, outline(dn));
  const sUp = fromArt(6, ['...#...', '..###..', '.#####.']), sDn = flipV(fromArt(9, ['...#...', '..###..', '.#####.']));
  add(0x25B4, sUp); add(0x25B5, outline(sUp)); add(0x25BE, sDn); add(0x25BF, outline(sDn));
  const right = trR(11, 6), left = flipH(shift(trR(11, 6), 1));
  add(0x25B6, right); add(0x25B7, outline(right)); add(0x25C0, left); add(0x25C1, outline(left));
  const sR = fromArt(6, ['.#.....', '.##....', '.###...', '.##....', '.#.....'].map(s => s));
  const sRr = shift(trR(5, 3), 0);
  add(0x25B8, sRr); add(0x25B9, outline(sRr)); add(0x25C2, flipH(shift(sRr, 3))); add(0x25C3, outline(flipH(shift(sRr, 3))));
  // diamonds and circles
  const dia = base(0x25C6), ringC = base(0x25CB), disc = base(0x25CF);
  add(0x25C7, outline(dia));
  add(0x25C8, union(outline(dia), fromArt(7, ['...#...', '..###..', '...#...'])));
  add(0x25C9, union(ringC, fromArt(7, ['..###..', '..###..'])));
  add(0x25CE, union(ringC, fromArt(7, ['...#...', '...#...'])));
  add(0x25CD, union(ringC, fromArt(6, ['..#.#..', '..#.#..', '..#.#..', '..#.#..', '..#.#..']).map(v => v) .map((v, i) => v), fromArt(6, ['...#...', '...#...', '...#...', '...#...', '...#...'])));
  add(0x25CC, (() => { const r = emptyRows(); for (let y = 0; y < 16; y++) for (let x = 0; x < 8; x++) if (get(ringC, y, x) && (x + y) % 2 === 0) set(r, y, x); return r; })());
  add(0x25D0, union(ringC, mask(disc, (y, x) => x <= 3)));
  add(0x25D1, union(ringC, mask(disc, (y, x) => x >= 3)));
  add(0x25D2, union(ringC, mask(disc, (y, x) => y >= 8)));
  add(0x25D3, union(ringC, mask(disc, (y, x) => y <= 7)));
  add(0x25D6, mask(disc, (y, x) => x <= 3));
  add(0x25D7, mask(disc, (y, x) => x >= 3));
  add(0x25DC, mask(ringC, (y, x) => y <= 7 && x <= 3)); add(0x25DD, mask(ringC, (y, x) => y <= 7 && x >= 3));
  add(0x25DE, mask(ringC, (y, x) => y >= 8 && x >= 3)); add(0x25DF, mask(ringC, (y, x) => y >= 8 && x <= 3));
  const rt = n => { const r = emptyRows(); for (let i = 0; i < n; i++) for (let c = 0; c <= i; c++) set(r, 5 + i, 6 - c); return r; };
  const lr = rt(7);
  add(0x25E2, lr); add(0x25E3, flipH(lr)); add(0x25E5, flipV(shift(flipV(lr), 0)).map((v, i, a) => v)); // placeholder, set below
  { const r = emptyRows(); for (let i = 0; i < 7; i++) for (let c = 0; c <= i; c++) set(r, 11 - i, 6 - c); add(0x25E5, r); add(0x25E4, flipH(r)); }
  add(0x25EF, fromArt(3, ['..###..', '.#...#.', '#.....#', '#.....#', '#.....#', '#.....#', '#.....#', '#.....#', '#.....#', '.#...#.', '..###..'].slice(0, 10)));
  add(0x25FB, fromArt(5, ['#####..', '#...#..', '#...#..', '#...#..', '#####..'].map(s => '.' + s.slice(0, 6))));
  add(0x25FC, fromArt(5, ['######.', '######.', '######.', '######.', '######.'].map(s => s)));
  add(0x25FD, fromArt(6, ['.###...', '.#.#...', '.#.#...', '.###...'].map(s => s)));
  add(0x25FE, fromArt(6, ['.###...', '.###...', '.###...', '.###...'].map(s => s)));
  add(0x2B1B, fromArt(2, Array(12).fill('#######')));
  add(0x2B1C, fromArt(2, ['#######', ...Array(10).fill('#.....#'), '#######']));
  // the black circled digits' eighth sign
  // ---- miscellaneous symbols --------------------------------------------------------------------------------------
  art(0x2600, 3, ['...#...', '.#.#.#.', '..###..', '##.#.##', '..###..', '.#.#.#.', '...#...'].map(s => s));
  art(0x2601, 4, ['...##..', '..####.', '.#######'.slice(0,7), '#######', '#######', '.#####.']);
  art(0x2605, 3, ['...#...', '...#...', '..###..', '#######', '.#####.', '..###..', '.##.##.', '.#...#.']);
  art(0x2606, 3, ['...#...', '...#...', '..#.#..', '###.###', '.#...#.', '..#.#..', '.#.#.#.', '.#...#.']);
  art(0x2610, 4, ['#######', '#.....#', '#.....#', '#.....#', '#.....#', '#.....#', '#.....#', '#######']);
  art(0x2611, 4, ['#######', '#....##', '#...#.#', '#...#.#', '##.#..#', '#.#...#', '#.....#', '#######'].map(s => s));
  art(0x2612, 4, ['#######', '##...##', '#.#.#.#', '#..#..#', '#.#.#.#', '##...##', '#.....#', '#######'].map(s => s));
  art(0x2630, 4, ['#######', '.......', '#######', '.......', '#######'].map(s => s)); // three solid lines with room
  art(0x263E, 3, ['.####..', '#.#....', '#..#...', '#..#...', '#..#...', '#.#....', '.####..'].map(s => s)); // last quarter moon
  art(0x2661, 5, ['.##.##.', '#..#..#', '#.....#', '#.....#', '.#...#.', '..#.#..', '...#...']);
  { const r = emptyRows(); rect(r, 3, 10, 4, 4); put(r, 9, 1, ['.###', '####', '####', '.##.'].map(x => x).slice(0, 4)); add(0x2669, r); }
  art(0x266C, 3, ['..#####', '..#...#', '..#...#', '..#...#', '..#...#', '###..##', '###..##'].map(s => s));
  art(0x266D, 3, ['.#.....', '.#.....', '.#.....', '.####..', '.#...#.', '.#...#.', '.####..', '.#.....'].map(s => s)); // flat
  art(0x266E, 3, ['.#.....', '.#.....', '.###...', '.#..#..', '.#..#..', '..###..', '...#...', '...#...'].slice(0, 8)); // natural
  art(0x266F, 3, ['..#.#..', '..#.#..', '#######', '..#.#..', '..#.#..', '#######', '..#.#..', '..#.#..'].map(s => s)); // sharp
  art(0x2690, 3, ['#......', '#####..', '#...##.', '#.....#', '#......', '#......', '#......', '#......', '#......', '#......'].map(s => s)); // white flag
  art(0x2691, 3, ['#......', '#####..', '######.', '#######', '#......', '#......', '#......', '#......', '#......', '#......'].map(s => s)); // black flag
  // gear: a ring of teeth around a hole
  art(0x2699, 4, ['.#.#.#.', '#######', '.##.##.', '###.###', '.##.##.', '#######', '.#.#.#.']);
  art(0x26A0, 3, ['...#...', '..#.#..', '..#.#..', '.#.#.#.', '.#.#.#.', '#..#..#', '#.....#', '#..#..#', '#######'].map(s => s)); // warning sign
  art(0x26A1, 3, ['....##.', '...##..', '..##...', '.######', '...##..', '..##...', '.##....', '.#.....'].map(s => s)); // high voltage
  art(0x2709, 4, ['#######', '##...##', '#.#.#.#', '#..#..#', '#.....#', '#######'].map(s => s));
  art(0x270F, 3, ['.....##', '....#.#', '...#.#.', '..#.#..', '.#.#...', '#.#....', '##.....'].map(s => s)); // pencil
  art(0x2713, 5, ['......#', '.....#.', '#...#..', '.#.#...', '..#....'].map(s => s)); // check mark
  art(0x2714, 4, ['.....##', '....###', '##.###.', '#####..', '.###...', '..#....'].map(s => s)); // heavy check mark
  art(0x2715, 5, ['#.....#', '.#...#.', '..#.#..', '...#...', '..#.#..', '.#...#.', '#.....#'].slice(0, 7)); // multiplication x
  art(0x2716, 4, ['##...##', '###.###', '.#####.', '..###..', '.#####.', '###.###', '##...##'].map(s => s)); // heavy multiplication x
  art(0x2717, 3, ['.....#.', '#...#..', '.#.#...', '..#....', '.#.#...', '#...##.', '.....##'].map(s => s)); // ballot x
  art(0x2718, 3, ['.....##', '#...##.', '.#.##..', '..##...', '.####..', '##..##.', '#....##'].map(s => s)); // heavy ballot x
  art(0x2726, 4, ['...#...', '...#...', '..###..', '#######', '..###..', '...#...', '...#...'].map(s => s)); // black four pointed star
  art(0x2727, 4, ['...#...', '...#...', '..#.#..', '###.###', '..#.#..', '...#...', '...#...'].map(s => s)); // white four pointed star
  art(0x2794, 6, ['....#..', '.....#.', '#######', '.....#.', '....#..']);                  // heavy wide-headed rightwards arrow
  art(0x2795, 5, ['...#...', '...#...', '#######', '...#...', '...#...'].map(s => s));        // heavy plus
  art(0x2796, 7, ['#######', '#######']);                                                               // heavy minus
  art(0x2797, 4, ['...#...', '.......', '#######', '.......', '...#...'].map(s => s));        // heavy division
  art(0x27A4, 4, ['##.....', '####...', '######.', '#######', '######.', '####...', '##.....']);                                                     // black rightwards arrowhead: a tall arrowhead

  // Powerline
  art(0xE0A3, 4, ['.#.#.#.', '.#.#.#.', '.#.#.#.', '.#.#.#.', '.#.#.#.', '.......', '.#####.'].map(s => s));
  const pl = (f) => { const r = emptyRows(); for (let y = 0; y < 16; y++) for (let x = 0; x < 8; x++) if (f(y, x)) set(r, y, x); return r; };
  const diag = y => y >> 1;                // the diagonal: column y/2, so it runs from the top left to the bottom right of a cell
  const inv = y => 7 - (y >> 1);
  add(0xE0B8, pl((y, x) => x <= diag(y)), { joiner: true }); add(0xE0B9, pl((y, x) => x === diag(y)), { joiner: true });
  add(0xE0BA, pl((y, x) => x >= inv(y)), { joiner: true }); add(0xE0BB, pl((y, x) => x === inv(y)), { joiner: true });
  add(0xE0BC, pl((y, x) => x <= inv(y)), { joiner: true }); add(0xE0BD, pl((y, x) => x === inv(y)), { joiner: true });
  add(0xE0BE, pl((y, x) => x >= diag(y)), { joiner: true }); add(0xE0BF, pl((y, x) => x === diag(y)), { joiner: true });

  // ---- Symbols for Legacy Computing: eighth and other blocks ------------------------------------------------------
  const blk = (y0, y1, x0, x1) => { const r = emptyRows(); rect(r, y0, y1, x0, x1); return r; };
  const J = { joiner: true };
  add(0x1FB7C, union(blk(0, 15, 0, 0), blk(14, 15, 0, 7)), J); add(0x1FB7D, union(blk(0, 15, 0, 0), blk(0, 1, 0, 7)), J);
  add(0x1FB7E, union(blk(0, 15, 7, 7), blk(0, 1, 0, 7)), J); add(0x1FB7F, union(blk(0, 15, 7, 7), blk(14, 15, 0, 7)), J);
  add(0x1FB80, union(blk(0, 1, 0, 7), blk(14, 15, 0, 7)), J); add(0x1FB81, union(blk(0, 1, 0, 7), blk(4, 5, 0, 7), blk(8, 9, 0, 7), blk(14, 15, 0, 7)), J);
  for (const [i, n] of [[0x82, 4], [0x83, 6], [0x84, 10], [0x85, 12], [0x86, 14]]) add(0x1FB00 + i, blk(0, n - 1, 0, 7), J);
  for (const [i, n] of [[0x87, 2], [0x88, 3], [0x89, 5], [0x8A, 6], [0x8B, 7]]) add(0x1FB00 + i, blk(0, 15, 8 - n, 7), J);

  // ---- music: Plane 1 --------------------------------------------------------------------------------------------
  const MS = {
    0x1D100: ['...#...'], 0x1D101: ['..#.#..'], 0x1D102: ['.#.##..'], 0x1D103: ['..##.#.'], 0x1D104: ['...#...', '...#...', '.......'], 0x1D105: ['...#...'],
  };
  const bar = (cp, cols, pat) => { const r = emptyRows(); for (let y = 2; y <= 13; y++) for (const c of cols) if (pat === 'dash' ? (y % 3 !== 0) : pat === 'short' ? (y >= 5 && y <= 10) : true) set(r, y, c); add(cp, r); return r; };
  bar(0x1D100, [3]); bar(0x1D101, [2, 4]); bar(0x1D104, [3], 'dash'); bar(0x1D105, [3], 'short');
  { const r = bar(0x1D102, [2]); rect(r, 2, 13, 4, 5); add(0x1D102, r); }
  { const r = emptyRows(); rect(r, 2, 13, 1, 2); rect(r, 2, 13, 4, 4); add(0x1D102, r); add(0x1D103, flipH(r)); }
  { const r = emptyRows(); rect(r, 2, 13, 0, 1); rect(r, 2, 13, 3, 3); set(r, 6, 5); set(r, 7, 5); set(r, 9, 5); set(r, 10, 5); add(0x1D106, r); add(0x1D107, flipH(r)); }
  art(0x1D10B, 3, ['..###..', '.#...#.', '.#.....', '..##...', '...##..', '.....#.', '.#...#.', '..###..'].map(s => s));
  art(0x1D10C, 3, ['..###..', '.#...#.', '#...#.#', '#.....#', '#...#.#', '.#...#.', '..###..'].map(s => s));
  art(0x1D110, 4, ['..###..', '.#...#.', '#..#..#']);
  art(0x1D112, 8, ['#..#..#', '.#...#.', '..###..']);
  art(0x1D11E, 2, ['...##..', '..#.#..', '..#.#..', '...##..', '..#.#..', '.#..#..', '#...#..', '#.#.#..', '#..##..', '.#.#...', '..#....', '..#....', '.#.....'].slice(0, 13));
  art(0x1D121, 3, ['#.####.', '#.#...#', '#.#..#.', '#.#....', '#.#..#.', '#.#...#', '#.####.'].map(s => s));
  art(0x1D122, 4, ['.####..', '#....#.', '#...###', '#....#.', '.#...#.', '..#.#..', '...#...'].map(s => s));
  art(0x1D12A, 6, ['#.....#', '.#...#.', '..#.#..', '...#...', '..#.#..', '.#...#.', '#.....#'].slice(0, 5)); // double sharp
  art(0x1D12B, 3, ['#..#...', '#..#...', '#.##.#.', '####.#.', '#.##.#.', '#.#.##.', '###.#..', '#.#.#..'].slice(0, 8)); // double flat (two flats)
  // rests
  art(0x1D13B, 7, ['#######', '.#####.']);       // whole rest hangs from the line
  art(0x1D13C, 8, ['.#####.', '#######']);       // half rest sits on the line
  art(0x1D13D, 3, ['..###..', '...##..', '..##...', '...##..', '..#.#..', '...##..', '....#..', '....#..'].slice(0, 8)); // quarter rest
  art(0x1D13E, 5, ['..##.#.', '..#.##.', '...##..', '...#...', '..#....', '..#....']);       // eighth rest
  art(0x1D13F, 5, ['..##.#.', '..#.##.', '...##..', '...#.#.', '..#.##.', '..#....', '.#.....'].slice(0, 7)); // sixteenth rest
  // notes: head, stem, flags
  const head = (r, y, x) => { put(r, y, x, ['.##', '###', '##.']); };
  { const r = emptyRows(); put(r, 8, 1, ['.###.', '#...#', '#...#', '.###.']); add(0x1D15D, r); }
  { const r = emptyRows(); put(r, 10, 1, ['.###.', '#...#', '#...#', '.###.'].slice(0, 4)); rect(r, 2, 11, 5, 5); add(0x1D15E, r); }
  { const r = emptyRows(); put(r, 10, 1, ['.###.', '#####', '#####', '.###.']); rect(r, 2, 11, 5, 5); add(0x1D15F, r); }
  { const r = emptyRows(); put(r, 10, 1, ['.###.', '#####', '#####', '.###.']); rect(r, 2, 11, 5, 5); set(r, 3, 6); set(r, 4, 6); set(r, 5, 6); add(0x1D160, r); }
  { const r = emptyRows(); put(r, 10, 1, ['.###.', '#####', '#####', '.###.']); rect(r, 2, 11, 5, 5); set(r, 3, 6); set(r, 4, 6); set(r, 6, 6); set(r, 7, 6); add(0x1D161, r); }

  return out;
}

/** U+F000 + byte: the raw code page 437 addressing. Built after the accented letters, which several bytes use. */
export function rawCp437Glyphs(byCp) {
  const out = [];
  const add = (cp, rows, extra) => out.push(makeGlyph(cp, rows, { source: SRC, ...extra }));
  const cp437 = loadJSON('data/cp437.json'), pics = loadJSON('data/cp437-pictures.json');
  for (let b = 0; b < 256; b++) {
    const cp = 0xF000 + b; // every byte, U+F001 and U+F002 too: WGL4 lists them as fi and fl, but the raw addressing wins (asked by ansiapps-dos, 2026-12-07); the ligatures are at U+FB01, U+FB02
    const hx = b.toString(16).toUpperCase().padStart(2, '0');
    const u = pics[hx] ? parseInt(pics[hx], 16) : parseInt(cp437[hx], 16);
    const src = b === 0 ? emptyRows() : (byCp.get(u) ? Array.from(byCp.get(u).rows) : null);
    if (src) add(cp, src, { name: 'CP437 BYTE ' + hx, joiner: b !== 0 && !!byCp.get(u)?.joiner });
  }
  return out;
}
