import test from 'node:test';
import assert from 'node:assert/strict';
import { edges, classOf, isFlat, compatible, kinkAcross, mirror } from '../tools/lib/edgeprofile.mjs';
import { analyse, parsePartName, adjacencies, slots, sidecar } from '../tools/lib/portrait.mjs';

// a cell from a predicate: ink where f(x, y)
const cell = f => Uint8Array.from({ length: 16 }, (_, y) => { let v = 0; for (let x = 0; x < 8; x++) if (f(x, y)) v |= 0x80 >> x; return v; });
const part = (name, rows, joiner = true) => ({ name, cp: 0xF0A00, rows, joiner });
const S = { grid: [['eye.L', 'eye.R']], families: { eye: { sided: true, mirrored: true } }, kink: { maxSlopeChange: 1 } };

test('edge classes say how a contour crosses the edge', () => {
  assert.equal(classOf([0, 0, 0, 0, 0, 0, 0, 0]), 'paper');
  assert.equal(classOf([1, 1, 1, 1, 1, 1, 1, 1]), 'ink');
  assert.equal(classOf([1, 1, 1, 0, 0, 0, 0, 0]), 'ink_to_paper@3');
  assert.equal(classOf([0, 0, 0, 0, 0, 1, 1, 1]), 'paper_to_ink@5');
  assert.equal(classOf([0, 0, 1, 1, 0, 0, 0, 0]), 'ink_run@2+2');
  assert.equal(classOf([1, 1, 0, 0, 0, 1, 1, 1]), 'paper_gap@2+3');
  assert.match(classOf([1, 0, 1, 0, 1, 0, 1, 0]), /^complex:/);
});

test('edges are read from the four sides of the cell', () => {
  const e = edges(cell((x, y) => y >= 11)); // ink in the bottom five rows
  assert.equal(classOf(e.right), 'paper_to_ink@11'); assert.equal(classOf(e.left), 'paper_to_ink@11');
  assert.equal(classOf(e.top), 'paper'); assert.equal(classOf(e.bottom), 'ink');
  assert.ok(isFlat(e.top) && isFlat(e.bottom) && !isFlat(e.left));
  assert.ok(compatible(e.left, e.right) && !compatible(e.left, edges(cell(() => false)).left));
});

test('a diagonal contour continues smoothly across a seam; a flat one after a slope is a kink', () => {
  const A = cell((x, y) => y >= x + 4), smooth = cell((x, y) => y >= x + 11), flat = cell((x, y) => y >= 11);
  assert.equal(kinkAcross(A, smooth, 'h'), false);
  assert.equal(kinkAcross(A, flat, 'h'), true);
  assert.equal(kinkAcross(cell(() => true), flat, 'h'), null); // nothing to measure
});

test('parts: names, joiners, partners, holes, kinks and mirrors', () => {
  assert.equal(parsePartName('portrait.eye.round_thin.L', S).kind, 'eye.L');
  assert.ok(parsePartName('portrait.eye.round_thin', S).error); assert.ok(parsePartName('portrait.wing.x.L', S).error); assert.ok(parsePartName('eye.x.L', S).error);
  const L = cell((x, y) => y >= x + 4), R = cell((x, y) => y >= x + 11);   // R joins L and continues its slope
  let a = analyse([part('portrait.eye.a.L', L), part('portrait.eye.a.R', R)], S);
  assert.deepEqual(a.errors, []);
  assert.equal(a.matrix.length, 1);
  // L's right edge (rows 11-15 ink) meets R's left edge (the same): a partner. R's right edge is flat paper. L's left edge is not checked (no neighbour on that side).
  assert.equal(a.holes.filter(h => h.startsWith('portrait.eye.a.L')).length, 0);
  assert.equal(a.matrix[0].compatible, 1);
  // a part whose contour edge has no match is a hole
  a = analyse([part('portrait.eye.b.L', L), part('portrait.eye.b.R', cell((x, y) => y >= x + 2))], S);
  assert.ok(a.holes.length >= 1 && a.holes.every(h => /no partner/.test(h)));
  // matching edges but a bend: every join of the part bends
  a = analyse([part('portrait.eye.c.L', L), part('portrait.eye.c.R', cell((x, y) => y >= 11))], S);
  assert.equal(a.kinkedPairs, 1); assert.ok(a.kinkedOnly.includes('portrait.eye.c.L'));
  // ink on the edge of a part that is not a joiner
  assert.deepEqual(analyse([part('portrait.eye.d.L', L, false)], S).borderNoJoiner, ['portrait.eye.d.L']);
  // mirrors: R reversed from L passes; any other R fails
  assert.deepEqual(analyse([part('portrait.eye.e.L', L), part('portrait.eye.e.R', mirror(L))], S).mirrorErrors, []);
  assert.equal(analyse([part('portrait.eye.f.L', L), part('portrait.eye.f.R', R)], S).mirrorErrors.length, 1);
  assert.equal(analyse([part('portrait.eye.g.L', L)], S).mirrorErrors.length, 1);
});

