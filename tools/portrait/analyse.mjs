#!/usr/bin/env node
// The portrait gap analysis (docs/PORTRAIT-GLYPHS.md, section 5): fit the corpus with the existing glyphs, find the
// cells that miss tolerance, split them into shape gaps (two colours would do, the glyph set lacks the mask) and colour
// gaps (three or more colours in the cell), and rank the masks that would remove the most error.
// usage: node tools/portrait/analyse.mjs [portraits=120] [tolerance=20]   writes portrait/gap-report.txt, portrait/gap-analysis.json and portrait/corpus-sheet.png
import fs from 'node:fs';
import path from 'node:path';
import { makePortrait, contactSheet, SIZE } from './corpus.mjs';
import { existingGlyphs, isPictorial, cellsOf, fitCell, maskError, idealMask, rmse, NPX, CW, CH, COLS, ROWS } from './fit.mjs';
import { pngRGB } from '../lib/png.mjs';
import { loadHand } from './hand.mjs';
import { familyMasks } from './families.mjs';
import { sheet } from './render.mjs';
import { ROOT } from '../lib/pixels.mjs';

const N = +(process.argv[2] || 120), TOL = +(process.argv[3] || 20), TOL2 = TOL * TOL * NPX * 3;
const all = existingGlyphs(), pict = all.filter(g => isPictorial(g.cp));
const lines = []; const out = s => lines.push(s);
const slots = ['hair', 'hair', 'hair', 'hair', 'hair', 'hair', 'hair', 'hair', 'side', 'cheek', 'eye', 'bridge', 'bridge', 'eye', 'cheek', 'side', 'side', 'cheek', 'cheek', 'nose', 'nose', 'cheek', 'cheek', 'side', 'neck', 'jaw', 'jaw', 'mouth', 'mouth', 'jaw', 'jaw', 'neck'];
const cells = [], perCell = Array.from({ length: 32 }, () => ({ n: 0, ok: 0, sum: 0, worst: 0 }));
for (let s = 1; s <= N; s++) { const { px } = makePortrait(s); for (const c of cellsOf(px, SIZE)) { c.seed = s; c.idx = c.row * COLS + c.col; c.st = null; cells.push(c); } }
let okAll = 0, okPict = 0, sumAll = 0, sumPict = 0, worst = 0, shape = 0, colour = 0, exact = 0; let failing = [];
for (const c of cells) {
  const fa = fitCell(c, all), fp = fitCell(c, pict); c.fit = fa; c.err = fa.err; const r = rmse(fa.err);
  sumAll += r; sumPict += rmse(fp.err); worst = Math.max(worst, r); if (fa.err <= TOL2) okAll++; if (fp.err <= TOL2) okPict++; if (r < 0.5) exact++;
  const pc = perCell[c.idx]; pc.n++; pc.sum += r; pc.worst = Math.max(pc.worst, r); if (fa.err <= TOL2) pc.ok++;
  if (fa.err > TOL2) { const id = idealMask(c); c.ideal2rms = rmse(id.err); c.ideal = id; if (id.err <= TOL2) { c.kind = 'shape'; shape++; failing.push(c); } else { c.kind = 'colour'; colour++; } }
}
const pct = (a, b) => (100 * a / b).toFixed(1) + '%';
out('== portrait gap analysis ==');
out(`INFO corpus: ${N} original stylised 64 x 64 true-colour portraits (tools/portrait/corpus.mjs, seeds 1-${N}), ${cells.length} cells; synthetic, so the contours are the ones the generator draws`);
out(`INFO existing glyphs used: ${all.length} (text, symbols, blocks, shades, quadrants, sextants, octants, braille, box drawing); pictorial subset: ${pict.length}`);
out(`INFO tolerance: a cell is within tolerance at an RMS colour error of ${TOL} (of 255) per channel`);
out(`INFO cells within tolerance, all existing glyphs: ${okAll} of ${cells.length} (${pct(okAll, cells.length)}); mean RMS ${(sumAll / cells.length).toFixed(1)}, worst ${worst.toFixed(1)}`);
out(`INFO cells within tolerance, pictorial glyphs only: ${okPict} of ${cells.length} (${pct(okPict, cells.length)}); mean RMS ${(sumPict / cells.length).toFixed(1)}`);
out(`INFO cells matched exactly (RMS under 0.5): ${exact} (${pct(exact, cells.length)}), mostly flat backdrop and skin cells`);
for (const t of [12, 30]) { const ok = cells.filter(c => c.fit.err <= t * t * NPX * 3).length; out(`INFO at tolerance ${t}: ${ok} of ${cells.length} cells within (${pct(ok, cells.length)})`); }
const miss = cells.length - okAll;
out(`INFO cells over tolerance: ${miss} (${pct(miss, cells.length)}): shape gaps ${shape} (two colours would do; the set lacks the mask), colour gaps ${colour} (three or more colours in the cell)`);
out('== by cell (row, column: slot) ==');
for (let r = 0; r < ROWS; r++) out(`INFO row ${r}: ` + Array.from({ length: COLS }, (_, c) => { const p = perCell[r * COLS + c]; return `${slots[r * COLS + c]} ${pct(p.ok, p.n)} (${(p.sum / p.n).toFixed(0)})`; }).join('  '));
// ---- gain ranking for shape gaps: leader-cluster the ideal masks, then greedy selection on an error matrix
const hamming = (a, b) => { let d = 0; for (let i = 0; i < NPX; i++) if (a[i] !== b[i]) d++; return d; };
// the masks are chosen on the first two thirds of the portraits and counted on the last third, which they have not seen
const split = Math.round(N * 2 / 3), failingAll = failing.slice(), testF = failingAll.filter(c => c.seed > split); failing = failingAll.filter(c => c.seed <= split); const shapeTrain = failing.length;
const leaders = []; for (const c of failing) { let hit = false; for (const L of leaders) if (hamming(L.mask, c.ideal.mask) <= 6) { L.n++; hit = true; break; } if (!hit && leaders.length < 700) leaders.push({ mask: c.ideal.mask, ink: c.ideal.ink, n: 1 }); }
leaders.sort((a, b) => b.n - a.n);
const cur = failing.map(c => c.err), errM = leaders.map(L => failing.map(c => maskError(c, L.ink)));
const picks = []; const fixedBy = []; let cumFixed = 0, cumSSE = 0; const base = failing.reduce((s, c) => s + c.err, 0);
const done = new Uint8Array(leaders.length);
for (let step = 0; step < 400; step++) {
  let bi = -1, bf = -1, bs = -1;
  for (let li = 0; li < leaders.length; li++) { if (done[li]) continue; let f = 0, s = 0; for (let k = 0; k < failing.length; k++) { const e = errM[li][k]; if (e < cur[k]) { s += cur[k] - e; if (cur[k] > TOL2 && e <= TOL2) f++; } } if (f > bf || (f === bf && s > bs)) { bf = f; bs = s; bi = li; } }
  if (bi < 0 || (bf === 0 && bs <= 0)) break; done[bi] = 1; const L = leaders[bi]; const slotsHit = {}; let fx = 0;
  for (let k = 0; k < failing.length; k++) { const e = errM[bi][k]; if (e < cur[k]) { if (cur[k] > TOL2 && e <= TOL2) { fx++; const s = slots[failing[k].idx]; slotsHit[s] = (slotsHit[s] || 0) + 1; } cur[k] = e; } }
  cumFixed += fx; cumSSE += bs; picks.push({ rank: step + 1, fixed: fx, cumFixed, sseReduction: Math.round(bs), cumShareOfShapeGaps: +(cumFixed / shapeTrain).toFixed(3), mask: L, slots: slotsHit });
}
const describe = L => { const ink = L.ink; const n = ink.length; let mx = 0, my = 0; for (const i of ink) { mx += i % CW; my += (i / CW) | 0; } mx /= n; my /= n; let sxx = 0, syy = 0, sxy = 0; for (const i of ink) { const x = (i % CW) - mx, y = ((i / CW) | 0) - my; sxx += x * x; syy += y * y; sxy += x * y; }
  const ang = 0.5 * Math.atan2(2 * sxy, sxx - syy) * 180 / Math.PI, ev = Math.sqrt(Math.max(0, (sxx + syy) / 2 + Math.sqrt(((sxx - syy) / 2) ** 2 + sxy * sxy))), ew = Math.sqrt(Math.max(0, (sxx + syy) / 2 - Math.sqrt(((sxx - syy) / 2) ** 2 + sxy * sxy)));
  return { coverage: +(n / NPX).toFixed(2), centroid: [+mx.toFixed(1), +my.toFixed(1)], axisDegrees: +(((ang % 180) + 180) % 180).toFixed(0), elongation: +(ev / Math.max(0.5, ew)).toFixed(1) }; };
