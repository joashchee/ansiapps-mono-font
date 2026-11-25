// OpenType (TrueType outlines), WOFF and WOFF2 writers. Pixel-square outlines,
// no hinting, no GSUB/GPOS (the brief forbids ligatures and contextual forms).
import zlib from 'node:zlib';
import { W, H, loadJSON } from './pixels.mjs';
import { glyphId, VERSION } from './glyphset.mjs';

const M = () => loadJSON('src/metrics.json');
const u16 = v => { const b = Buffer.alloc(2); b.writeUInt16BE(v & 0xFFFF); return b; };
const i16 = v => { const b = Buffer.alloc(2); b.writeInt16BE(v); return b; };
const u32 = v => { const b = Buffer.alloc(4); b.writeUInt32BE(v >>> 0); return b; };
const i64 = v => { const b = Buffer.alloc(8); b.writeBigInt64BE(BigInt(v)); return b; };
const cat = (...a) => Buffer.concat(a);
const pad4 = b => b.length % 4 ? cat(b, Buffer.alloc(4 - (b.length % 4))) : b;
export function checksum(b) { const p = pad4(b); let s = 0; for (let i = 0; i < p.length; i += 4) s = (s + p.readUInt32BE(i)) >>> 0; return s; }

// ---- outlines: boundary tracing of the pixel set -----------------------------------
// y-up font units; row r spans y from (13-r-1)*64 to (13-r)*64 (baseline at the bottom of row 12).
export function contours(g, PX = 64, TOP = 13, w = W, h = H) {
  const ink = (r, c) => r >= 0 && r < h && c >= 0 && c < w && ((g.rows[r] >> (w - 1 - c)) & 1);
  const edges = new Map(); // "x,y" -> array of [x2,y2]
  const add = (x1, y1, x2, y2) => { const k = x1 + ',' + y1; if (!edges.has(k)) edges.set(k, []); edges.get(k).push([x2, y2]); };
  for (let r = 0; r < h; r++) for (let c = 0; c < w; c++) {
    if (!ink(r, c)) continue;
    const x0 = c, x1 = c + 1, yT = TOP - r, yB = TOP - r - 1; // grid coords, y up
    if (!ink(r - 1, c)) add(x0, yT, x1, yT);     // top edge, left to right (ink below = on the right)
    if (!ink(r, c + 1)) add(x1, yT, x1, yB);     // right edge, downwards
    if (!ink(r + 1, c)) add(x1, yB, x0, yB);     // bottom edge, right to left
    if (!ink(r, c - 1)) add(x0, yB, x0, yT);     // left edge, upwards
  }
  const loops = [];
  const dirOf = (a, b) => [Math.sign(b[0] - a[0]), Math.sign(b[1] - a[1])];
  while (edges.size) {
    const k0 = edges.keys().next().value;
    const [sx, sy] = k0.split(',').map(Number);
    let cur = [sx, sy]; const pts = [[sx, sy]]; let prevDir = null;
    for (;;) {
      const k = cur[0] + ',' + cur[1];
      const outs = edges.get(k);
      if (!outs) break;
      let pick = 0;
      if (outs.length > 1 && prevDir) {
        // prefer the right turn so diagonally touching pixels stay separate loops
        const score = o => { const d = dirOf(cur, o); const cross = prevDir[0] * d[1] - prevDir[1] * d[0]; return cross < 0 ? 0 : cross === 0 ? 1 : 2; };
        pick = outs.map((o, i) => [score(o), i]).sort((a, b) => a[0] - b[0])[0][1];
      }
      const next = outs.splice(pick, 1)[0];
      if (!outs.length) edges.delete(k);
      prevDir = dirOf(cur, next);
      cur = next;
      if (cur[0] === sx && cur[1] === sy) break;
      pts.push(cur);
    }
    // drop collinear points
    const n = pts.length, keep = [];
    for (let i = 0; i < n; i++) {
      const a = pts[(i + n - 1) % n], b = pts[i], c2 = pts[(i + 1) % n];
      if ((b[0] - a[0]) * (c2[1] - b[1]) - (b[1] - a[1]) * (c2[0] - b[0]) !== 0) keep.push(b);
    }
    loops.push(keep.map(([x, y]) => [x * PX, y * PX]));
  }
  return loops;
}

