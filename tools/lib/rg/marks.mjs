// One-cell (8 x 16) registry glyphs drawn by code: slider thumbs, rings, thin-frame joins, the staff (notes, time signatures, bar start),
// music marks, knobs, piano key cells, debugger and version-control marks, and system marks. Every shape is drawn from its name and
// common usage; the centre of a one-cell mark is x = 3.5 so it sits in columns 0 to 6 like the approved marks. No other font is read.
import { Pix, raster } from './vec.mjs';
import { legendChar } from './legend.mjs';

const R1 = fn => raster(8, 16, fn);
const CX = 3.5;

// ---- sliders, rings, thin frame joins ---------------------------------------------------------------------------------------------------
export function sliderThumb(n) { const p = new Pix(8, 16); p.hline(0, 7, 7).hline(0, 7, 8); const x = Math.round(n * 6 / 8); p.rect(x, 3, x + 1, 12); return p; }
export function vsliderThumb(n) { const p = new Pix(8, 16); p.vline(3, 0, 15).vline(4, 0, 15); const y = Math.round(n * 13 / 9); p.rect(1, y, 6, y + 2); return p; }
export function ring(n) {
  return R1(g => { g.ring(4, 8, 3.55, 1.15); if (n) g.pie(4, 8, 3.1, 0, n * 45); });
}
export function thinFrame(kind) {
  const p = new Pix(8, 16); const H = 7, V = 3;
  const has = { tl: 'rd', tr: 'ld', bl: 'ru', br: 'lu', 'tee-l': 'rud', 'tee-r': 'lud', 'tee-t': 'lrd', 'tee-b': 'lru', cross: 'lrud' }[kind];
  if (has.includes('l')) p.hline(0, V, H); if (has.includes('r')) p.hline(V, 7, H); if (has.includes('u')) p.vline(V, 0, H); if (has.includes('d')) p.vline(V, H, 15);
  return p;
}

// ---- staff --------------------------------------------------------------------------------------------------------------------------------
const LINES = [2, 5, 8, 11, 14];
const staffLines = () => { const p = new Pix(8, 16); for (const y of LINES) p.hline(0, 7, y); return p; };
export function barStart() { const p = staffLines(); p.rect(0, 2, 1, 14); return p; }
/** A note on the staff, position 0 (lowest) to 12: the head's centre row is 15 - p; quarter = black head and stem, half = open head and stem, whole = wide open head. */
export function note(kind, pos) {
  const p = staffLines(); const c = 15 - pos;
  const head = (cols, hollow) => { const [a, b] = cols; p.hline(a + 1, b - 1, c - 1).hline(a, b, c).hline(a + 1, b - 1, c + 1); if (hollow) { for (let x = a + 1; x <= b - 1; x++) p.set(x, c, 0); if (b - a >= 5) { p.set(a + 2, c - 1, 1); } } };
  if (kind === 'w') { p.hline(2, 5, c - 1).hline(1, 6, c).hline(2, 5, c + 1); p.hline(3, 4, c, 0); return p; }
  if (kind === 'q') head([1, 4], false); else { p.hline(2, 3, c - 1).hline(1, 4, c).hline(2, 3, c + 1); p.hline(2, 3, c, 0); }
  if (pos < 6) p.vline(4, c - 8, c - 1); else p.vline(1, c + 1, c + 8);
  return p;
}
const DIG = { 2: ['.##.', '#..#', '..#.', '.#..', '####'], 3: ['###.', '...#', '.##.', '...#', '###.'], 4: ['#..#', '#..#', '####', '...#', '...#'], 5: ['####', '#...', '###.', '...#', '###.'], 6: ['.##.', '#...', '###.', '#..#', '.##.'], 7: ['####', '...#', '..#.', '.#..', '.#..'], 8: ['.##.', '#..#', '.##.', '#..#', '.##.'], 9: ['.##.', '#..#', '.###', '...#', '.##.'] };
export function timeSig(top, bottom) {
  const p = new Pix(8, 16); for (const y of LINES) p.set(0, y).set(7, y);
  p.art(DIG[top], 2, 3); p.art(DIG[bottom], 2, 9); return p;
}