out('== gain ranking of the shape gaps (masks that remove the most cells over tolerance, greedy, each row after the ones above) ==');
const upper = cells.filter(c => c.err <= TOL2 || (c.ideal && c.ideal.err <= TOL2)).length;
out(`INFO upper bound for any two-colour glyph set, however large: ${upper} of ${cells.length} cells within tolerance (${pct(upper, cells.length)}); the rest need three or more colours in one cell`);
const curve = [10, 25, 50, 100, 200, 400].filter(n => n <= picks.length).map(n => `${n} masks fix ${picks[n - 1].cumFixed} (${pct(picks[n - 1].cumFixed, Math.max(1, shapeTrain))})`); if (picks.length < 400) curve.push(`all ${picks.length} masks that help fix ${cumFixed} (${pct(cumFixed, Math.max(1, shapeTrain))})`);
out(`INFO gain curve over the shape gaps of the first ${split} portraits (${shapeTrain} cells; the masks were chosen on these, so this is the optimistic one): ` + curve.join('; '));
// held-out: the same masks on the shape-gap cells of the portraits they were not chosen on
const heldBest = testF.map(c => c.err), heldFix = []; const testErr = picks.map(p => testF.map(c => maskError(c, p.mask.ink)));
for (let k = 0; k < picks.length; k++) { for (let i = 0; i < testF.length; i++) if (testErr[k][i] < heldBest[i]) heldBest[i] = testErr[k][i]; heldFix.push(heldBest.filter(e => e <= TOL2).length); }
const hc = [10, 25, 50, 100, 200, 400].filter(n => n <= picks.length).map(n => `${n} masks fix ${heldFix[n - 1]} (${pct(heldFix[n - 1], Math.max(1, testF.length))})`); hc.push(`all ${picks.length}: ${heldFix[picks.length - 1]} (${pct(heldFix[picks.length - 1], Math.max(1, testF.length))})`);
out(`INFO held-out: the same masks on the ${testF.length} shape-gap cells of the other ${N - split} portraits (not seen when choosing): ` + hc.join('; '));
out(`INFO ${leaders.length} candidate masks from ${failing.length} shape-gap cells; the first ${picks.length} masks fix ${cumFixed} of ${shapeTrain} training shape-gap cells (${pct(cumFixed, Math.max(1, shapeTrain))})`);
const thumb = L => { const rows = []; for (let r = 0; r < CH; r++) { let s = ''; for (let c = 0; c < CW; c++) s += L.mask[r * CW + c] ? '#' : '.'; rows.push(s); } return rows; };
for (const p of picks.slice(0, 40)) { const d = describe(p.mask); out(`INFO #${p.rank}: fixes ${p.fixed} cells (cumulative ${p.cumFixed}, ${pct(p.cumFixed, Math.max(1, shapeTrain))}); coverage ${(d.coverage * 100) | 0}%, centroid x ${d.centroid[0]} y ${d.centroid[1]}, axis ${d.axisDegrees} degrees, elongation ${d.elongation}; slots ${Object.entries(p.slots).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([s, n]) => s + ' ' + n).join(', ')}`); }
// ---- the hand-drawn corpus (portrait/hand/*.txt, drawn by Claude pixel by pixel): the same fit, and the masks above on it
const hand = loadHand(), hcells = []; hand.forEach((h, n) => { for (const c of cellsOf(h.px, SIZE)) { c.idx = c.row * COLS + c.col; c.portrait = n; hcells.push(c); } });
let hOk = 0, hSum = 0, hShape = 0, hColour = 0; const hFail = [], hSlot = Array.from({ length: 32 }, () => ({ n: 0, ok: 0 }));
for (const c of hcells) { const f = fitCell(c, all); c.err = f.err; hSum += rmse(f.err); hSlot[c.idx].n++; if (f.err <= TOL2) { hOk++; hSlot[c.idx].ok++; } else { const id = idealMask(c); if (id.err <= TOL2) { hShape++; hFail.push(c); } else hColour++; } }
const hUpper = hcells.filter(c => c.err <= TOL2 || idealMask(c).err <= TOL2).length;
out('== hand-drawn corpus (portrait/hand: ' + hand.length + ' portraits drawn pixel by pixel by Claude, ' + hcells.length + ' cells) ==');
out(`INFO existing glyphs: ${hOk} of ${hcells.length} cells within tolerance (${pct(hOk, hcells.length)}), mean RMS ${(hSum / hcells.length).toFixed(1)}; any two-colour glyph set at most ${hUpper} (${pct(hUpper, hcells.length)})`);
out(`INFO over tolerance: shape gaps ${hShape}, colour gaps ${hColour}`);
out('INFO by cell, share within tolerance: ' + [0, 1, 2, 3].map(r => `row ${r}: ` + Array.from({ length: COLS }, (_, c) => { const s = hSlot[r * COLS + c]; return pct(s.ok, s.n); }).join(' ')).join(' | '));
const hBest = hFail.map(c => c.err), hFix = []; const hErr = picks.map(p => hFail.map(c => maskError(c, p.mask.ink)));
for (let k = 0; k < picks.length; k++) { for (let i = 0; i < hFail.length; i++) if (hErr[k][i] < hBest[i]) hBest[i] = hErr[k][i]; hFix.push(hBest.filter(e => e <= TOL2).length); }
const hcv = [10, 25, 50, 100, 200].filter(n => n <= picks.length).map(n => `${n} masks fix ${hFix[n - 1]} (${pct(hFix[n - 1], Math.max(1, hFail.length))})`); hcv.push(`all ${picks.length}: ${hFix[picks.length - 1]} (${pct(hFix[picks.length - 1], Math.max(1, hFail.length))})`);
out(`INFO the masks chosen on the first ${split} generated portraits, on the ${hFail.length} shape-gap cells of the hand-drawn ones (a different source of contours): ` + hcv.join('; '));
// masks chosen on hand-drawn portraits only, counted on hand-drawn portraits they were not chosen on (4 folds by portrait)
function rankMasks(cellsF, max) { const lead = []; for (const c of cellsF) { const id = c.idealCache || (c.idealCache = idealMask(c)); let hit = false; for (const L of lead) if (hamming(L.mask, id.mask) <= 6) { hit = true; break; } if (!hit && lead.length < 700) lead.push({ mask: id.mask, ink: id.ink }); }
  const curr = cellsF.map(c => c.err), M = lead.map(L => cellsF.map(c => maskError(c, L.ink))), used = new Uint8Array(lead.length), chosen = [];
  for (let s = 0; s < max; s++) { let bi = -1, bf = -1, bs = -1; for (let li = 0; li < lead.length; li++) { if (used[li]) continue; let f = 0, sse = 0; for (let k = 0; k < cellsF.length; k++) { const e = M[li][k]; if (e < curr[k]) { sse += curr[k] - e; if (curr[k] > TOL2 && e <= TOL2) f++; } } if (f > bf || (f === bf && sse > bs)) { bf = f; bs = sse; bi = li; } }
    if (bi < 0 || (bf === 0 && bs <= 0)) break; used[bi] = 1; chosen.push(lead[bi]); for (let k = 0; k < cellsF.length; k++) if (M[bi][k] < curr[k]) curr[k] = M[bi][k]; }
  return chosen; }
