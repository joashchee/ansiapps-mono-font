import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from '../tools/lib/pixels.mjs';
import { buildAll20 } from '../tools/build10x20.mjs';
import { parseThemeHeader, parseBdf20 } from '../tools/lib/scaledfmt.mjs';

const built = buildAll20();
const by = new Map(built.glyphs.map(g => [g.cp, g]));
const bit = (g, r, c) => (g.rows[r] >> (9 - c)) & 1;

test('10 x 20 build is deterministic and the checked-in files match', () => {
  const again = buildAll20();
  for (const [k, b] of Object.entries(built.files)) {
    assert.ok(b.equals(again.files[k]), k + ' differs between builds');
    assert.ok(fs.readFileSync(path.join(ROOT, 'fonts', '10x20', k)).equals(b), k + ' is stale; run node tools/build10x20.mjs');
  }
});

test('theme header and BDF read back to the same bitmaps', () => {
  const h = parseThemeHeader(built.files['ansiapps_mono10x20.h'].toString());
  const b = parseBdf20(built.files['AnsiappsMono10x20-Regular.bdf'].toString('ascii'));
  for (const g of built.glyphs) { if (g.cp < 0) continue; assert.deepEqual(h.get(g.cp), g.rows, 'header U+' + g.cp.toString(16)); assert.deepEqual(b.get(g.cp), g.rows, 'bdf U+' + g.cp.toString(16)); }
});

test('every glyph is 20 rows of at most 10 bits', () => {
  for (const g of built.glyphs) { assert.equal(g.rows.length, 20); for (const v of g.rows) assert.ok(v >= 0 && v < 1024); }
});

test('text metrics: baseline row 15, capitals rows 3-14, x-height 10, 1 pixel stems stay 1 pixel', () => {
  const rowsOf = cp => { const g = by.get(cp), r = []; for (let y = 0; y < 20; y++) if (g.rows[y]) r.push(y); return [r[0], r[r.length - 1]]; };
  assert.deepEqual(rowsOf(0x48), [3, 14]);  // H
  assert.deepEqual(rowsOf(0x78), [5, 14]);  // x
  assert.deepEqual(rowsOf(0x6F), [5, 14]);  // o
  const l = by.get(0x49); // I: serifs, a 1 pixel stem
  const stem = []; for (let c = 0; c < 10; c++) if (bit(l, 8, c)) stem.push(c);
  assert.equal(stem.length, 1);
});

test('tiling glyphs: halves and quarters are exact, light box lines 1 pixel, heavy 2 centred, lines meet across cells', () => {
  const full = by.get(0x2588), top = by.get(0x2580), left = by.get(0x258C);
  for (let y = 0; y < 20; y++) for (let c = 0; c < 10; c++) { assert.equal(bit(full, y, c), 1); assert.equal(bit(top, y, c), y < 10 ? 1 : 0); assert.equal(bit(left, y, c), c < 5 ? 1 : 0); }
  const light = by.get(0x2502), heavy = by.get(0x2503), h = by.get(0x2500);
  for (let y = 0; y < 20; y++) { assert.deepEqual([...Array(10).keys()].filter(c => bit(light, y, c)), [4]); assert.deepEqual([...Array(10).keys()].filter(c => bit(heavy, y, c)), [4, 5]); }
  for (let c = 0; c < 10; c++) assert.deepEqual([...Array(20).keys()].filter(y => bit(h, y, c)), [9]);
  const cross = by.get(0x253C); for (let y = 0; y < 20; y++) assert.ok(bit(cross, y, 4)); for (let c = 0; c < 10; c++) assert.ok(bit(cross, 9, c));
});

test('the eighth blocks grow in Unicode order: lower U+2581 to U+2588, left U+258F to U+2588', () => {
  const ink = cp => by.get(cp).rows.reduce((n, _, y) => n + [...Array(10).keys()].filter(c => bit(by.get(cp), y, c)).length, 0);
  for (let n = 2; n <= 8; n++) {
    assert.ok(ink(0x2580 + n) > ink(0x2580 + n - 1), 'lower ' + n);
    assert.ok(ink(0x2590 - n) > ink(0x2590 - n + 1), 'left ' + n);
  }
  for (let y = 0; y < 20; y++) assert.equal(bit(by.get(0x258F), y, 9), 0); // one eighth leaves the right of the cell empty
});

import { readFont } from '../tools/lib/sfntread.mjs';
import { readSfnt } from '../tools/lib/sfnt.mjs';
import { parsePsf20 } from '../tools/lib/scaledfmt.mjs';
import zlib from 'node:zlib';

test('10 x 20 TrueType: every glyph rasterises back to its bitmap, cmap complete, metrics sane', () => {
  const f = readFont(built.files['AnsiappsMono10x20-Regular.ttf']);
  assert.equal(f.numGlyphs, built.glyphs.length);
  built.glyphs.forEach((g, i) => {
    if (g.cp >= 0) assert.equal(f.cmap.get(g.cp), i, 'cmap U+' + g.cp.toString(16));
    assert.deepEqual(f.raster(i, 10, 20, 15), g.rows, 'glyph ' + g.cp.toString(16));
  });
  const t = f.tables;
  assert.equal(t.head.readUInt16BE(18), 1280); // unitsPerEm
  assert.equal(t.hmtx.readUInt16BE(0), 640);    // advance = 10 pixels
  assert.equal(t.hhea.readInt16BE(4), 960); assert.equal(t.hhea.readInt16BE(6), -320);
});

test('10 x 20 WOFF and WOFF2 carry the TrueType tables', () => {
  const ttf = built.files['AnsiappsMono10x20-Regular.ttf'], t = readSfnt(ttf);
  const w = built.files['AnsiappsMono10x20-Regular.woff'];
  assert.equal(w.toString('latin1', 0, 4), 'wOFF');
  for (let i = 0; i < w.readUInt16BE(12); i++) {
    const o = 44 + i * 20, tag = w.toString('latin1', o, o + 4), off = w.readUInt32BE(o + 4), cl = w.readUInt32BE(o + 8), ol = w.readUInt32BE(o + 12);
    const d = w.subarray(off, off + cl); assert.ok((cl < ol ? zlib.inflateSync(d) : d).equals(t[tag]), tag);
  }
  const w2 = built.files['AnsiappsMono10x20-Regular.woff2'];
  assert.equal(w2.toString('latin1', 0, 4), 'wOF2'); assert.equal(w2.readUInt32BE(16), ttf.length);
});

test('10 x 20 PSF and Rust table agree with the bitmaps', () => {
  const psf = parsePsf20(built.files['AnsiappsMono10x20-Regular.psf']);
  assert.equal(psf.length, built.glyphs.length);
  psf.forEach((p, i) => { assert.deepEqual(p.rows, built.glyphs[i].rows); if (built.glyphs[i].cp >= 0) assert.deepEqual(p.cps, [built.glyphs[i].cp]); });
  const rs = built.files['ansiapps_mono10x20.rs'].toString();
  const m = [...rs.matchAll(/Glyph \{ cp: 0x([0-9A-F]+), name: "[^"]*", rows: \[([^\]]*)\] \}/g)];
  assert.equal(m.length, built.glyphs.filter(g => g.cp >= 0).length);
  for (const [, cp, rows] of m) assert.deepEqual(rows.split(', ').map(s => parseInt(s, 16)), by.get(parseInt(cp, 16)).rows);
  assert.ok(m.every((x, i) => i === 0 || parseInt(x[1], 16) > parseInt(m[i - 1][1], 16)), 'sorted');
});
