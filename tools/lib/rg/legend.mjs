// Small legends for keycaps, pills and caps: the font's own ASCII letters (src/glyphs/ascii.glyphs, drawn here) shrunk by a box filter
// and a threshold. No other font is read.
import { loadSourceGlyphs } from '../pixels.mjs';
import { Pix } from './vec.mjs';

let M;
const src = () => (M ??= new Map(loadSourceGlyphs().map(g => [g.cp, g])));
const SRC_BASE = 13; // the glyph's baseline: the bottom edge of row 12

function srcPix(ch) {
  const g = src().get(ch.codePointAt(0)); if (!g) throw new Error('legend: no glyph for ' + ch);
  const p = new Pix(8, 16); for (let y = 0; y < 16; y++) for (let x = 0; x < 8; x++) if ((g.rows[y] >> (7 - x)) & 1) p.p[y][x] = 1; return p;
}

/** One character shrunk: sx, sy are the scale factors; `baseDst` is the row boundary where the baseline lands. Returns a Pix of 8 x 16 and its ink box. */
export function legendChar(ch, { sx = 1, sy = 0.6, thr = 0.34, baseDst = 10, trim = true } = {}) {
  const s = srcPix(ch), bb = s.bbox(); if (!bb) return { pix: new Pix(8, 16), box: null };
  const cs = (bb.x0 + bb.x1 + 1) / 2, out = new Pix(8, 16);
  for (let ty = 0; ty < 16; ty++) {
    const a = SRC_BASE + (ty - baseDst) / sy, b = SRC_BASE + (ty + 1 - baseDst) / sy;
    for (let tx = 0; tx < 8; tx++) {
      const c = cs + (tx - 4) / sx, d = cs + (tx + 1 - 4) / sx; let ink = 0;
      for (let r = Math.max(0, Math.floor(a)); r < Math.min(16, Math.ceil(b)); r++) { const ov = Math.min(r + 1, b) - Math.max(r, a); if (ov <= 0) continue;
        for (let k = Math.max(0, Math.floor(c)); k < Math.min(8, Math.ceil(d)); k++) { const oc = Math.min(k + 1, d) - Math.max(k, c); if (oc > 0 && s.p[r][k]) ink += ov * oc; } }
      if (ink / ((b - a) * (d - c)) >= thr) out.p[ty][tx] = 1;
    }
  }
  return { pix: out, box: out.bbox() };
}

/** A word: characters side by side with `gap` blank columns, each trimmed to its ink. Returns a Pix of width w and 16 rows, baseline at baseDst. */
export function legendWord(str, opts = {}) {
  const gap = opts.gap ?? 1; const parts = [...str].map(ch => legendChar(ch, opts));
  const space = opts.space ?? 2;
  let w = 0; for (const [i, p] of parts.entries()) { w += p.box ? p.box.x1 - p.box.x0 + 1 : space; if (i) w += gap; }
  const out = new Pix(w, 16); let x = 0;
  parts.forEach((p, i) => { if (i) x += gap; if (p.box) { for (let y = 0; y < 16; y++) for (let c = p.box.x0; c <= p.box.x1; c++) if (p.pix.p[y][c]) out.p[y][x + c - p.box.x0] = 1; x += p.box.x1 - p.box.x0 + 1; } else x += space; });
  return out;
}
