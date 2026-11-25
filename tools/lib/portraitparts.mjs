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

/** 16 x 16 tiles drawn as text (src/portrait/nose.tiles): every tile becomes a left and a right part, named portrait.<family>.<id>.L and .R. */
export function parseTiles(text, file = '?') {
  const tiles = []; let cur = null; const flush = () => { if (cur) { tiles.push(cur); cur = null; } };
  for (const raw of text.split('\n')) {
    const l = raw.trimEnd(); if (l.startsWith('#')) continue;
    const m = /^tile\s+(nose|bridge|mouth)\s+([a-z0-9_]+)\s+top=(\d+)$/.exec(l);
    if (m) { flush(); cur = { family: m[1], id: m[2], top: +m[3], rows: [] }; continue; }
    if (l === '') { flush(); continue; }
    if (!cur) throw new Error(`${file}: row outside a tile: "${l}"`);
    if (!/^[#.]{16}$/.test(l)) throw new Error(`${file}: tile ${cur.id}: row "${l}" is not 16 columns of # and .`);
    cur.rows.push(l);
  }
  flush();
  for (const t of tiles) if (t.top + t.rows.length > 16) throw new Error(`${file}: tile ${t.id} runs below row 15`);
  return tiles;
}
const halves = t => { const L = emptyRows(), R = emptyRows(); t.rows.forEach((s, i) => { for (let c = 0; c < 8; c++) { if (s[c] === '#') L[t.top + i] |= 0x80 >> c; if (s[8 + c] === '#') R[t.top + i] |= 0x80 >> c; } }); return { L, R }; };
/** Noses from U+F0D00, bridges from U+F0D40, mouths from U+F0E00 (left halves, then right halves, in file order; src/portrait/nose.tiles and mouth.tiles). Original note: noses from U+F0D00 (left halves, then right halves), bridges from U+F0D40, in file order. A tile with ink on a cell edge is a joiner. */
export function tileParts() {
  const read = f => parseTiles(fs.readFileSync(path.join(ROOT, 'src', 'portrait', f), 'utf8'), 'src/portrait/' + f);
  const tiles = [...read('nose.tiles'), ...read('mouth.tiles')], out = [];
  for (const [family, base] of [['nose', 0xF0D00], ['bridge', 0xF0D40], ['mouth', 0xF0E00]]) {
    const list = tiles.filter(t => t.family === family).map(t => ({ ...t, ...halves(t) }));
    const border = rows => rows[0] !== 0 || rows[15] !== 0 || rows.some(v => (v & 0x80) || (v & 0x01));
    list.forEach((t, i) => out.push(makeGlyph(base + i, t.L, { name: `portrait.${family}.${t.id}.L`, source: 'portrait:tiles', joiner: border(t.L) })));
    list.forEach((t, i) => out.push(makeGlyph(base + list.length + i, t.R, { name: `portrait.${family}.${t.id}.R`, source: 'portrait:tiles', joiner: border(t.R) })));
  }
  return out;
}