test('the real grid has the expected neighbours and the sidecar lists every part', () => {
  const real = slots(), adj = adjacencies(real);
  assert.ok(adj.some(p => p.a === 'bridge.L' && p.b === 'bridge.R' && p.dir === 'h') && adj.some(p => p.a === 'nose.R' && p.b === 'mouth.L') === false);
  assert.ok(adj.some(p => p.a === 'nose.L' && p.b === 'mouth.L' && p.dir === 'v') && adj.some(p => p.a === 'hair.L.a' && p.b === 'side.L.a' && p.dir === 'v') && adj.some(p => p.a === 'hair.L.b' && p.b === 'cheek.L.a' && p.dir === 'v') && adj.some(p => p.a === 'side.L.a' && p.b === 'side.L.b' && p.dir === 'v'));
  assert.ok(adj.some(p => p.a === 'bridge.L' && p.b === 'nosemouth.L' && p.dir === 'v') && adj.some(p => p.a === 'nosemouth.L' && p.b === 'chin.L' && p.dir === 'v') && adj.some(p => p.a === 'nosemouth.L' && p.b === 'nosemouth.R' && p.dir === 'h'), 'the high layout is in the adjacency');
  const sc = sidecar([part('portrait.eye.a.L', cell((x, y) => y >= x + 4))], real);
  assert.equal(sc.parts.length, 1); assert.equal(sc.parts[0].kind, 'eye.L'); assert.equal(sc.parts[0].edges.right, 'paper_to_ink@11'); assert.equal(sc.layouts.standard.length, 4); assert.equal(sc.layouts.high.length, 4);
});

test('a step tolerance joins sloped contours that exact equality rejects, only when asked', async () => {
  const { compatible } = await import('../tools/lib/edgeprofile.mjs');
  const a = [1, 1, 1, 1, 1, 0, 0, 0], b = [1, 1, 1, 1, 1, 1, 0, 0], far = [1, 1, 0, 0, 0, 0, 0, 0], other = [0, 0, 0, 1, 1, 1, 1, 1];
  assert.equal(compatible(a, b), false); assert.equal(compatible(a, b, 2), true);     // one pixel apart
  assert.equal(compatible(a, far, 2), false);                                           // three pixels apart
  assert.equal(compatible(a, other, 2), false);                                         // the other direction
  assert.equal(compatible(a, a), true);
});

test('a jaw no broader than the cheeks above it joins; a broader one does not', () => {
  // cheek.L.a and jaw.L.a: skin (ink) from a column to the right edge, the face's left edge; the jaw is a taper family
  const fam = { sided: true, tiers: ['a'], model: 'silhouette', edgeStep: 2 };
  const T = { grid: [['cheek.L.a'], ['jaw.L.a']], families: { cheek: { ...fam }, jaw: { ...fam, taper: true } }, kink: { maxSlopeChange: 9 } };
  const skinFrom = c => cell(x => x >= c);               // ink from column c to the right, every row
  const mk = (name, c) => part(name, skinFrom(c));
  const holes = jawCol => analyse([mk('portrait.cheek.x_a.L', 4), mk('portrait.jaw.y_a.L', jawCol)], T).holes;
  assert.deepEqual(holes(4), []);                          // the same width
  assert.deepEqual(holes(5), []);                          // one pixel narrower: a taper
  assert.deepEqual(holes(6), []);                          // two pixels narrower: the most the step allows
  assert.ok(holes(3).length > 0, 'a jaw one pixel broader than the cheeks must be rejected');
  assert.ok(holes(2).length > 0);
  assert.ok(holes(7).length > 0, 'three pixels narrower is a step, not a taper');
  // the right side: ink from the left edge to a column (the face's right edge): broader is a later column
  const skinTo = c => cell(x => x < c);
  const R = n => analyse([part('portrait.cheek.x_a.R', skinTo(4)), part(`portrait.jaw.y_a.R`, skinTo(n))], { ...T, grid: [['cheek.R.a'], ['jaw.R.a']] }).holes;
  assert.deepEqual(R(4), []); assert.deepEqual(R(3), []); assert.ok(R(5).length > 0, 'a right jaw broader than the cheek is rejected');
});

