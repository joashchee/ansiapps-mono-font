import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from '../tools/lib/pixels.mjs';
import { makePortrait, SIZE } from '../tools/portrait/corpus.mjs';
import { existingGlyphs, cellsOf, maskError, fitCell, NPX } from '../tools/portrait/fit.mjs';

test('a portrait is the same for the same seed and 64 x 64 true colour', () => {
  const a = makePortrait(7), b = makePortrait(7), c = makePortrait(8);
  assert.equal(a.px.length, SIZE * SIZE * 3);
  assert.deepEqual(Buffer.from(a.px), Buffer.from(b.px));
  assert.notDeepEqual(Buffer.from(a.px), Buffer.from(c.px));
});

test('the closed-form cost of a glyph equals the error with the mean ink and paper colours', () => {
  const glyphs = existingGlyphs(), cell = cellsOf(makePortrait(3).px)[10];
  for (const g of glyphs.slice(40, 400).filter((_, i) => i % 17 === 0)) {
    let a = [0, 0, 0], b = [0, 0, 0]; const ink = new Uint8Array(NPX); for (const i of g.ink) ink[i] = 1;
    const m = g.n, n = NPX - m; for (let i = 0; i < NPX; i++) for (let k = 0; k < 3; k++) (ink[i] ? a : b)[k] += cell.px[i * 3 + k];
    const fg = a.map(v => (m ? v / m : 0)), bg = b.map(v => (n ? v / n : 0));
    let e = 0; for (let i = 0; i < NPX; i++) for (let k = 0; k < 3; k++) { const d = cell.px[i * 3 + k] - (ink[i] ? fg[k] : bg[k]); e += d * d; }
    assert.ok(Math.abs(e - maskError(cell, g.ink)) < 1e-6 * Math.max(1, e), `glyph U+${g.cp.toString(16)}`);
  }
});

test('a cell made from a glyph and two colours is fitted with no error', () => {
  const glyphs = existingGlyphs(), g = glyphs.find(x => x.cp === 0x2580), px = new Float64Array(NPX * 3); const ink = new Uint8Array(NPX); for (const i of g.ink) ink[i] = 1;
  for (let i = 0; i < NPX; i++) { const c = ink[i] ? [200, 30, 40] : [10, 90, 160]; for (let k = 0; k < 3; k++) px[i * 3 + k] = c[k]; }
  const r = fitCell({ px }, glyphs); assert.ok(r.err < 1e-9); assert.deepEqual(r.fg.concat(r.bg).length, 6);
});

test('the committed gap analysis is internally consistent', () => {
  const j = JSON.parse(fs.readFileSync(path.join(ROOT, 'portrait', 'gap-analysis.json'), 'utf8'));
  assert.equal(j.corpus.cells, j.corpus.portraits * 32);
  assert.ok(j.withinTolerance.all <= j.upperBoundTwoColour && j.upperBoundTwoColour <= j.corpus.cells);
  assert.ok(j.gainCurveHeldOut.length === j.gainCurveTrain.length && j.gainCurveHeldOut.at(-1) <= j.heldOutCells);
});

test('the hand-drawn portraits all load as 64 x 64 and differ from each other', async () => {
  const { loadHand } = await import('../tools/portrait/hand.mjs');
  const hand = loadHand(); assert.ok(hand.length >= 12);
  const seen = new Set(hand.map(h => Buffer.from(h.px).toString('hex'))); assert.equal(seen.size, hand.length);
  for (const h of hand) assert.equal(h.px.length, SIZE * SIZE * 3);
});
