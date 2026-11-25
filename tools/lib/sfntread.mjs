// Minimal reader for our own TrueType output, used by tests and the Formats check:
// decodes cmap and glyf and rasterises each glyph back to 8 x 16 rows.
import { readSfnt } from './sfnt.mjs';

export function readFont(buf) {
  const t = readSfnt(buf);
  const numGlyphs = t.maxp.readUInt16BE(4);
  const loca = []; for (let i = 0; i <= numGlyphs; i++) loca.push(t.loca.readUInt32BE(i * 4));
  const cmap = new Map();
  const nst = t.cmap.readUInt16BE(2);
  for (let i = 0; i < nst; i++) {
    const o = t.cmap.readUInt32BE(4 + i * 8 + 4); const fmt = t.cmap.readUInt16BE(o);
    if (fmt === 12) { const ng = t.cmap.readUInt32BE(o + 12); for (let k = 0; k < ng; k++) { const p = o + 16 + k * 12; const s = t.cmap.readUInt32BE(p), e = t.cmap.readUInt32BE(p + 4), g0 = t.cmap.readUInt32BE(p + 8); for (let c = s; c <= e; c++) cmap.set(c, g0 + c - s); } }
  }
  const glyph = gid => {
    const a = loca[gid], b = loca[gid + 1]; if (a === b) return [];
    const d = t.glyf.subarray(a, b); const nc = d.readInt16BE(0);
    const ends = []; for (let i = 0; i < nc; i++) ends.push(d.readUInt16BE(10 + i * 2));
    const np = ends[nc - 1] + 1; let p = 10 + nc * 2; const il = d.readUInt16BE(p); p += 2 + il;
    const flags = []; while (flags.length < np) { const f = d[p++]; flags.push(f); if (f & 8) { let r = d[p++]; while (r--) flags.push(f); } }
    const xs = [], ys = []; let v = 0;
    for (const f of flags) { if (f & 2) { const dx = d[p++]; v += (f & 16) ? dx : -dx; } else if (!(f & 16)) { v += d.readInt16BE(p); p += 2; } xs.push(v); }
    v = 0;
    for (const f of flags) { if (f & 4) { const dy = d[p++]; v += (f & 32) ? dy : -dy; } else if (!(f & 32)) { v += d.readInt16BE(p); p += 2; } ys.push(v); }
    const loops = []; let s = 0; for (const e of ends) { loops.push(xs.slice(s, e + 1).map((x, i) => [x, ys[s + i]])); s = e + 1; }
    return loops;
  };
  const raster = (gid, cw = 8, h = 16, top = 13) => {
    const loops = glyph(gid), rows = new Array(h).fill(0);
    for (let r = 0; r < h; r++) for (let c = 0; c < cw; c++) {
      const x = (c + 0.5) * 64, y = (top - r - 0.5) * 64; let w = 0;
      for (const L of loops) for (let i = 0; i < L.length; i++) {
        const [x1, y1] = L[i], [x2, y2] = L[(i + 1) % L.length];
        if ((y1 <= y) !== (y2 <= y)) { const xi = x1 + (y - y1) * (x2 - x1) / (y2 - y1); if (xi > x) w += y2 > y1 ? 1 : -1; }
      }
      if (w) rows[r] |= 1 << (cw - 1 - c);
    }
    return rows;
  };
  return { tables: t, numGlyphs, cmap, glyph, raster };
}