const cvTotals = { 10: 0, 25: 0, 50: 0, 100: 0, 200: 0, 300: 0 }; let cvTest = 0;
for (let fold = 0; fold < 4; fold++) { const tr = hFail.filter(c => c.portrait % 4 !== fold), te = hFail.filter(c => c.portrait % 4 === fold); const ch = rankMasks(tr, 300); cvTest += te.length;
  for (const k of [10, 25, 50, 100, 200, 300]) { const best = te.map(c => c.err); for (const L of ch.slice(0, k)) te.forEach((c, i) => { const e = maskError(c, L.ink); if (e < best[i]) best[i] = e; }); cvTotals[k] += best.filter(e => e <= TOL2).length; } }
out(`INFO masks chosen on hand-drawn portraits only, counted on hand-drawn portraits they were not chosen on (4 folds, ${cvTest} cells, ${hand.length} portraits; a small corpus): ` + [10, 25, 50, 100, 200, 300].map(k => `${k} masks fix ${cvTotals[k]} (${pct(cvTotals[k], Math.max(1, cvTest))})`).join('; '));
// the plan's own vocabulary (edges at slopes in every position, thin lines, discs and arcs, dither fills), generated from geometry and learned from nothing
const fam = familyMasks(); const famErr = fam.map(m => hFail.map(c => maskError(c, m.ink)));
const famCurve = {}; { const cur = hFail.map(c => c.err), used = new Uint8Array(fam.length); let fixed = 0; const byFam = {};
  for (let s = 0; s < 300; s++) { let bi = -1, bf = -1, bs = -1; for (let li = 0; li < fam.length; li++) { if (used[li]) continue; let f = 0, sse = 0; for (let k = 0; k < hFail.length; k++) { const e = famErr[li][k]; if (e < cur[k]) { sse += cur[k] - e; if (cur[k] > TOL2 && e <= TOL2) f++; } } if (f > bf || (f === bf && sse > bs)) { bf = f; bs = sse; bi = li; } }
    if (bi < 0 || (bf === 0 && bs <= 0)) break; used[bi] = 1; fixed += bf; byFam[fam[bi].family] = (byFam[fam[bi].family] || 0) + bf; for (let k = 0; k < hFail.length; k++) if (famErr[bi][k] < cur[k]) cur[k] = famErr[bi][k]; famCurve[s + 1] = fixed; }
  famCurve.byFamily = byFam; }
