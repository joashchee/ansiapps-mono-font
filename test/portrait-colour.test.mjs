import test from 'node:test';
import assert from 'node:assert/strict';
import { deltaE, hairOk, fixHair, lab } from '../tools/lib/portraitcolour.mjs';

const h = x => [(x >> 16) & 255, (x >> 8) & 255, x & 255];

test('delta E is zero for the same colour and large between black and white', () => {
  assert.equal(deltaE(h(0xD79B6E), h(0xD79B6E)), 0);
  assert.ok(deltaE([0, 0, 0], [255, 255, 255]) > 99);
  assert.ok(Math.abs(lab([255, 255, 255])[0] - 100) < 0.01);
});

test('hair too close to the skin tone fails the rule; ordinary hair passes it', () => {
  const pale = h(0xF6D2B0), tan = h(0xC9A27E), dark = h(0x5E3B28);
  assert.equal(hairOk(h(0x1E1A1A), pale), true);        // black on pale
  assert.equal(hairOk(h(0xA63A2A), pale), true);        // red on pale
  assert.equal(hairOk(h(0xD9D2C8), pale), false);       // white on pale skin
  assert.equal(hairOk(h(0xC8A07A), tan), false);        // tan hair on tan skin: the case the maintainer described
  assert.equal(hairOk(h(0x4A2F20), dark), false);       // brown on the darkest skin
  assert.equal(hairOk(h(0x1E1A1A), dark), true);        // black on the darkest
});

test('fixHair leaves a passing colour alone and moves a failing one until it passes', () => {
  const tan = h(0xC9A27E), same = fixHair(h(0x1E1A1A), tan);
  assert.equal(same.changed, false); assert.deepEqual(same.colour, h(0x1E1A1A));
  const fixed = fixHair(h(0xC8A07A), tan);
  assert.equal(fixed.changed, true); assert.equal(hairOk(fixed.colour, tan), true);
  const pale = h(0xF6D2B0), white = fixHair(h(0xD9D2C8), pale);
  assert.equal(white.changed, true); assert.equal(hairOk(white.colour, pale), true);
  assert.ok(lab(white.colour)[0] < lab(h(0xD9D2C8))[0], 'pale skin: the hair is darkened');
});
