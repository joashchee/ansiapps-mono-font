// Gamepad glyphs drawn by code (registry names pad.*): face-button caps in one cell and, as `.wide`, two; shoulder caps, pills, triggers,
// the d-pad and the stick. Drawn from the names and the conventions of a controller; the already approved hand-drawn caps are kept and
// every family here is built to sit beside them. No other font is read.
import { Pix, raster } from './vec.mjs';
import { legendChar, legendWord } from './legend.mjs';

// ---- legends ------------------------------------------------------------------------------------------------------------------------------
const HAS = (k) => /^(tri|cir|cro|squ|blank|home|menu|view|plus|minus|share|power|volp)$/.test(k);
/** A symbol in a w x h box, as Pix(w, h). `fine` is true when the box is large enough for outlines. */
export function symbol(k, w, h, fine = w >= 7) {
  const sw = fine ? 1.15 : 1;
  const cx = w / 2, cy = h / 2;
  return raster(w, h, g => {
    switch (k) {
      case 'tri': if (fine) g.polyline([[cx, 0.6], [w - 0.6, h - 0.6], [0.6, h - 0.6], [cx, 0.6]], sw); else g.poly([[cx, 0], [w, h], [0, h]]); break;
      case 'cir': if (fine) g.ring(cx, cy, Math.min(w, h) / 2 - 0.6, sw); else g.ring(cx, cy, Math.min(w, h) / 2 - 0.5, 1); break;
      case 'cro': g.line(0.6, 0.6, w - 0.6, h - 0.6, sw); g.line(w - 0.6, 0.6, 0.6, h - 0.6, sw); break;
      case 'squ': g.polyline([[0.6, 0.6], [w - 0.6, 0.6], [w - 0.6, h - 0.6], [0.6, h - 0.6], [0.6, 0.6]], sw); break;
      case 'home': g.polyline([[0.4, h * 0.45], [cx, 0.4], [w - 0.4, h * 0.45]], sw); g.polyline([[w * 0.18, h * 0.4], [w * 0.18, h - 0.6], [w * 0.82, h - 0.6], [w * 0.82, h * 0.4]], sw); break;
      case 'menu': for (const f of [0.12, 0.5, 0.88]) g.line(0.2, h * f, w - 0.2, h * f, 1); break;
      case 'view': g.polyline([[w * 0.3, 0.6], [w - 0.6, 0.6], [w - 0.6, h * 0.7], [w * 0.3, h * 0.7], [w * 0.3, 0.6]], 1); g.polyline([[0.6, h * 0.3], [w * 0.7, h * 0.3], [w * 0.7, h - 0.6], [0.6, h - 0.6], [0.6, h * 0.3]], 1); break;
      case 'plus': g.line(cx, 0.4, cx, h - 0.4, sw); g.line(0.4, cy, w - 0.4, cy, sw); break;
      case 'minus': g.line(0.4, cy, w - 0.4, cy, sw); break;
      case 'share': g.polyline([[w * 0.2, h * 0.5], [w * 0.2, h - 0.6], [w * 0.8, h - 0.6], [w * 0.8, h * 0.5]], 1); g.line(cx, h * 0.62, cx, 0.4, 1); g.polyline([[w * 0.28, h * 0.28], [cx, 0.4], [w * 0.72, h * 0.28]], 1); break;
      case 'power': g.arc(cx, cy + 0.3, Math.min(w, h) / 2 - 0.8, 35, 325, sw); g.line(cx, 0.3, cx, cy, sw); break;
      case 'volp': g.poly([[0.4, h * 0.38], [w * 0.3, h * 0.38], [w * 0.55, h * 0.12], [w * 0.55, h * 0.88], [w * 0.3, h * 0.62], [0.4, h * 0.62]]); g.line(w * 0.78, h * 0.3, w * 0.78, h * 0.7, 1); g.line(w * 0.62, h * 0.5, w - 0.4, h * 0.5, 1); break;
      case 'check': g.polyline([[0.4, h * 0.55], [w * 0.38, h - 0.5], [w - 0.4, 0.5]], sw); break;
      case 'x': g.line(0.4, 0.4, w - 0.4, h - 0.4, sw); g.line(w - 0.4, 0.4, 0.4, h - 0.4, sw); break;
      default: throw new Error('symbol ' + k);
    }
  });
}