function glyfData(g, o) {
  const cs = g.cp === -2 ? [] : contours(g, 64, o.top, o.w, o.h);
  if (!cs.length) return Buffer.alloc(0);
  const xs = cs.flat().map(p => p[0]), ys = cs.flat().map(p => p[1]);
  const bb = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
  const parts = [i16(cs.length), i16(bb[0]), i16(bb[1]), i16(bb[2]), i16(bb[3])];
  let n = 0; for (const c of cs) { n += c.length; parts.push(u16(n - 1)); }
  parts.push(u16(0)); // no instructions
  const flags = Buffer.alloc(n, 0x01);
  parts.push(flags);
  let px = 0, py = 0; const xb = [], yb = [];
  for (const c of cs) for (const [x, y] of c) { xb.push(i16(x - px)); yb.push(i16(y - py)); px = x; py = y; }
  parts.push(...xb, ...yb);
  return { data: cat(...parts), bb, n, nc: cs.length };
}

// opt: the 10 x 20 size passes { w: 10, h: 20, top: 15, font: {unitsPerEm, pixel, advance, ascent, descent}, family, ps }.
export function buildSfnt(glyphs, opt = {}) {
  const m = M(), F = opt.font || m.font, PXu = F.pixel;
  const o = { w: opt.w || W, h: opt.h || H, top: opt.top || 13 };
  const created = Math.floor((Date.UTC(2026, 10, 25) - Date.UTC(1904, 0, 1)) / 1000);
  const gl = glyphs.map(g => ({ g, d: glyfData(g, o) }));
  // glyf and loca (long)
  const glyfParts = [], locs = []; let off = 0, maxPts = 0, maxCont = 0;
  let xMin = 1e9, yMin = 1e9, xMax = -1e9, yMax = -1e9, minLsb = 1e9, minRsb = 1e9, xMaxExt = -1e9;
  for (const { d } of gl) {
    locs.push(off);
    if (d.data) { const p = pad4(d.data); glyfParts.push(p); off += p.length; maxPts = Math.max(maxPts, d.n); maxCont = Math.max(maxCont, d.nc);
      xMin = Math.min(xMin, d.bb[0]); yMin = Math.min(yMin, d.bb[1]); xMax = Math.max(xMax, d.bb[2]); yMax = Math.max(yMax, d.bb[3]);
      minLsb = Math.min(minLsb, d.bb[0]); minRsb = Math.min(minRsb, F.advance - d.bb[2]); xMaxExt = Math.max(xMaxExt, d.bb[2]); }
  }
  locs.push(off);
  if (xMin > xMax) { xMin = yMin = xMax = yMax = 0; minLsb = minRsb = xMaxExt = 0; }
  const glyf = cat(...glyfParts), loca = cat(...locs.map(u32));
  const n = glyphs.length;
  const hmtx = cat(...gl.map(({ d }) => cat(u16(F.advance), i16(d.data ? d.bb[0] : 0))));
  const head = cat(u32(0x00010000), u32(0x00001999 /* 0.1 */), u32(0), u32(0x5F0F3CF5), u16(0x0003), u16(F.unitsPerEm),
    i64(created), i64(created), i16(xMin), i16(yMin), i16(xMax), i16(yMax), u16(0), u16(16), i16(2), i16(1), i16(0));
  const hhea = cat(u32(0x00010000), i16(F.ascent), i16(-F.descent), i16(0), u16(F.advance), i16(minLsb), i16(minRsb), i16(xMaxExt),
    i16(1), i16(0), i16(0), i16(0), i16(0), i16(0), i16(0), i16(0), u16(n));
  const maxp = cat(u32(0x00010000), u16(n), u16(maxPts), u16(maxCont), u16(0), u16(0), u16(1), u16(0), u16(0), u16(0), u16(0), u16(0), u16(0), u16(0), u16(0));
  // cmap
  const cps = glyphs.map((g, i) => [g.cp, i]).filter(([cp]) => cp >= 0);
  const segs = []; for (const [cp, gid] of cps) { if (cp > 0xFFFF) continue; const s = segs[segs.length - 1]; if (s && cp === s.end + 1 && gid === s.gid0 + (cp - s.start)) s.end = cp; else segs.push({ start: cp, end: cp, gid0: gid }); }
  segs.push({ start: 0xFFFF, end: 0xFFFF, gid0: 0, last: true });
  const sc = segs.length, sr = 2 ** Math.floor(Math.log2(sc));
  const f4 = cat(u16(4), u16(16 + sc * 8), u16(0), u16(sc * 2), u16(sr * 2), u16(Math.log2(sr)), u16(sc * 2 - sr * 2),
    ...segs.map(s => u16(s.end)), u16(0), ...segs.map(s => u16(s.start)), ...segs.map(s => u16(s.last ? 1 : (s.gid0 - s.start) & 0xFFFF)), ...segs.map(() => u16(0)));
  const groups = []; for (const [cp, gid] of cps) { const s = groups[groups.length - 1]; if (s && cp === s.end + 1 && gid === s.gid0 + (cp - s.start)) s.end = cp; else groups.push({ start: cp, end: cp, gid0: gid }); }
  const f12 = cat(u16(12), u16(0), u32(16 + groups.length * 12), u32(0), u32(groups.length), ...groups.map(s => cat(u32(s.start), u32(s.end), u32(s.gid0))));
  const recs = [[0, 3, 4], [0, 4, 12], [3, 1, 4], [3, 10, 12]];
  const hdr = 4 + recs.length * 8, o4 = hdr, o12 = hdr + f4.length;
  const cmap = cat(u16(0), u16(recs.length), ...recs.map(([p, e, f]) => cat(u16(p), u16(e), u32(f === 4 ? o4 : o12))), f4, f12);
  // name
  const fam = opt.family || m.names.working, ps = opt.ps || fam.replace(/ /g, '') + '-Regular';
  const strings = { 0: `Copyright (c) 2026 ANSI Apps. Reserved Font Name "${m.names.reservedFontName}".`, 1: fam, 2: 'Regular', 3: `${fam} ${VERSION}`, 4: fam, 5: `Version ${VERSION}`, 6: ps,
    13: 'This Font Software is licensed under the SIL Open Font License, Version 1.1.', 14: 'https://openfontlicense.org' };
  const ids = Object.keys(strings).map(Number).sort((a, b) => a - b);
  let so = 0; const nrec = [], sdat = [];
  for (const id of ids) { const b = Buffer.from(strings[id], 'utf16le').swap16(); nrec.push(cat(u16(3), u16(1), u16(0x409), u16(id), u16(b.length), u16(so))); sdat.push(b); so += b.length; }
  const name = cat(u16(0), u16(ids.length), u16(6 + ids.length * 12), ...nrec, ...sdat);
  // post 2
  const gnames = glyphs.map(glyphId); const custom = []; const idx = gnames.map((nm, i) => { if (i === 0) return 0; custom.push(Buffer.concat([Buffer.from([nm.length]), Buffer.from(nm, 'latin1')])); return 258 + custom.length - 1; });
  const post = cat(u32(0x00020000), u32(0), i16(-96), i16(64), u32(1), u32(0), u32(0), u32(0), u32(0), u16(n), ...idx.map(u16), ...custom);
  // OS/2 v4
  const has = (a, b) => glyphs.some(g => g.cp >= a && g.cp <= b);
  const bits = [0, 0, 0, 0]; const setBit = k => { bits[k >> 5] |= (1 << (k & 31)); };
  if (has(0x20, 0x7E)) setBit(0); if (has(0xA0, 0xFF)) setBit(1); if (has(0x100, 0x17F)) setBit(2);
  if (has(0x2500, 0x257F)) setBit(43); if (has(0x2580, 0x259F)) setBit(44); if (has(0x25A0, 0x25FF)) setBit(45); if (has(0x2800, 0x28FF)) setBit(82);
  const cpsAll = cps.map(c => c[0]).filter(c => c <= 0xFFFF);
  const os2 = cat(u16(4), i16(F.advance), u16(400), u16(5), u16(0), i16(F.unitsPerEm / 2), i16(F.unitsPerEm / 2), i16(0), i16(F.unitsPerEm / 8),
    i16(F.unitsPerEm / 2), i16(F.unitsPerEm / 2), i16(0), i16(F.unitsPerEm / 4), i16(64), i16(256), i16(0), Buffer.alloc(10), ...bits.map(u32), Buffer.from('ANSI', 'latin1'),
    u16(0x0040 | 0x80), u16(Math.min(...cpsAll)), u16(Math.max(...cpsAll)), i16(F.ascent), i16(-F.descent), i16(0), u16(F.ascent), u16(F.descent),
    u32(1), u32(0), i16(o.w === 10 ? 10 * PXu : 8 * PXu), i16(o.w === 10 ? 12 * PXu : 10 * PXu), u16(0), u16(0x20), u16(1));
  const gasp = cat(u16(0), u16(1), u16(0xFFFF), u16(0x0001));
  const tables = { 'OS/2': os2, cmap, gasp, glyf, head, hhea, hmtx, loca, maxp, name, post };
  return assembleSfnt(tables);
}

