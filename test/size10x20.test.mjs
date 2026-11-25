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
