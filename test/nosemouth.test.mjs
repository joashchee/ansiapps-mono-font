import test from 'node:test';
import assert from 'node:assert/strict';
import { allNosemouthParts, nosemouthParts, NOSEMOUTH, composeNoseMouth, parseTiles } from '../tools/lib/portraitparts.mjs';
import { analyse, isPart } from '../tools/lib/portrait.mjs';
import { buildGlyphSet } from '../tools/lib/glyphset.mjs';

test('the nose-and-mouth family is 4 noses x 7 mouths, a left and a right glyph each', () => {
  const parts = allNosemouthParts(); assert.equal(parts.length, NOSEMOUTH.noses.length * (NOSEMOUTH.mouths.length + NOSEMOUTH.lips.length) * 2);
  assert.equal(new Set(parts.map(p => p.name)).size, parts.length);
  assert.ok(parts.every(p => /^portrait\.nosemouth\.[a-z]+_[a-z]+\.[LR]$/.test(p.name)));
});

test('the two halves of a composite meet at the seam, the nose keeps its top row, the mouth ends above row 15, and nothing touches', () => {
  const parts = allNosemouthParts(), by = new Map(parts.map(p => [p.name, p]));
  for (const n of NOSEMOUTH.noses) for (const m of [...NOSEMOUTH.mouths, ...NOSEMOUTH.lips]) {
    const L = by.get(`portrait.nosemouth.${n}_${m}.L`), R = by.get(`portrait.nosemouth.${n}_${m}.R`);
    for (let r = 0; r < 16; r++) assert.equal((L.rows[r] & 1) !== 0, (R.rows[r] & 0x80) !== 0, `${n}_${m}: seam differs on row ${r}`);
    assert.equal(L.rows[15], 0); assert.equal(R.rows[15], 0);
  }
  const small = parseTiles('tile nose a top=0\n' + '.......##.......\n'.repeat(12), 't')[0], bad = parseTiles('tile mouth b top=2\n' + '..############..\n'.repeat(12), 't')[0];
  assert.throws(() => composeNoseMouth(small, bad), /touch/);
});

test('every nose-and-mouth part passes the edge checks against the bridges in the real font', () => {
  const { glyphs, aliases } = buildGlyphSet(), a = analyse([...glyphs.filter(g => g.cp >= 0 && isPart(g)), ...aliases]);
  assert.deepEqual(a.errors, []); assert.deepEqual(a.holes, []); assert.deepEqual(a.kinkedOnly, []); assert.deepEqual(a.mirrorErrors, []);
  assert.ok(a.matrix.some(m => m.a === 'bridge.L' && m.b === 'nosemouth.L' && m.compatible > 0));
});