export function assembleSfnt(tables) {
  const tags = Object.keys(tables).sort();
  const nt = tags.length, sr = 2 ** Math.floor(Math.log2(nt));
  const parts = [u32(0x00010000), u16(nt), u16(sr * 16), u16(Math.log2(sr)), u16(nt * 16 - sr * 16)];
  let off = 12 + nt * 16; const body = [];
  const ent = {};
  for (const t of tags) { const d = tables[t]; ent[t] = { off, len: d.length, sum: checksum(d) }; off += pad4(d).length; }
  for (const t of tags) parts.push(Buffer.from(t, 'latin1'), u32(ent[t].sum), u32(ent[t].off), u32(ent[t].len));
  for (const t of tags) body.push(pad4(tables[t]));
  let file = cat(...parts, ...body);
  const adj = (0xB1B0AFBA - checksum(file)) >>> 0;
  const ho = ent.head.off + 8; file.writeUInt32BE(adj, ho);
  return file;
}

export function readSfnt(buf) {
  const nt = buf.readUInt16BE(4), t = {};
  for (let i = 0; i < nt; i++) { const o = 12 + i * 16; t[buf.toString('latin1', o, o + 4)] = buf.subarray(buf.readUInt32BE(o + 8), buf.readUInt32BE(o + 8) + buf.readUInt32BE(o + 12)); }
  return t;
}