test('an ear is placed as a pair: the upper cheek cell only at the top of a run, the lower below it', () => {
  const T = { grid: [['side.L.a', 'cheek.L.a'], ['side.L.b', 'cheek.L.a']], families: { side: { sided: true, tiers: ['a', 'b'], model: 'silhouette' }, cheek: { sided: true, tiers: ['a'], model: 'silhouette', edgeStep: 2 } }, kink: { maxSlopeChange: 9 } };
  const col = (n, fn) => Uint8Array.from({ length: 16 }, (_, y) => fn(y));
  const sideA = col(0, y => (y >= 11 ? 0x03 : 0)), sideB = col(0, y => (y <= 3 ? 0x03 : 0));         // ink on the right edge on the attach rows
  const upper = col(0, y => (y >= 11 ? 0xFF : 0x0F)), lower = col(0, y => (y <= 3 ? 0xFF : 0x0F)), plain = col(0, () => 0x0F);
  const ok = analyse([part('portrait.side.e_a.L', sideA), part('portrait.side.e_b.L', sideB), part('portrait.cheek.x_eu_a.L', upper), part('portrait.cheek.x_el_a.L', lower)], T);
  assert.deepEqual(ok.holes, []);
  // a plain cheek edge cannot take an ear: its left edge is flat, the ear's right edge is not
  const bad = analyse([part('portrait.side.e_a.L', sideA), part('portrait.side.e_b.L', sideB), part('portrait.cheek.p_a.L', plain)], T);
  assert.ok(bad.holes.length > 0);
});

test('hair may not be narrower than the face under it, and may overhang it by a few pixels', async () => {
  const { overhangOk } = await import('../tools/lib/portrait.mjs');
  const bits = c => [0, 1, 2, 3, 4, 5, 6, 7].map(i => (i >= c ? 1 : 0));    // ink from column c to the right edge
  assert.equal(overhangOk(bits(2), bits(2), 5), true);        // as wide as the face
  assert.equal(overhangOk(bits(1), bits(4), 5), true);        // three pixels of overhang: a sideburn
  assert.equal(overhangOk(bits(0), bits(5), 5), true);        // five: the most
  assert.equal(overhangOk(bits(0), bits(6), 5), false);       // six: a bouffant wider than the rule allows
  assert.equal(overhangOk(bits(4), bits(2), 5), false);       // hair narrower than the face: the face sticks out
  assert.equal(overhangOk([0, 0, 0, 0, 0, 0, 0, 0], bits(3), 5), true);   // no hair at the edge: no constraint
  // the right side is read from the right
  const rbits = c => [0, 1, 2, 3, 4, 5, 6, 7].map(i => (i < 8 - c ? 1 : 0));
  assert.equal(overhangOk(rbits(1), rbits(4), 5, true), true); assert.equal(overhangOk(rbits(4), rbits(2), 5, true), false);
  // in the analysis: a hair part above a cheek edge
  const T = { grid: [['hair.L.a'], ['cheek.L.a']], families: { hair: { sided: true, tiers: ['a'], model: 'hair', overhang: { over: ['cheek'], max: 5 } }, cheek: { sided: true, tiers: ['a'], model: 'silhouette' } }, kink: { maxSlopeChange: 9 } };
  const holes = c => analyse([part('portrait.hair.h_a.L', cell(x => x >= c)), part('portrait.cheek.k_a.L', cell(x => x >= 3))], T).holes;
  assert.deepEqual(holes(1), []); assert.ok(holes(5).length > 0);
});

test('the sidecar carries join lists and every partner they name is a part', async () => {
  const fs = await import('node:fs'), path = await import('node:path'), { ROOT } = await import('../tools/lib/pixels.mjs');
  const j = JSON.parse(fs.readFileSync(path.join(ROOT, 'fonts', 'portrait-glyphs.json'), 'utf8')), names = new Set(j.parts.map(p => p.name));
  assert.ok(j.parts.filter(p => p.joins).length > 100, 'parts have join lists');
  for (const p of j.parts) for (const side of Object.values(p.joins || {})) for (const list of Object.values(side)) for (const n of list) assert.ok(names.has(n), `${p.name} names ${n}`);
  assert.ok(j.layouts.high.length === 4 && j.colourRules.hairVsSkin.minDeltaE > 0);
});