/** A letter, digit or short word as Pix(w, h): the text fitted to the box. */
function text(str, w, h) {
  const one = [...str].length === 1;
  const o = one ? { sx: Math.min(1, w / 6), sy: h / 10, baseDst: Math.round(h) + 1, thr: 0.25 } : { sx: Math.min(1, (w - ([...str].length - 1)) / ([...str].length * 6)), sy: h / 10, baseDst: h + 1, thr: 0.3, gap: 1 };
  const pix = one ? legendChar(str, o).pix : legendWord(str, o);
  const bb = pix.bbox(); const out = new Pix(w, h);
  if (!bb) return out;
  const ox = Math.floor((w - (bb.x1 - bb.x0 + 1)) / 2) - bb.x0, oy = Math.floor((h - (bb.y1 - bb.y0 + 1)) / 2) - bb.y0;
  for (let y = bb.y0; y <= bb.y1; y++) for (let x = bb.x0; x <= bb.x1; x++) if (pix.p[y][x]) out.set(x + ox, y + oy);
  return out;
}
export { text as fitText };

// ---- face buttons -------------------------------------------------------------------------------------------------------------------------
export const BTN_KEYS = ['A', 'B', 'C', 'X', 'Y', 'Z', '1', '2', '3', '4', '5', '6', '7', '8', 'tri', 'cir', 'cro', 'squ', 'blank', 'home', 'menu', 'view', 'plus', 'minus', 'share', 'power', 'volp'];
function legendFor(k, w, h) { return HAS(k) ? (k === 'blank' ? new Pix(w, h) : symbol(k, w, h)) : text(k, w, h); }
const dashed = (pix, mask) => { let n = 0; for (let y = 0; y < pix.h; y++) for (let x = 0; x < pix.w; x++) if (mask.p[y][x]) { if (n++ % 3 === 2) pix.p[y][x] = 0; } return pix; };

/** One face button cap, 1 cell (8 x 16) or 2 cells (16 x 16, `wide`). state: off | on | dis */
export function btn(k, state, wide) {
  const W = wide ? 16 : 8;
  const cap = new Pix(W, 16);
  let outline;
  const inside = new Pix(W, 16);
  if (wide) { outline = raster(16, 16, g => g.ring(8, 8, 6.55, 1.3)); inside.put(raster(16, 16, g => g.disc(8, 8, 6.9))); }
  else {
    outline = new Pix(8, 16); outline.art(['..###...', '.#...#..'], 0, 1); for (let y = 3; y <= 12; y++) outline.art(['#.....#.'], 0, y); outline.art(['.#...#..', '..###...'], 0, 13);
    inside.art(['..###...', '.#####..'], 0, 1); for (let y = 3; y <= 12; y++) inside.art(['#######.'], 0, y); inside.art(['.#####..', '..###...'], 0, 13);
  }
  const lw = wide ? 8 : 4, lh = wide ? 8 : 6;
  const leg = legendFor(k, lw, lh);
  const lx = wide ? 4 : 1, ly = wide ? 4 : 5;
  if (state === 'on') { cap.put(inside); cap.put(leg, lx, ly, true); }
  else { cap.put(outline); cap.put(leg, lx, ly); if (state === 'dis') dashed(cap, outline.clone()); }
  return cap;
}

// ---- shoulder caps ------------------------------------------------------------------------------------------------------------------------
export const SHOULDERS = ['l1', 'r1', 'l2', 'r2', 'lb', 'rb', 'lt', 'rt', 'zl', 'zr', 'l3', 'r3', 'l', 'r'];
export function shoulder(k, state) {
  const left = k.startsWith('l') || k === 'zl'; const label = k === 'l' || k === 'r' ? k.toUpperCase() : k.toUpperCase();
  // the left cap: a slab rows 3 to 12 with its top-left corner cut and its right side open to the edge; the right cap is its mirror
  const outline = new Pix(16, 16);
  outline.hline(3, 15, 3).hline(0, 15, 12); outline.set(2, 4).set(1, 5); for (let y = 6; y <= 11; y++) outline.set(0, y); for (let y = 4; y <= 11; y++) outline.set(15, y);
  const body = new Pix(16, 16); for (let y = 3; y <= 12; y++) { let a = 0; if (y === 3) a = 3; else if (y === 4) a = 2; else if (y === 5) a = 1; for (let x = a; x <= 15; x++) body.set(x, y); }
  const leg = label.length === 1 ? text(label, 5, 6) : wordFixed(label, 4, 6, 1);
  const lx = Math.floor((16 - leg.w) / 2) + (left ? 1 : -1);
  const cap = new Pix(16, 16);
  const o = left ? outline : outline.flipX(), b = left ? body : body.flipX();
  if (state === 'on') { cap.put(b); cap.put(leg, lx, 5, true); } else { cap.put(o); cap.put(leg, lx, 5); if (state === 'dis') dashed(cap, o.clone()); }
  return cap;
}

