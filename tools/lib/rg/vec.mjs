// A tiny vector-to-pixel drawer for the registry glyphs drawn by code (tools/lib/registryrest.mjs). Shapes are described in pixel units
// (floats allowed; pixel (x, y) covers x..x+1, y..y+1) and rasterised by supersampling, so a stroke or a circle comes out the same at every
// size and the families (rings, knobs, caps) stay consistent. Zero dependencies. Deterministic: no random numbers, no clock.

export class Pix {
  constructor(w, h) { this.w = w; this.h = h; this.p = Array.from({ length: h }, () => new Uint8Array(w)); }
  get(x, y) { return x >= 0 && y >= 0 && x < this.w && y < this.h ? this.p[y][x] : 0; }
  set(x, y, v = 1) { if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.p[y][x] = v ? 1 : 0; return this; }
  /** Overlay another Pix at (x0, y0): ink sets, `erase` clears where it has ink. */
  put(o, x0 = 0, y0 = 0, erase = false) { for (let y = 0; y < o.h; y++) for (let x = 0; x < o.w; x++) if (o.p[y][x]) this.set(x0 + x, y0 + y, erase ? 0 : 1); return this; }
  clone() { const c = new Pix(this.w, this.h); for (let y = 0; y < this.h; y++) c.p[y].set(this.p[y]); return c; }
  flipX() { const c = new Pix(this.w, this.h); for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) c.p[y][this.w - 1 - x] = this.p[y][x]; return c; }
  flipY() { const c = new Pix(this.w, this.h); for (let y = 0; y < this.h; y++) c.p[this.h - 1 - y].set(this.p[y]); return c; }
  /** Move everything by (dx, dy), dropping what leaves. */
  shift(dx, dy) { const c = new Pix(this.w, this.h); for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) if (this.p[y][x]) c.set(x + dx, y + dy); return c; }
  bbox() { let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1; for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) if (this.p[y][x]) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } return x1 < 0 ? null : { x0, y0, x1, y1 }; }
  rect(x0, y0, x1, y1, v = 1) { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) this.set(x, y, v); return this; }
  hline(x0, x1, y, v = 1) { return this.rect(x0, y, x1, y, v); }
  vline(x, y0, y1, v = 1) { return this.rect(x, y0, x, y1, v); }
  frame(x0, y0, x1, y1, v = 1) { this.hline(x0, x1, y0, v).hline(x0, x1, y1, v).vline(x0, y0, y1, v).vline(x1, y0, y1, v); return this; }
  /** Art rows: '#' ink, '.' empty, ' ' leaves the pixel alone, 'x' clears. */
  art(rows, x0 = 0, y0 = 0) { rows.forEach((s, j) => { for (let i = 0; i < s.length; i++) { const c = s[i]; if (c === '#') this.set(x0 + i, y0 + j, 1); else if (c === 'x') this.set(x0 + i, y0 + j, 0); else if (c === '.') this.set(x0 + i, y0 + j, this.get(x0 + i, y0 + j)); } }); return this; }
  /** Dot pattern: every other pixel of a rectangle, phase 0 or 1. */
  checker(x0, y0, x1, y1, phase = 0, v = 1) { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (((x + y) & 1) === phase) this.set(x, y, v); return this; }
  /** Rows as bytes for one 8-wide cell at (cx, cy) in cell units. */
  cell(cx, cy) { const rows = []; for (let y = 0; y < 16; y++) { let v = 0; for (let c = 0; c < 8; c++) if (this.get(cx * 8 + c, cy * 16 + y)) v |= 0x80 >> c; rows.push(v); } return rows; }
  toString() { return this.p.map(r => Array.from(r, v => v ? '#' : '.').join('')).join('\n'); }
}

const dseg = (px, py, ax, ay, bx, by) => { const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy; let t = l2 ? ((px - ax) * dx + (py - ay) * dy) / l2 : 0; t = Math.max(0, Math.min(1, t)); const qx = ax + t * dx - px, qy = ay + t * dy - py; return Math.hypot(qx, qy); };
const inPoly = (px, py, pts) => { let c = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [xi, yi] = pts[i], [xj, yj] = pts[j]; if ((yi > py) !== (yj > py) && px < (xj - xi) * (py - yi) / (yj - yi) + xi) c = !c; } return c; };

/** Draw with shapes in order; a later shape with add=false erases. `fn(g)` calls g.line, g.poly, g.disc, g.ring, g.arc, g.rect, g.polyline. */
export function raster(w, h, fn, { thr = 0.5, ss = 6 } = {}) {
  const shapes = [];
  const g = {
    line: (ax, ay, bx, by, wd = 1, add = true) => shapes.push({ add, t: (x, y) => dseg(x, y, ax, ay, bx, by) <= wd / 2 }),
    polyline: (pts, wd = 1, add = true) => { for (let i = 0; i + 1 < pts.length; i++) g.line(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], wd, add); },
    poly: (pts, add = true) => shapes.push({ add, t: (x, y) => inPoly(x, y, pts) }),
    rect: (x0, y0, x1, y1, add = true) => shapes.push({ add, t: (x, y) => x >= x0 && x <= x1 && y >= y0 && y <= y1 }),
    disc: (cx, cy, r, add = true) => shapes.push({ add, t: (x, y) => Math.hypot(x - cx, y - cy) <= r }),
    ellipse: (cx, cy, rx, ry, add = true) => shapes.push({ add, t: (x, y) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1 }),
    ring: (cx, cy, r, wd = 1, add = true) => shapes.push({ add, t: (x, y) => Math.abs(Math.hypot(x - cx, y - cy) - r) <= wd / 2 }),
    /** An arc of a ring from angle a0 to a1 (degrees, 0 = up, clockwise). */
    arc: (cx, cy, r, a0, a1, wd = 1, add = true) => shapes.push({ add, t: (x, y) => {
      if (Math.abs(Math.hypot(x - cx, y - cy) - r) > wd / 2) return false;
      let a = Math.atan2(x - cx, -(y - cy)) * 180 / Math.PI; if (a < 0) a += 360; const lo = ((a0 % 360) + 360) % 360; let hi = ((a1 % 360) + 360) % 360; if (a1 - a0 >= 360) return true;
      return lo <= hi ? a >= lo && a <= hi : a >= lo || a <= hi; } }),
    /** A wedge (pie slice) of a disc from a0 to a1 degrees clockwise from up. */
    pie: (cx, cy, r, a0, a1, add = true) => shapes.push({ add, t: (x, y) => {
      if (Math.hypot(x - cx, y - cy) > r) return false; if (a1 - a0 >= 360) return true;
      let a = Math.atan2(x - cx, -(y - cy)) * 180 / Math.PI; if (a < 0) a += 360; const lo = ((a0 % 360) + 360) % 360, hi = ((a1 % 360) + 360) % 360; return lo <= hi ? a >= lo && a <= hi : a >= lo || a <= hi; } }),
  };
  fn(g);
  const out = new Pix(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let n = 0;
    for (let j = 0; j < ss; j++) for (let i = 0; i < ss; i++) { const sx = x + (i + 0.5) / ss, sy = y + (j + 0.5) / ss; let on = false; for (const s of shapes) if (s.t(sx, sy)) on = s.add; if (on) n++; }
    if (n / (ss * ss) >= thr) out.p[y][x] = 1;
  }
  return out;
}