const fc = [10, 25, 50, 100, 200, 300].filter(n => famCurve[n] !== undefined).map(n => `${n}: ${famCurve[n]} (${pct(famCurve[n], hFail.length)})`);
out(`INFO the plan's own vocabulary (${fam.length} candidate glyphs from geometry: edges at slopes in every position, thin lines, discs and rings of radius 4, 8 and 16, dither fills), best masks chosen on the hand-drawn shape-gap cells, so slightly optimistic: ${fc.join('; ')}; which families the fixes came from: ${Object.entries(famCurve.byFamily || {}).map(([k, v]) => k + ' ' + v).join(', ')}`);
// the same vocabulary, chosen on 3 of 4 hand-drawn folds and counted on the fourth
const famCv = { 10: 0, 25: 0, 50: 0, 100: 0, 200: 0 }; let famTest = 0;
for (let fold = 0; fold < 4; fold++) { const trI = [], teI = []; hFail.forEach((c, i) => (c.portrait % 4 !== fold ? trI : teI).push(i)); famTest += teI.length; const cur = trI.map(i => hFail[i].err), used = new Uint8Array(fam.length), order = [];
  for (let s = 0; s < 200; s++) { let bi = -1, bf = -1, bs = -1; for (let li = 0; li < fam.length; li++) { if (used[li]) continue; let f = 0, sse = 0; trI.forEach((i, k) => { const e = famErr[li][i]; if (e < cur[k]) { sse += cur[k] - e; if (cur[k] > TOL2 && e <= TOL2) f++; } }); if (f > bf || (f === bf && sse > bs)) { bf = f; bs = sse; bi = li; } }
    if (bi < 0 || (bf === 0 && bs <= 0)) break; used[bi] = 1; order.push(bi); trI.forEach((i, k) => { if (famErr[bi][i] < cur[k]) cur[k] = famErr[bi][i]; }); }
  for (const k of [10, 25, 50, 100, 200]) { const best = teI.map(i => hFail[i].err); for (const li of order.slice(0, k)) teI.forEach((i, j) => { if (famErr[li][i] < best[j]) best[j] = famErr[li][i]; }); famCv[k] += best.filter(e => e <= TOL2).length; } }
