// Latin accent composition: base glyph + combining mark, by Unicode decomposition
// (a fact about each character), with the marks drawn once, here, from the brief.
import { W, H, makeGlyph, emptyRows, nameOf } from './pixels.mjs';

const MARK = {
  // rows are 7-wide strings; "cap" places on capitals (rows 1-2), "low" on lowercase (rows 2-3)
  0x0300: { cap: ['..#....', '...#...'], low: ['..#....', '...#...'] },                    // grave
  0x0301: { cap: ['....#..', '...#...'], low: ['....#..', '...#...'] },                    // acute
  0x0302: { cap: ['...#...', '..#.#..'], low: ['...#...', '..#.#..'] },                    // circumflex
  0x0303: { cap: ['.##..#.', '#..##..'], low: ['.##..#.', '#..##..'] },                    // tilde
  0x0304: { cap: ['.......', '.#####.'], low: ['.......', '.#####.'] },                    // macron
  0x0306: { cap: ['.#...#.', '..###..'], low: ['.#...#.', '..###..'] },                    // breve
  0x0307: { cap: ['...#...', '...#...'], low: ['...#...', '...#...'] },                    // dot above
  0x0308: { cap: ['..#.#..', '..#.#..'], low: ['..#.#..', '..#.#..'] },                    // diaeresis
  0x030A: { cap: ['..###..', '..#.#..'], low: ['..###..', '..#.#..'] },                    // ring above
  0x030B: { cap: ['...#.#.', '..#.#..'], low: ['...#.#.', '..#.#..'] },                    // double acute
  0x030C: { cap: ['..#.#..', '...#...'], low: ['..#.#..', '...#...'] },                    // caron
  0x0327: { below: ['...#...', '..##...'] },                                              // cedilla
  0x0328: { below: ['....#..', '....##.'] },                                              // ogonek
  0x0312: { low: ['..##...', '..#....'], cap: ['..##...', '..#....'] },                    // turned comma above (g with cedilla above)
  0x0309: { cap: ['..##...', '...#...'], low: ['..##...', '...#...'] },                    // hook above
  0x030F: { cap: ['..#.#..', '...#.#.'], low: ['..#.#..', '...#.#.'] },                    // double grave
  0x0311: { cap: ['..###..', '.#...#.'], low: ['..###..', '.#...#.'] },                    // inverted breve
  0x0323: { below: ['...#...', '.......'] },                                              // dot below
  0x0331: { below: ['.#####.', '.......'] },                                              // macron below
  0x031B: { horn: true },                                                               // horn: a pixel up and right of the letter
  0x0326: { below: ['...#...', '..#....'] },                                              // comma below
};

const getBit = (rows, r, c) => (rows[r] >> (7 - c)) & 1;
const rowStr = s => { let v = 0; for (let c = 0; c < s.length; c++) if (s[c] === '#') v |= 0x80 >> c; return v; };

// Squash a capital by one row so an accent fits under the reserved top row: delete
// the duplicate-adjacent row nearest the middle, shift the rows above down by one.
function squash(rows) {
  const lo = 4, hi = 11; let best = -1, bestD = 99;
  for (let r = lo; r <= hi; r++) if (rows[r] === rows[r - 1] || rows[r] === rows[r + 1]) { const d = Math.abs(r - 7.5); if (d < bestD) { bestD = d; best = r; } }
  if (best < 0) return null;
  const out = rows.slice();
  for (let k = best; k > 3; k--) out[k] = out[k - 1];
  out[3] = 0;
  return out;
}

const hasAscender = rows => rows[2] !== 0 || rows[3] !== 0 || rows[4] !== 0;