// ---- music marks ----------------------------------------------------------------------------------------------------------------------------
const MICRO = { t: ['###', '.#.', '.#.', '.#.', '.#.'], r: ['##.', '#.#', '##.', '#.#', '#.#'], p: ['##.', '#.#', '##.', '#..', '#..'], d: ['##.', '#.#', '#.#', '#.#', '##.'] };
export const MARKS = {
  accent: () => R1(g => g.polyline([[0.6, 5], [6.6, 8], [0.6, 11]], 1.1)),
  marcato: () => R1(g => g.polyline([[0.6, 11], [CX, 4], [6.4, 11]], 1.1)),
  staccato: () => R1(g => g.disc(CX, 8, 1.15)),
  tenuto: () => R1(g => g.line(0.5, 8, 6.5, 8, 1.1)),
  fermata: () => R1(g => { g.arc(CX, 10, 3.4, 270, 90, 1.1); g.disc(CX, 9, 0.85); }),
  trill: () => { const p = new Pix(8, 16); p.art(MICRO.t, 0, 4).art(MICRO.r, 4, 4); p.put(raster(8, 16, g => g.polyline([[0, 12.5], [1.5, 11.2], [3, 12.5], [4.5, 11.2], [6, 12.5], [7.5, 11.2]], 1)), 0, 0); return p; },
  mordent: () => R1(g => { g.polyline([[0.4, 10], [1.8, 6], [CX, 10], [5.2, 6], [6.6, 10]], 1.05); g.line(CX, 4.3, CX, 12, 0.95); }),
  turn: () => R1(g => { const pts = []; for (let i = 0; i <= 14; i++) { const t = i / 14; pts.push([0.5 + t * 6, 8 - 3 * Math.sin(t * Math.PI * 2)]); } g.polyline(pts, 1.1); }),
  segno: () => { const p = new Pix(8, 16); const s = legendChar('S', { sx: 0.9, sy: 0.85, baseDst: 13, thr: 0.3 }).pix; p.put(s.shift(0, 0)); p.put(raster(8, 16, g => { g.line(0.6, 12.4, 6.4, 3.4, 1); g.disc(0.8, 6.2, 0.7); g.disc(6.4, 10.2, 0.7); }), 0, 0); return p; },
  coda: () => R1(g => { g.ring(CX, 8, 3, 1.1); g.line(CX, 2.5, CX, 13.5, 1); g.line(0.2, 8, 6.8, 8, 1); }),
  caesura: () => R1(g => { g.line(0.8, 12, 3.2, 3.5, 1.1); g.line(3.8, 12, 6.2, 3.5, 1.1); }),
  breath: () => R1(g => { g.disc(4.4, 4.6, 1.15); g.line(4.2, 5, 2.6, 9.2, 1.1); }),
  flat: () => R1(g => { g.line(2.5, 2.5, 2.5, 13, 1); g.polyline([[2.5, 8.4], [4.6, 7.6], [5.9, 9.2], [4.8, 11.2], [2.5, 12.9]], 1.05); }),
  natural: () => R1(g => { g.line(2.4, 2.5, 2.4, 10.8, 1); g.line(5.4, 5.2, 5.4, 13.4, 1); g.line(2.4, 7.3, 5.4, 6, 1.1); g.line(2.4, 10.6, 5.4, 9.3, 1.1); }),
  sharp: () => R1(g => { g.line(2.4, 2.7, 2.4, 13.3, 1); g.line(4.8, 2.3, 4.8, 12.9, 1); g.line(0.3, 9.2, 6.9, 7.1, 1.15); g.line(0.3, 12.3, 6.9, 10.2, 1.15); }),
  dsharp: () => R1(g => { g.line(0.8, 5.5, 6.2, 10.7, 1.7); g.line(6.2, 5.5, 0.8, 10.7, 1.7); }),
  dflat: () => R1(g => { for (const x of [1.4, 4.5]) { g.line(x, 2.5, x, 13, 1); g.polyline([[x, 8.4], [x + 1.6, 7.7], [x + 2.5, 9.3], [x + 1.6, 11], [x, 12.9]], 1); } }),
  ped: () => { const p = new Pix(8, 16); p.art(MICRO.p, 0, 5).art(MICRO.d, 4, 5); return p; },
  ped_up: () => R1(g => { g.line(CX, 5, CX, 11, 1); g.line(0.8, 6.6, 6.2, 9.4, 1); g.line(0.8, 9.4, 6.2, 6.6, 1); }),
  sync: () => R1(g => { g.arc(CX, 8, 3.1, 20, 170, 1.05); g.arc(CX, 8, 3.1, 200, 350, 1.05); g.poly([[6.9, 8.6], [4.4, 7.2], [6.4, 5.2]]); g.poly([[0.1, 7.4], [2.6, 8.8], [0.6, 10.8]]); }),
  cue: () => R1(g => { g.line(1.5, 2.5, 1.5, 13.5, 1); g.poly([[1.5, 3.2], [6.7, 5.7], [1.5, 8.2]]); }),
};

