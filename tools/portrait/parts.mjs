#!/usr/bin/env node
// How many distinct pieces does each slot of the 8 x 4 portrait grid ask for? For the cells of the hand-drawn portraits (and
// the generated ones), take each cell's best two-colour mask and count the groups of masks that differ by at most 6 of 128
// pixels. Flat cells (one colour) are not a part. The count per slot sizes the Builder's part list.
// usage: node tools/portrait/parts.mjs [generated=120]
import fs from 'node:fs';
import path from 'node:path';
import { makePortrait, SIZE } from './corpus.mjs';
import { loadHand } from './hand.mjs';
import { cellsOf, idealMask, maskError, NPX, COLS } from './fit.mjs';
import { ROOT } from '../lib/pixels.mjs';
const N = +(process.argv[2] || 120);
const slotName = i => ['hair', 'hair', 'hair', 'hair', 'hair', 'hair', 'hair', 'hair', 'side', 'cheek', 'eye', 'bridge', 'bridge', 'eye', 'cheek', 'side', 'side', 'cheek', 'cheek', 'nose', 'nose', 'cheek', 'cheek', 'side', 'neck', 'jaw', 'jaw', 'mouth', 'mouth', 'jaw', 'jaw', 'neck'][i];
const ham = (a, b) => { let d = 0; for (let i = 0; i < NPX; i++) if (a[i] !== b[i]) d++; return d; };
function groups(portraits) {
  const by = {};
  for (const px of portraits) for (const c of cellsOf(px, SIZE)) { const idx = c.row * COLS + c.col; const id = idealMask(c); const n = id.ink.length; if (n === 0 || n === NPX) continue;
    // colour of a flat-ish cell: skip a cell whose best two colours differ by under 12 per channel (shading noise, not a shape)
    let a = [0, 0, 0], b = [0, 0, 0]; for (let i = 0; i < NPX; i++) for (let k = 0; k < 3; k++) (id.mask[i] ? a : b)[k] += c.px[i * 3 + k]; const d = Math.max(...a.map((v, k) => Math.abs(v / n - b[k] / (NPX - n)))); if (d < 12) continue;
    const s = slotName(idx); const L = (by[s] ||= []); let hit = null; for (const g of L) if (ham(g.mask, id.mask) <= 6 || ham(g.mask, id.mask.map(v => 1 - v)) <= 6) { hit = g; break; } if (hit) hit.n++; else L.push({ mask: id.mask, n: 1 }); }
  return by;
}
const hand = loadHand().map(h => h.px), gen = Array.from({ length: N }, (_, i) => makePortrait(i + 1).px);
const out = {}; const lines = ['== pieces each slot asks for (cells with a real shape; masks within 6 of 128 pixels are one piece, either polarity) =='];
for (const [label, set] of [['hand-drawn (' + hand.length + ' portraits)', hand], ['generated (' + gen.length + ' portraits)', gen]]) {
  const by = groups(set); out[label] = {}; lines.push('INFO ' + label);
  for (const s of Object.keys(by).sort()) { const L = by[s].sort((a, b) => b.n - a.n), tot = L.reduce((x, g) => x + g.n, 0); let acc = 0, k80 = 0; for (const g of L) { acc += g.n; k80++; if (acc >= 0.8 * tot) break; }
    out[label][s] = { cellsWithShape: tot, pieces: L.length, piecesForEightyPercent: k80, singletons: L.filter(g => g.n === 1).length }; lines.push(`INFO   ${s.padEnd(7)} ${String(tot).padStart(5)} cells with a shape, ${String(L.length).padStart(4)} distinct pieces, ${String(k80).padStart(4)} cover 80%, ${String(L.filter(g => g.n === 1).length).padStart(4)} appear once`); } }
lines.push('end');
fs.writeFileSync(path.join(ROOT, 'portrait', 'parts-report.txt'), lines.join('\n') + '\n'); console.log(lines.join('\n'));
fs.writeFileSync(path.join(ROOT, 'portrait', 'parts.json'), JSON.stringify(out, null, 1) + '\n');
