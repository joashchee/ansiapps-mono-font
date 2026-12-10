import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from '../tools/lib/pixels.mjs';
import { buildCp437, cp437Chars } from '../tools/buildcp437.mjs';

const files = buildCp437();
const font = f => new Map(JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8')).glyphs.map(g => [g.cp, g.rows]));
const chars = cp437Chars();

test('fonts/cp437/ matches a fresh build', () => {
  assert.deepEqual(fs.readdirSync(path.join(ROOT, 'fonts/cp437')).sort(), Object.keys(files).sort());
  for (const [n, b] of Object.entries(files)) assert.ok(fs.readFileSync(path.join(ROOT, 'fonts/cp437', n)).equals(b), n);
});

test('8 x 16: .F16 and .PSF hold the font\'s own glyph for every byte', () => {
  const by = font('fonts/ansiapps-mono.json'), f16 = files['ANSICP437.F16'], psf = files['ANSICP437.PSF'];
  assert.equal(f16.length, 4096);
  assert.ok(psf.subarray(4, 4100).equals(f16));
  assert.equal(psf.length, 4 + 4096 + 1024);
  for (let b = 0; b < 256; b++) assert.equal(f16.subarray(b * 16, b * 16 + 16).toString('hex'), by.get(b ? chars[b] : 0xF000).toLowerCase(), 'byte ' + b);
});

test('10 x 20: .F20 and .PSF hold the 10 x 20 font\'s glyph for every byte', () => {
  const by = font('fonts/10x20/ansiapps-mono10x20.json'), f20 = files['ANSICP437.F20'];
  assert.equal(f20.length, 256 * 40);
  assert.ok(files['ANSICP437-10X20.PSF'].subarray(32, 32 + f20.length).equals(f20));
  for (let b = 0; b < 256; b++) {
    const rows = Array.from({ length: 20 }, (_, r) => (f20.readUInt16BE(b * 40 + r * 2) >> 6).toString(16).padStart(3, '0')).join('');
    assert.equal(rows, by.get(b ? chars[b] : 0xF000).toLowerCase(), 'byte ' + b);
  }
});