/** The knob, small (1 cell, `s`) with pointer position n of 0..12 sweeping 270 degrees from lower left to lower right. */
export function knobSmall(n) { const a = (-135 + n * 270 / 12) * Math.PI / 180; return R1(g => { g.ring(CX + 0.5, 8, 3.5, 1.1); g.line(CX + 0.5, 8, CX + 0.5 + 2.9 * Math.sin(a), 8 - 2.9 * Math.cos(a), 1.15); }); }
export function knobLarge(n) { const a = (-135 + n * 270 / 12) * Math.PI / 180; return raster(16, 16, g => { g.ring(8, 8, 6.7, 1.3); g.line(8, 8, 8 + 5.4 * Math.sin(a), 8 - 5.4 * Math.cos(a), 1.5); g.disc(8, 8, 1.4); }); }

// ---- waves and curves (two cells) ----------------------------------------------------------------------------------------------------------
const NOISE = [7, 3, 10, 5, 11, 4, 8, 12, 3, 9, 6, 11, 4, 9, 5, 10];
export const WAVES = {
  tri: g => g.polyline([[0.5, 7.5], [4, 3.5], [12, 11.5], [15.5, 7.5]], 1.05),
  saw: g => g.polyline([[0.5, 11.5], [7.5, 3.5], [7.5, 11.5], [15.5, 3.5]], 1.05),
  square: g => g.polyline([[0.5, 11.5], [0.5, 3.5], [7.5, 3.5], [7.5, 11.5], [15.5, 11.5]], 1.05),
  pulse12: g => g.polyline([[0.5, 11.5], [4, 11.5], [4, 3.5], [6, 3.5], [6, 11.5], [15.5, 11.5]], 1.05),
  pulse25: g => g.polyline([[0.5, 11.5], [4, 11.5], [4, 3.5], [8, 3.5], [8, 11.5], [15.5, 11.5]], 1.05),
  pulse75: g => g.polyline([[0.5, 11.5], [2, 11.5], [2, 3.5], [14, 3.5], [14, 11.5], [15.5, 11.5]], 1.05),
  noise: g => g.polyline(NOISE.map((y, i) => [0.5 + i, y + 0.5]), 1),
  ramp: g => g.polyline([[0.5, 11.5], [14.5, 3.5], [14.5, 11.5]], 1.05),
};
export const CURVES = {
  adsr: g => g.polyline([[0.5, 12], [3.5, 3.5], [6, 7], [11, 7], [15.5, 12]], 1.05),
  lp: g => { const pts = [[0.5, 4.5]]; for (let i = 0; i <= 12; i++) { const x = 6 + i * 0.8; const t = i / 12; pts.push([x, 4.5 - 1.2 * Math.sin(t * Math.PI) * (t < 0.4 ? 1 : 0) + 7.5 * t * t]); } g.polyline(pts, 1.05); },
  hp: g => { const pts = []; for (let i = 0; i <= 12; i++) { const x = 0.5 + i * 0.8; const t = 1 - i / 12; pts.push([x, 4.5 - 1.2 * Math.sin(t * Math.PI) * (t < 0.4 ? 1 : 0) + 7.5 * t * t]); } pts.push([15.5, 4.5]); g.polyline(pts, 1.05); },
  bp: g => { const pts = []; for (let i = 0; i <= 30; i++) { const x = 0.5 + i * 0.5; pts.push([x, 12 - 8 * Math.exp(-(((x - 8) / 3.2) ** 2))]); } g.polyline(pts, 1.05); },
  notch: g => { const pts = []; for (let i = 0; i <= 30; i++) { const x = 0.5 + i * 0.5; pts.push([x, 4 + 8 * Math.exp(-(((x - 8) / 2) ** 2))]); } g.polyline(pts, 1.05); },
};