/** A short word in fixed boxes: each character fitted to bw x h, `gap` blank columns between. */
function wordFixed(str, bw, h, gap) { const cs = [...str]; const out = new Pix(cs.length * bw + (cs.length - 1) * gap, h); cs.forEach((c, i) => out.put(text(c, bw, h), i * (bw + gap), 0)); return out; }

// ---- pills --------------------------------------------------------------------------------------------------------------------------------
export const PILLS = ['sel', 'sta', 'fn', 'menu', 'mode', 'home', 'pwr', 'vol', 'ok', 'esc'];
const pillOutline = () => { const p = new Pix(16, 16); p.hline(2, 13, 4).hline(2, 13, 11).set(1, 5).set(2, 5).set(13, 5).set(14, 5).set(1, 10).set(2, 10).set(13, 10).set(14, 10); for (let y = 6; y <= 9; y++) p.set(1, y).set(14, y); return p; };
const pillBody = () => { const p = new Pix(16, 16); p.hline(2, 13, 4).hline(2, 13, 11); for (let y = 5; y <= 10; y++) p.hline(1, 14, y); return p; };
/** `art` is an existing off cap (Pix 16 x 16) whose legend is kept when given. */
export function pill(k, state, offArt) {
  const outline = pillOutline(), body = pillBody(); const cap = new Pix(16, 16);
  let leg = new Pix(16, 16);
  if (offArt) { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) if (offArt.p[y][x] && !outline.p[y][x]) leg.p[y][x] = 1; }
  else {
    const box = { menu: 'menu', home: 'home', pwr: 'power', vol: 'volp', ok: 'check', esc: 'x' }[k];
    const l = k === 'mode' ? text('M', 5, 6) : symbol(box, k === 'vol' ? 8 : 6, 6, false); leg.put(l, Math.floor((16 - l.w) / 2), 5);
  }
  if (state === 'on') { cap.put(body); cap.put(leg, 0, 0, true); } else { cap.put(outline); cap.put(leg); if (state === 'dis') dashed(cap, outline.clone()); }
  return cap;
}

// ---- triggers -----------------------------------------------------------------------------------------------------------------------------
export function trig(side, level) {
  const p = new Pix(16, 16);
  p.hline(5, 12, 1).set(12, 2); for (let y = 3; y <= 14; y++) p.set(3, y).set(12, y); p.hline(3, 12, 14);
  const rows = Math.round(level * 14 / 8);
  for (let i = 0; i < rows; i++) { const y = 14 - i; if (y >= 3) p.hline(3, 12, y); else if (y === 2) p.hline(4, 12, y); else p.hline(5, 12, y); }
  return side === 'l' ? p : p.flipX();
}

// ---- d-pad --------------------------------------------------------------------------------------------------------------------------------
export function dpad(dir) {
  const region = new Pix(16, 16); region.rect(5, 1, 10, 14).rect(1, 5, 14, 10);
  const p = new Pix(16, 16);
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) if (region.p[y][x]) { const edge = !region.get(x - 1, y) || !region.get(x + 1, y) || !region.get(x, y - 1) || !region.get(x, y + 1); if (edge) p.p[y][x] = 1; }
  const fills = { up: [5, 1, 10, 7], down: [5, 8, 10, 14], left: [1, 5, 7, 10], right: [8, 5, 14, 10] };
  const want = dir.match(/up|down|left|right/g) || [];
  for (const d of want) { const [x0, y0, x1, y1] = fills[d]; for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (region.p[y][x]) p.p[y][x] = 1; }
  return p;
}

// ---- stick --------------------------------------------------------------------------------------------------------------------------------
export function stick(ring, ix, iy) {
  const OFF = { '-2': -3, '-1': -2, '0': 0, '1': 2, '2': 3 };
  let dx = OFF[ix], dy = OFF[iy];
  const near = (x0, y0) => { for (let y = y0 - 1; y <= y0 + 4; y++) for (let x = x0 - 1; x <= x0 + 4; x++) if (ring.get(x, y)) return true; return false; };
  while ((dx || dy) && near(6 + dx, 6 + dy)) { if (Math.abs(dx) >= Math.abs(dy)) dx -= Math.sign(dx); else dy -= Math.sign(dy); }
  const p = ring.clone(); p.rect(6 + dx, 6 + dy, 9 + dx, 9 + dy); return p;
}
