// Edge profiles of 8 x 16 cells (docs/PORTRAIT-PARTS.md, "Edge profiles"). A cell's edge is the ink pattern along one
// side: top and bottom 8 pixels, left and right 16. Two cells may sit side by side or one above the other only if
// the touching edges are the same pattern, so a contour that leaves one cell arrives at the same pixel on the next.
// The class names say how a contour crosses the edge, so a person can read a profile and the sidecar can list it.
export const W = 8, H = 16;
const bit = (rows, r, c) => (rows[r] >> (7 - c)) & 1;

/** The four edges of a cell as arrays of 0 and 1: top and bottom left to right, left and right top to bottom. */
export function edges(rows) {
  const top = [], bottom = [], left = [], right = [];
  for (let c = 0; c < W; c++) { top.push(bit(rows, 0, c)); bottom.push(bit(rows, H - 1, c)); }
  for (let r = 0; r < H; r++) { left.push(bit(rows, r, 0)); right.push(bit(rows, r, W - 1)); }
  return { top, bottom, left, right };
}

/** The class of one edge: how its ink and paper are arranged along it. */
export function classOf(bits) {
  const n = bits.length, ones = bits.reduce((a, b) => a + b, 0);
  if (ones === 0) return 'paper';
  if (ones === n) return 'ink';
  const runs = []; let start = 0;
  for (let i = 1; i <= n; i++) if (i === n || bits[i] !== bits[start]) { runs.push([bits[start], start, i - start]); start = i; }
  if (runs.length === 2) return runs[0][0] ? `ink_to_paper@${runs[0][2]}` : `paper_to_ink@${runs[0][2]}`;
  if (runs.length === 3) return runs[1][0] ? `ink_run@${runs[1][1]}+${runs[1][2]}` : `paper_gap@${runs[1][1]}+${runs[1][2]}`;
  return 'complex:' + bits.join('');
}
export const isFlat = bits => bits.every(b => b === bits[0]);
/**
 * Two touching edges join when they are the same pattern pixel for pixel. With a step (a sloped silhouette contour), they also join when
 * each has a single boundary between ink and paper, in the same direction, and the boundaries lie at most `step` pixels apart: on a
 * diagonal, two neighbouring columns of one tile differ by a pixel or two.
 */
export function compatible(a, b, step = 0, taper = false) {
  if (a.length !== b.length) return false;
  if (a.every((v, i) => v === b[i])) return true;
  if (!step) return false;
  const x = boundary(a), y = boundary(b);
  if (!x || !y || x.dir !== y.dir || Math.abs(x.at - y.at) > step) return false;
  // a taper: the lower edge may start inside the upper one but not outside it (a jaw no broader than the cheeks above). For the left edge of a
  // face, paper then ink (dir -1, the boundary's first value is paper), the face is wider the earlier the ink starts, so the lower boundary must
  // be at the same column or later; for the right edge, ink then paper (dir 1), the face is wider the later the ink ends, so at the same column or earlier.
  if (taper) return x.dir === -1 ? y.at >= x.at : y.at <= x.at;
  return true;
}

// Where the single boundary between ink and paper lies along a line of pixels, with its direction; null if there is not exactly one.
function boundary(bits) { let t = -1, n = 0; for (let i = 1; i < bits.length; i++) if (bits[i] !== bits[i - 1]) { t = i; n++; } return n === 1 ? { at: t, dir: bits[0] ? 1 : -1 } : null; }
const column = (rows, c) => Array.from({ length: H }, (_, r) => bit(rows, r, c));
const rowBits = (rows, r) => Array.from({ length: W }, (_, c) => bit(rows, r, c));

/**
 * Does a contour bend at the seam? For a left cell A and a right cell B, the boundary's position in A's last two
 * columns and B's first two gives the contour's slope on each side; the join is a kink if the slopes differ by more
 * than `max` pixels over two columns. Returns null when either side has no single contour to measure.
 */
export function kinkAcross(a, b, dir, max = 1) {
  const p = (rows, from, to, get) => { const x = get(rows, from), y = get(rows, to); return x && y && x.dir === y.dir ? y.at - x.at : null; };
  let sa, sb;
  if (dir === 'h') { const g = (rows, c) => boundary(column(rows, c)); sa = p(a, 5, 7, g); sb = p(b, 0, 2, g); }
  else { const g = (rows, r) => boundary(rowBits(rows, r)); sa = p(a, 13, 15, g); sb = p(b, 0, 2, g); }
  if (sa === null || sb === null) return null;
  return Math.abs(sa - sb) > max;
}
/** A cell's rows with the picture mirrored left to right (a right eye from a left eye). */
export function mirror(rows) { return Uint8Array.from(rows, v => { let r = 0; for (let i = 0; i < 8; i++) if (v & (1 << i)) r |= 0x80 >> i; return r; }); }