export function toWoff(sfnt) {
  const nt = sfnt.readUInt16BE(4);
  const dir = []; for (let i = 0; i < nt; i++) { const o = 12 + i * 16; dir.push({ tag: sfnt.toString('latin1', o, o + 4), sum: sfnt.readUInt32BE(o + 4), off: sfnt.readUInt32BE(o + 8), len: sfnt.readUInt32BE(o + 12) }); }
  let off = 44 + nt * 20; const ents = [], data = [];
  for (const d of dir) {
    const raw = sfnt.subarray(d.off, d.off + d.len); let c = zlib.deflateSync(raw, { level: 9 }); if (c.length >= raw.length) c = raw;
    const p = pad4(c); ents.push(cat(Buffer.from(d.tag, 'latin1'), u32(off), u32(c.length), u32(d.len), u32(d.sum))); data.push(p); off += p.length;
  }
  const flavor = sfnt.readUInt32BE(0);
  return cat(Buffer.from('wOFF'), u32(flavor), u32(off), u16(nt), u16(0), u32(sfnt.length), u16(0), u16(1), u32(0), u32(0), u32(0), u32(0), u32(0), ...ents, ...data);
}

const WOFF2_TAGS = ['cmap', 'head', 'hhea', 'hmtx', 'maxp', 'name', 'OS/2', 'post', 'cvt ', 'fpgm', 'glyf', 'loca', 'prep', 'CFF ', 'VORG', 'EBDT', 'EBLC', 'gasp'];
const base128 = v => { const out = []; let started = false; for (let s = 28; s >= 0; s -= 7) { const x = (v >>> s) & 0x7F; if (x || started || s === 0) { started = true; out.push(s ? x | 0x80 : x); } } return Buffer.from(out); };

export function toWoff2(sfnt) {
  const t = readSfnt(sfnt);
  const order = ['cmap', 'head', 'hhea', 'hmtx', 'maxp', 'name', 'OS/2', 'post', 'gasp', 'glyf', 'loca'].filter(x => t[x]);
  const dir = [], raw = [];
  for (const tag of order) {
    const idx = WOFF2_TAGS.indexOf(tag);
    const flag = (tag === 'glyf' || tag === 'loca') ? (idx | (3 << 6)) : idx; // transform version 3 = null transform
    dir.push(cat(Buffer.from([flag]), base128(t[tag].length))); raw.push(t[tag]);
  }
  const comp = zlib.brotliCompressSync(cat(...raw), { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 11, [zlib.constants.BROTLI_PARAM_MODE]: zlib.constants.BROTLI_MODE_GENERIC, [zlib.constants.BROTLI_PARAM_LGWIN]: 22, [zlib.constants.BROTLI_PARAM_SIZE_HINT]: cat(...raw).length } });
  const dirBuf = cat(...dir);
  const hdrLen = 48 + dirBuf.length + comp.length;
  const total = pad4(Buffer.alloc(hdrLen)).length;
  return cat(Buffer.from('wOF2'), u32(0x00010000), u32(total), u16(order.length), u16(0), u32(sfnt.length), u32(comp.length), u16(0), u16(1), u32(0), u32(0), u32(0), u32(0), u32(0), dirBuf, comp, Buffer.alloc(total - hdrLen));
}