export function composeAccents(base /* Map cp->glyph */, wanted) {
  const out = [], missing = [];
  for (const cp of wanted) {
    const ch = String.fromCodePoint(cp);
    const d = [...ch.normalize('NFD')].map(c => c.codePointAt(0));
    if (d.length < 2 || d.length > 2 || !MARK[d[1]]) { missing.push([cp, 'no single supported mark']); continue; }
    let [b, m] = d;
    const isCap = ch !== ch.toLowerCase();
    // dotless bases for i and j
    if (b === 0x69 || b === 0x456) b = 0x131;
    if (b === 0x6A) b = 0x237;
    const bg = base.get(b) || (b === 0x131 ? null : null);
    if (!bg) { missing.push([cp, 'no base U+' + b.toString(16)]); continue; }
    let rows = Array.from(bg.rows);
    const mk = MARK[m];
    if (mk.horn) { rows[isCap ? 2 : 4] |= 0x80 >> 6; out.push(makeGlyph(cp, rows, { source: 'compose' })); continue; }
    if (mk.below) {
      // below marks go in rows 13-14, clear of descenders
      if (rows[13] || rows[14]) {
        if (m === 0x327 && !hasAscender(rows)) { MARK[0x312].low.forEach((s, i) => { rows[2 + i] |= rowStr(s); }); out.push(makeGlyph(cp, rows, { source: 'compose' })); continue; } // g with a turned comma above
        missing.push([cp, 'base has a descender']); continue;
      }
      mk.below.forEach((s, i) => { rows[13 + i] |= rowStr(s); });
    } else if (isCap) {
      const sq = squash(rows);
      if (!sq) { missing.push([cp, 'cannot squash capital']); continue; }
      rows = sq;
      mk.cap.forEach((s, i) => { rows[1 + i] |= rowStr(s); });
    } else {
      if (hasAscender(rows)) {
        // a tall letter (h, l): squash a stem row so the mark fits above, as for a capital
        const sq = squash(rows);
        if (!sq) { missing.push([cp, 'base has an ascender']); continue; }
        rows = sq; mk.cap.forEach((s, i) => { rows[1 + i] |= rowStr(s); }); out.push(makeGlyph(cp, rows, { source: 'compose' })); continue;
      }
      mk.low.forEach((s, i) => { rows[2 + i] |= rowStr(s); });
    }
    out.push(makeGlyph(cp, rows, { source: 'compose' }));
  }
  return { glyphs: out, missing };
}

/** Letters with a tick (apostrophe) beside the top of the stem: d' l' t'. */
export function tickLetters(base) {
  const out = [];
  const tick = (cp, src, rowsAt) => {
    const g = base.get(src); if (!g) return;
    const rows = Array.from(g.rows); const r0 = rowsAt[0];
    let right = -1; for (let c = 0; c < 8; c++) if (getBit(rows, r0, c)) right = c;
    if (right < 0 || right >= 6) {
      // stem already at the last ink column: squash the letter and put the tick above, apart
      const sq = squash(rows); if (!sq) return; sq[1] |= 0x80 >> 6; out.push(makeGlyph(cp, sq, { source: 'compose:tick' })); return;
    }
    for (const r of rowsAt) rows[r] |= 0x80 >> (right + 1);
    out.push(makeGlyph(cp, rows, { source: 'compose:tick' }));
  };
  tick(0x13E, 0x6C, [2, 3]);   // l with caron: tick right of the stem
  tick(0x165, 0x74, [3, 4]);   // t with caron
  tick(0x10F, 0x64, [2, 3]);   // d with caron (stem at the last column: tick above)
  return out;
}

/** Spacing modifier marks (U+02C6 ...): the same marks, alone, at rows 3-4. */
export function spacingMarks() {
  const pick = [[0x2C6, 0x302], [0x2C7, 0x30C], [0x2D8, 0x306], [0x2D9, 0x307], [0x2DA, 0x30A], [0x2DC, 0x303], [0x2DD, 0x30B]];
  const out = pick.map(([cp, m]) => { const r = emptyRows(); MARK[m].low.forEach((s, i) => { r[3 + i] = rowStr(s); }); return makeGlyph(cp, r, { source: 'compose:modifier' }); });
  const mac = emptyRows(); mac[3] = rowStr('.#####.'); out.push(makeGlyph(0x2C9, mac, { source: 'compose:modifier' }));
  const og = emptyRows(); MARK[0x328].below.forEach((s, i) => { og[13 + i] = rowStr(s); }); out.push(makeGlyph(0x2DB, og, { source: 'compose:modifier' }));
  const tonos = emptyRows(); ['....#..', '...#...'].forEach((s, i) => { tonos[3 + i] = rowStr(s); }); out.push(makeGlyph(0x384, tonos, { source: 'compose:modifier' }));
  const dt = emptyRows(); ['.#.#.#.'].forEach((s, i) => { dt[2 + i] = rowStr(s); }); out.push(makeGlyph(0x385, dt, { source: 'compose:modifier' }));
  return out;
}
export const DIALYTIKA_TONOS = ['.#.#.#.'];
export { rowStr };
