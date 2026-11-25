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
    if (b === 0x69) b = 0x131;
    const bg = base.get(b) || (b === 0x131 ? null : null);
    if (!bg) { missing.push([cp, 'no base U+' + b.toString(16)]); continue; }
    let rows = Array.from(bg.rows);
    const mk = MARK[m];
    if (mk.below) {
      // below marks go in rows 13-14, clear of descenders
      if (rows[13] || rows[14]) { missing.push([cp, 'base has a descender']); continue; }
      mk.below.forEach((s, i) => { rows[13 + i] |= rowStr(s); });
    } else if (isCap) {
      const sq = squash(rows);
      if (!sq) { missing.push([cp, 'cannot squash capital']); continue; }
      rows = sq;
      mk.cap.forEach((s, i) => { rows[1 + i] |= rowStr(s); });
    } else {
      if (hasAscender(rows)) { missing.push([cp, 'base has an ascender']); continue; }
      mk.low.forEach((s, i) => { rows[2 + i] |= rowStr(s); });
    }
    out.push(makeGlyph(cp, rows, { source: 'compose' }));
  }
  return { glyphs: out, missing };
}