out(`INFO the same vocabulary chosen on three folds and counted on the fourth (${famTest} cells): ` + [10, 25, 50, 100, 200].map(k => `${k}: ${famCv[k]} (${pct(famCv[k], Math.max(1, famTest))})`).join('; '));
// colour gaps by slot
const colourBySlot = {}; for (const c of cells) if (c.kind === 'colour') colourBySlot[slots[c.idx]] = (colourBySlot[slots[c.idx]] || 0) + 1;
const ideal2 = {}; for (const c of cells) if (c.kind === 'colour') { const s = slots[c.idx]; (ideal2[s] ||= []).push(c.ideal2rms); }
out('== colour gaps (a cell with three or more colours; the fix is a better split across neighbouring cells, or the Text style, not a glyph) =='); out('INFO by slot: ' + Object.entries(colourBySlot).sort((a, b) => b[1] - a[1]).map(([s, n]) => `${s} ${n} (best two-colour RMS ${(ideal2[s].reduce((x, y) => x + y, 0) / ideal2[s].length).toFixed(0)})`).join(', '));
out('== not run =='); out('SKIP existing-first rate and edge penalties: they need supplementary glyphs and edge profiles, which do not exist yet'); out('SKIP the Text style (letters matched perceptually): not fitted here'); out('SKIP legibility at 1x of any fitted portrait: needs people'); out('end');
fs.mkdirSync(path.join(ROOT, 'build'), { recursive: true }); fs.mkdirSync(path.join(ROOT, 'portrait'), { recursive: true });
fs.writeFileSync(path.join(ROOT, 'portrait', 'gap-report.txt'), lines.join('\n') + '\n'); console.log(lines.join('\n'));
const vc = sheet(hand.slice(0, 6).map(h => h.px).concat(Array.from({ length: 6 }, (_, i) => makePortrait(i + 1).px)), 2, 3); fs.writeFileSync(path.join(ROOT, 'portrait', 'visual-check.png'), pngRGB(vc.W, vc.H, vc.rgb));
const sheet0 = contactSheet(Array.from({ length: 40 }, (_, i) => i + 1), 8); fs.writeFileSync(path.join(ROOT, 'portrait', 'corpus-sheet.png'), pngRGB(sheet0.W, sheet0.H, sheet0.rgb));
fs.writeFileSync(path.join(ROOT, 'portrait', 'gap-analysis.json'), JSON.stringify({ corpus: { portraits: N, cells: cells.length, generator: 'tools/portrait/corpus.mjs' }, toleranceRMS: TOL, glyphs: { existing: all.length, pictorial: pict.length }, handDrawn: { portraits: hand.length, cells: hcells.length, withinTolerance: hOk, shapeGaps: hShape, colourGaps: hColour, upperBoundTwoColour: hUpper, shapeGapCellsForMasks: hFail.length, handOnlyCrossValidation: { cells: cvTest, fixedByMasks: cvTotals }, vocabulary: { candidates: fam.length, chosenOnCorpus: famCurve, crossValidated: famCv, cells: famTest }, gainCurveGeneratedMasks: hFix }, upperBoundTwoColour: upper, gainCurveTrain: picks.map(p => p.cumFixed), gainCurveHeldOut: heldFix, heldOutCells: testF.length, trainCells: shapeTrain, withinTolerance: { all: okAll, pictorial: okPict, of: cells.length }, shapeGaps: shape, colourGaps: colour, meanRMS: +(sumAll / cells.length).toFixed(2), worstRMS: +worst.toFixed(1),
  ranking: picks.slice(0, 40).map(p => ({ rank: p.rank, fixes: p.fixed, cumulativeFixed: p.cumFixed, slots: p.slots, ...describe(p.mask), thumbnail: thumb(p.mask) })) }, null, 1) + '\n');
