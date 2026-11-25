import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { ROOT } from '../tools/lib/pixels.mjs';
import { buildAll } from '../tools/build.mjs';
import { checksum, readSfnt } from '../tools/lib/sfnt.mjs';
import { readFont } from '../tools/lib/sfntread.mjs';
import { parseBdf, parsePsf2, parsePcf } from '../tools/lib/bitmapfmt.mjs';

const built = buildAll();
const fontsDir = path.join(ROOT, 'fonts');

test('build is deterministic (twice in a row)', () => {
  const again = buildAll();
  for (const k of Object.keys(built.files)) assert.ok(built.files[k].equals(again.files[k]), k + ' differs between two builds');
});

test('checked-in fonts/ match a fresh build byte for byte', () => {
  for (const [k, b] of Object.entries(built.files)) {
    const f = path.join(fontsDir, k);
    assert.ok(fs.existsSync(f), k + ' missing; run node tools/build.mjs');
    const disk = fs.readFileSync(f);
    if (k.endsWith('.woff2')) {
      // brotli output can differ between Node versions; compare the decoded payload
      const dec = x => zlib.brotliDecompressSync(x.subarray(x.readUInt32BE(0) ? 0 : 0).subarray(48 + dirLen(x)));
      assert.ok(dec(disk).equals(dec(b)), k + ' payload differs');
    } else assert.ok(disk.equals(b), k + ' is stale; run node tools/build.mjs');
  }
});
function dirLen(b) { let p = 48; const n = b.readUInt16BE(12); for (let i = 0; i < n; i++) { const fl = b[p++]; if ((fl & 63) === 63) p += 4; while (b[p++] & 0x80); } return p - 48; }

test('TrueType: table sizes, checksums, adjustment', () => {
  const ttf = built.files['AnsiappsMono-Regular.ttf'];
  const t = readSfnt(ttf);
  assert.equal(t.head.length, 54); assert.equal(t.hhea.length, 36); assert.equal(t.maxp.length, 32); assert.equal(t['OS/2'].length, 96);
  assert.deepEqual(Object.keys(t).sort(), ['OS/2', 'cmap', 'gasp', 'glyf', 'head', 'hhea', 'hmtx', 'loca', 'maxp', 'name', 'post']);
  assert.equal(checksum(ttf), 0xB1B0AFBA);
  const nt = ttf.readUInt16BE(4);
  for (let i = 0; i < nt; i++) { const o = 12 + i * 16, tag = ttf.toString('latin1', o, o + 4); let d = ttf.subarray(ttf.readUInt32BE(o + 8), ttf.readUInt32BE(o + 8) + ttf.readUInt32BE(o + 12)); if (tag === 'head') { d = Buffer.from(d); d.writeUInt32BE(0, 8); } assert.equal(checksum(d), ttf.readUInt32BE(o + 4), tag); }
  assert.equal(t.hmtx.length, 4 * t.maxp.readUInt16BE(4));
});

test('TrueType: every glyph rasterises back to its pixel source', () => {
  const f = readFont(built.files['AnsiappsMono-Regular.ttf']);
  assert.equal(f.numGlyphs, built.glyphs.length);
  built.glyphs.forEach((g, i) => {
    if (g.cp >= 0) assert.equal(f.cmap.get(g.cp), i, 'cmap U+' + g.cp.toString(16));
    assert.deepEqual(f.raster(i), Array.from(g.rows), 'glyph ' + g.cp.toString(16));
  });
});

test('WOFF and WOFF2 carry the same tables as the TrueType', () => {
  const ttf = built.files['AnsiappsMono-Regular.ttf'], t = readSfnt(ttf);
  const w = built.files['AnsiappsMono-Regular.woff'];
  assert.equal(w.toString('latin1', 0, 4), 'wOFF');
  const n = w.readUInt16BE(12);
  for (let i = 0; i < n; i++) { const o = 44 + i * 20; const tag = w.toString('latin1', o, o + 4), off = w.readUInt32BE(o + 4), cl = w.readUInt32BE(o + 8), ol = w.readUInt32BE(o + 12);
    let d = w.subarray(off, off + cl); if (cl < ol) d = zlib.inflateSync(d); assert.ok(d.equals(t[tag]), 'woff ' + tag); }
  const w2 = built.files['AnsiappsMono-Regular.woff2'];
  assert.equal(w2.toString('latin1', 0, 4), 'wOF2'); assert.equal(w2.readUInt32BE(8), w2.length);
  const plain = zlib.brotliDecompressSync(w2.subarray(48 + dirLen(w2), 48 + dirLen(w2) + w2.readUInt32BE(20)));
  assert.equal(plain.length, ['cmap', 'head', 'hhea', 'hmtx', 'maxp', 'name', 'OS/2', 'post', 'gasp', 'glyf', 'loca'].reduce((a, k) => a + t[k].length, 0));
});

test('no GSUB, GPOS, scripts or executables in the font', () => {
  const t = readSfnt(built.files['AnsiappsMono-Regular.ttf']);
  for (const bad of ['GSUB', 'GPOS', 'GDEF', 'fpgm', 'prep', 'cvt ', 'SVG ', 'CFF ', 'COLR', 'CBDT']) assert.ok(!(bad in t), bad);
  assert.ok(!t.name.includes(Buffer.from('<script')));
});

test('BDF, PSF, PCF and Rust agree with the source', () => {
  const bdf = parseBdf(built.files['AnsiappsMono-Regular.bdf'].toString('ascii'));
  assert.equal(bdf.length, built.glyphs.length);
  bdf.forEach((b, i) => assert.deepEqual(b.rows, Array.from(built.glyphs[i].rows)));
  const psf = parsePsf2(built.files['AnsiappsMono-Regular.psf']);
  psf.forEach((p, i) => { assert.deepEqual(p.rows, Array.from(built.glyphs[i].rows)); if (built.glyphs[i].cp >= 0) assert.deepEqual(p.cps, [built.glyphs[i].cp]); });
  const pcf = parsePcf(built.files['AnsiappsMono-Regular.pcf']);
  for (const g of built.glyphs) if (g.cp >= 0 && g.cp <= 0xFFFF) assert.deepEqual(pcf.get(g.cp), Array.from(g.rows), 'pcf ' + g.cp.toString(16));
  const rs = built.files['ansiapps_mono.rs'].toString();
  for (const g of built.glyphs.filter(g => g.cp >= 0)) assert.ok(rs.includes(`cp: 0x${g.cp.toString(16).toUpperCase()},`) );
  assert.equal((rs.match(/Glyph \{ cp:/g) || []).length, built.glyphs.length - 1);
  const json = JSON.parse(built.files['ansiapps-mono.json']);
  assert.equal(json.glyphs.length, built.glyphs.length - 1);
});

import { runChecks, formatReport } from '../tools/check.mjs';
test('the checks have no FAIL (SKIP and INFO are allowed)', () => {
  const { text, counts } = formatReport(runChecks());
  assert.equal(counts.FAIL, 0, text.split('\n').filter(l => l.startsWith('FAIL')).join('\n'));
  assert.ok(text.trimEnd().endsWith('end'));
});