// ---- piano cells (one white key wide; a black key straddles the join with its neighbour) ------------------------------------------------
/** white: pressed; left / right: a black key on that side (null = none), true when pressed. */
export function pianoCell(white, left, right) {
  const p = new Pix(8, 16); p.hline(0, 7, 1).hline(0, 7, 14).vline(0, 1, 14);
  const black = (x0, x1, pressed) => { p.rect(x0, 2, x1, 9); if (pressed) { p.rect(x0 === 0 ? 0 : x0 + 1, 3, x1 === 7 ? 7 : x1 - 1, 8, 0); p.rect(x0, 2, x1, 2); if (x0 === 0) { p.vline(3, 2, 9); p.hline(0, 3, 9); } } };
  if (left !== null) black(0, 3, left);
  if (right !== null) black(4, 7, right);
  if (white) p.rect(1, 11, 7, 13);
  return p;
}
export function pianoName(letter) { const p = new Pix(8, 16); p.hline(0, 7, 1).hline(0, 7, 14).vline(0, 1, 14); p.put(legendChar(letter, { sx: 1, sy: 0.6, baseDst: 11, thr: 0.34 }).pix.shift(0, 0)); return p; }

// ---- debugger and version control ------------------------------------------------------------------------------------------------------------
export const CODE = {
  'bp.off': () => R1(g => g.ring(4, 8, 3.5, 1.15)),
  'bp.cond': () => R1(g => { g.disc(4, 8, 4); g.rect(1.5, 7.4, 6.5, 8.6, false); }),
  'bp.hit': () => R1(g => { g.ring(4, 8, 3.7, 1.1); g.disc(4, 8, 1.8); }),
  'step.over': () => R1(g => { g.arc(CX, 9, 3.3, 270, 100, 1.1); g.poly([[6.9, 7.6], [4.7, 7.3], [6.2, 10.2]]); g.disc(CX, 12.6, 1.1); }),
  'step.into': () => R1(g => { g.line(CX, 2.8, CX, 8.2, 1.1); g.poly([[0.5, 7.2], [6.5, 7.2], [CX, 10.6]]); g.disc(CX, 13, 1.1); }),
  'step.out': () => R1(g => { g.line(CX, 5.8, CX, 11, 1.1); g.poly([[0.5, 6.4], [6.5, 6.4], [CX, 2.8]]); g.disc(CX, 13.2, 1.1); }),
  restart: () => R1(g => { g.arc(CX + 0.2, 8, 3.2, 40, 330, 1.15); g.poly([[3.7, 2.2], [6.6, 4.6], [3.2, 5.6]]); }),
  hint: () => legendChar('?', { sx: 0.9, sy: 0.9, baseDst: 12, thr: 0.3 }).pix,
  todo: () => R1(g => { g.polyline([[0.7, 4.7], [6.3, 4.7], [6.3, 11.3], [0.7, 11.3], [0.7, 4.7]], 1.1); g.disc(CX, 8, 1.1); }),
  commit: () => R1(g => { g.line(CX, 1, CX, 15, 1); g.disc(CX, 8, 2.8, false); g.ring(CX, 8, 2.5, 1.1); }),
  merge: () => R1(g => { g.polyline([[0.9, 2], [0.9, 5.5], [CX, 9.2], [CX, 14.5]], 1.05); g.polyline([[6.1, 2], [6.1, 5.5], [CX, 9.2]], 1.05); }),
  tag: () => R1(g => { g.polyline([[0.6, 4.6], [4, 4.6], [6.9, 8], [4, 11.4], [0.6, 11.4], [0.6, 4.6]], 1.05); g.disc(2.3, 8, 0.8); }),
  mod: () => R1(g => { g.polyline([[0.6, 4.6], [6.4, 4.6], [6.4, 11.4], [0.6, 11.4], [0.6, 4.6]], 1.1); g.rect(2.1, 6.1, 4.9, 9.9); }),
  ren: () => R1(g => { g.line(0.4, 8, 6, 8, 1.1); g.polyline([[3.8, 4.8], [6.8, 8], [3.8, 11.2]], 1.1); }),
  conflict: () => R1(g => { g.poly([[0.2, 4], [3.2, 8], [0.2, 12]]); g.poly([[6.8, 4], [3.8, 8], [6.8, 12]]); }),
  folder: () => R1(g => g.polyline([[0.6, 12], [0.6, 4.4], [2.9, 4.4], [3.9, 5.8], [6.4, 5.8], [6.4, 12], [0.6, 12]], 1.05)),
  'folder.open': () => R1(g => { g.polyline([[0.6, 12], [0.6, 4.4], [2.9, 4.4], [3.9, 5.8], [6.4, 5.8], [6.4, 7.4]], 1.05); g.polyline([[0.6, 12], [2, 7.6], [7, 7.6], [5.7, 12], [0.6, 12]], 1.05); }),
  file: () => R1(g => { g.polyline([[0.6, 2.6], [4.4, 2.6], [6.4, 4.6], [6.4, 13.4], [0.6, 13.4], [0.6, 2.6]], 1.05); g.polyline([[4.4, 2.6], [4.4, 4.6], [6.4, 4.6]], 1); }),
  link: () => R1(g => { g.ring(2.4, 5.9, 1.9, 1.05); g.ring(4.7, 10.3, 1.9, 1.05); g.line(3.2, 7.4, 3.9, 8.7, 1.05); }),
  branch: () => R1(g => { g.line(1.5, 2, 1.5, 14, 1.05); g.ring(5.4, 4.4, 1.3, 1.05); g.polyline([[5.4, 5.7], [5.4, 7], [1.8, 10.2]], 1.05); }),
  linenr: () => legendChar('#', { sx: 1, sy: 0.85, baseDst: 12, thr: 0.3 }).pix,
  padlock: () => R1(g => { g.rect(0.6, 7.6, 6.4, 13.4); g.arc(CX, 7.6, 2.3, 270, 90, 1.1); g.line(1.2, 7.6, 1.2, 5.5, 1.1); g.line(5.8, 7.6, 5.8, 5.5, 1.1); g.rect(3.1, 9.2, 3.9, 11.4, false); }),
  bulb: () => R1(g => { g.ring(CX, 6.3, 3, 1.05); g.polyline([[1.2, 8.6], [2, 10.4], [5, 10.4], [5.8, 8.6]], 1.05); g.line(2, 12, 5, 12, 1.05); g.line(2.7, 13.7, 4.3, 13.7, 1.05); }),
};

