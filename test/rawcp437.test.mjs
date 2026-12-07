import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from '../tools/lib/pixels.mjs';

// U+F000 + byte is the raw code page 437 addressing: every byte, U+F001 and U+F002
// included (asked by ansiapps-dos, 2026-12-07), is a copy of that byte's picture.
test('U+F000 + byte copies the code page 437 glyph for all 256 bytes', () => {
  const font = JSON.parse(fs.readFileSync(path.join(ROOT, 'fonts/ansiapps-mono.json'), 'utf8'));
  const cp437 = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/cp437.json'), 'utf8'));
  const pics = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/cp437-pictures.json'), 'utf8'));
  const byCp = new Map(font.glyphs.map(g => [g.cp, g]));
  for (let b = 0; b < 256; b++) {
    const hx = b.toString(16).toUpperCase().padStart(2, '0');
    const raw = byCp.get(0xF000 + b);
    assert.ok(raw, `U+F0${hx} missing`);
    assert.equal(raw.name, 'CP437 BYTE ' + hx);
    if (b === 0) { assert.match(raw.rows, /^0+$/); continue; }
    const u = parseInt(pics[hx] || cp437[hx], 16);
    assert.equal(raw.rows, byCp.get(u).rows, `U+F0${hx} differs from U+${u.toString(16).toUpperCase()}`);
  }
});
