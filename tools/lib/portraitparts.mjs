// Portrait parts made from layers (docs/PORTRAIT-PARTS.md): the Eyes and brows family. A layers file lists eye layers and brow
// layers; every eye x brow product is a left part, and its mirror is the right part. Deterministic, no network.
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, makeGlyph, emptyRows } from './pixels.mjs';
import { mirror } from './edgeprofile.mjs';

export function parseLayers(text, file = '?') {
  const layers = []; let cur = null;
  const flush = () => { if (cur) { layers.push(cur); cur = null; } };
  for (const raw of text.split('\n')) {
    const l = raw.trimEnd(); if (l.startsWith('#')) continue;
    const m = /^layer\s+(eye|brow)\s+([a-z0-9]+)\s+top=(\d+)$/.exec(l);
    if (m) { flush(); cur = { kind: m[1], name: m[2], top: +m[3], rows: [] }; continue; }
    if (l === '') { flush(); continue; }
    if (!cur) throw new Error(`${file}: row outside a layer: "${l}"`);
    if (!/^[#.]{8}$/.test(l)) throw new Error(`${file}: layer ${cur.name}: row "${l}" is not 8 columns of # and .`);
    cur.rows.push(l);
  }
  flush(); return layers;
}
const paint = (rows, layer) => { layer.rows.forEach((s, i) => { let v = 0; for (let c = 0; c < 8; c++) if (s[c] === '#') v |= 0x80 >> c; rows[layer.top + i] |= v; }); };

/** The eye products: every eye layer x brow layer, left parts first (U+F0C00...), then the mirrored right parts. */
export function eyeParts(base = 0xF0C00) {
  const layers = parseLayers(fs.readFileSync(path.join(ROOT, 'src', 'portrait', 'eyes.layers'), 'utf8'), 'src/portrait/eyes.layers');
  const eyes = layers.filter(l => l.kind === 'eye'), brows = layers.filter(l => l.kind === 'brow'), out = [], left = [];
  for (const e of eyes) for (const b of brows) { const rows = emptyRows(); paint(rows, e); paint(rows, b); left.push({ id: `${e.name}_${b.name}`, rows }); }
  left.forEach((p, i) => out.push(makeGlyph(base + i, p.rows, { name: `portrait.eye.${p.id}.L`, source: 'portrait:eyes' })));
  left.forEach((p, i) => out.push(makeGlyph(base + left.length + i, mirror(p.rows), { name: `portrait.eye.${p.id}.R`, source: 'portrait:eyes' })));
  return out;
}