// ---- system -----------------------------------------------------------------------------------------------------------------------------
export const SYS = {
  bluetooth: () => R1(g => g.polyline([[0.6, 5.6], [6.2, 10.2], [CX, 13], [CX, 2.6], [6.2, 5.4], [0.6, 10.2]], 1.05)),
  bright: () => R1(g => { g.disc(CX, 8, 1.9); for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, s = Math.sin(a), c = -Math.cos(a); g.line(CX + 2.9 * s, 8 + 2.9 * c, CX + 3.9 * s, 8 + 3.9 * c, 1.05); } }),
  download: () => R1(g => { g.line(CX, 2.4, CX, 9.2, 1.1); g.polyline([[0.8, 6.6], [CX, 9.6], [6.2, 6.6]], 1.1); g.polyline([[0.5, 11], [0.5, 13.5], [6.5, 13.5], [6.5, 11]], 1.05); }),
  upload: () => R1(g => { g.line(CX, 9.2, CX, 2.4, 1.1); g.polyline([[0.8, 5.4], [CX, 2.4], [6.2, 5.4]], 1.1); g.polyline([[0.5, 11], [0.5, 13.5], [6.5, 13.5], [6.5, 11]], 1.05); }),
  'sd.out': () => R1(g => { g.polyline([[0.7, 2.6], [4.2, 2.6], [6.3, 4.7], [6.3, 10.6], [0.7, 10.6], [0.7, 2.6]], 1.05); g.line(2.2, 3.4, 2.2, 5.2, 1); g.line(3.8, 3.4, 3.8, 5.2, 1); g.poly([[0.7, 14], [6.3, 14], [CX, 11.9]]); }),
};
