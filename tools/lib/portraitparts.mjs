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
    const l = raw.trimEnd(); if (l.startsWith('# ') || l === '#') continue;   // a comment is `# ...`: a row of all ink starts with # too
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

/**
 * The eye products: every eye layer x brow layer, left parts first, then the mirrored right parts. The first set (the eight original eyes and the four larger ones with the five
 * original brows: 60 products) keeps its code points at U+F0C00; every other combination (the lash eyes and the extra brows) is a second set at U+F1200, in a block of its own.
 */
export const EYE_SET_ONE = { eyes: ['round', 'almond', 'narrow', 'big', 'sleepy', 'closed', 'flick', 'lashed', 'doe', 'doelash', 'cat', 'sparkle'], brows: ['thin', 'thick', 'arched', 'flat', 'angled'] };
export function eyeParts() {
  const layers = parseLayers(fs.readFileSync(path.join(ROOT, 'src', 'portrait', 'eyes.layers'), 'utf8'), 'src/portrait/eyes.layers');
  const eyes = layers.filter(l => l.kind === 'eye'), brows = layers.filter(l => l.kind === 'brow'), byName = (list, n) => list.find(l => l.name === n);
  const make = pairs => pairs.map(([e, b]) => { const rows = emptyRows(); paint(rows, e); paint(rows, b); return { id: `${e.name}_${b.name}`, rows }; });
  const one = make(EYE_SET_ONE.eyes.flatMap(e => EYE_SET_ONE.brows.map(b => [byName(eyes, e), byName(brows, b)])));
  const two = make(eyes.flatMap(e => brows.map(b => [e, b])).filter(([e, b]) => !(EYE_SET_ONE.eyes.includes(e.name) && EYE_SET_ONE.brows.includes(b.name))));
  // a product whose picture equals one already made (not its own mirror partner) is an alias of it: the sad brow is the angled brow on the other eye
  const glyphs = [], aliases = [], same = (a, b) => a.length === b.length && a.every((v, k) => v === b[k]);
  const add = (name, rows, base, n) => { const mate = name.replace(/\.R$/, '.L'), e = glyphs.find(g => same(g.rows, rows) && !(name.endsWith('.R') && g.name === mate));
    if (e) aliases.push({ name, cp: e.cp, rows, joiner: false, alias: true }); else glyphs.push(makeGlyph(base + n.i++, rows, { name, source: 'portrait:eyes' })); };
  for (const [list, base] of [[one, 0xF0C00], [two, 0xF1200]]) {
    const n = { i: 0 };
    for (const p of list) add(`portrait.eye.${p.id}.L`, p.rows, base, n);
    for (const p of list) add(`portrait.eye.${p.id}.R`, mirror(p.rows), base, n);
  }
  return { glyphs, aliases };
}

/** 16 x 16 tiles drawn as text (src/portrait/nose.tiles): every tile becomes a left and a right part, named portrait.<family>.<id>.L and .R. */
export function parseTiles(text, file = '?') {
  const tiles = []; let cur = null; const flush = () => { if (cur) { tiles.push(cur); cur = null; } };
  for (const raw of text.split('\n')) {
    const l = raw.trimEnd(); if (l.startsWith('# ') || l === '#') continue;   // a comment is `# ...`: a row of all ink starts with # too
    const m = /^tile\s+(nose|bridge|mouth|chin|collar|jaw)\s+([a-z0-9_]+)\s+top=(\d+)$/.exec(l);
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

// ---- the nose-and-mouth family (the high-mouth layout, decided 2026-11-25) --------------------------------------------------
// A short nose on top and a mouth below it in one 16 x 16 tile, so row 3 is free for the chin, neck and collar. Made from the approved
// nose and mouth tiles: the nose is cut to at most 8 rows (the first rows, which meet the bridge, and the last 3, the wings), the mouth is
// placed with its lowest ink on row 14, with at least one blank row between them. The set is 4 noses x 7 mouths (the maintainer's choice).
export const NOSEMOUTH = { noses: ['small', 'wide', 'pointed', 'upturned'], mouths: ['neutral', 'smile', 'grin', 'frown', 'open', 'smirk', 'tusks'], lips: ['full', 'bow', 'cupid', 'smilefull', 'heart'] };   // the lips are the fuller, filled mouths, in a block of their own so no approved code point moves
const full = t => { const r = Array(16).fill('.'.repeat(16)); t.rows.forEach((s, i) => { r[t.top + i] = s; }); return r; };
const inkSpan = rows => { let a = -1, b = -1; rows.forEach((s, i) => { if (s.includes('#')) { if (a < 0) a = i; b = i; } }); return [a, b]; };
export function composeNoseMouth(nose, mouth) {
  const nr = full(nose), [na, nb] = inkSpan(nr), keep = nb - na + 1 <= 8 ? nr.slice(na, nb + 1) : [...nr.slice(na, na + 5), ...nr.slice(nb - 2, nb + 1)];
  const mr = full(mouth), [ma, mb] = inkSpan(mr), mouthRows = mr.slice(ma, mb + 1), mTop = 14 - (mouthRows.length - 1), noseEnd = na + keep.length - 1;
  if (mTop <= noseEnd + 1) throw new Error(`nose ${nose.id} and mouth ${mouth.id} touch (nose ends on row ${noseEnd}, mouth starts on row ${mTop})`);
  const rows = Array(16).fill('.'.repeat(16));
  const put = (list, top) => list.forEach((s, i) => { rows[top + i] = [...rows[top + i]].map((ch, k) => (ch === '#' || s[k] === '#' ? '#' : '.')).join(''); });
  put(keep, na); put(mouthRows, mTop);
  return { family: 'nosemouth', id: `${nose.id}_${mouth.id}`, top: 0, rows };
}
export function nosemouthParts(base = 0xF0E40, mouthIds = NOSEMOUTH.mouths) {
  const read = f => parseTiles(fs.readFileSync(path.join(ROOT, 'src', 'portrait', f), 'utf8'), 'src/portrait/' + f);
  const noses = read('nose.tiles').filter(t => t.family === 'nose'), mouths = read('mouth.tiles').filter(t => t.family === 'mouth');
  const list = []; for (const n of NOSEMOUTH.noses) for (const m of mouthIds) list.push(composeNoseMouth(noses.find(t => t.id === n), mouths.find(t => t.id === m)));
  const border = rows => rows[0] !== 0 || rows[15] !== 0 || rows.some(v => (v & 0x80) || (v & 0x01)), out = [], hs = list.map(t => ({ ...t, ...halves(t) }));
  hs.forEach((t, i) => out.push(makeGlyph(base + i, t.L, { name: `portrait.nosemouth.${t.id}.L`, source: 'portrait:nosemouth', joiner: border(t.L) })));
  hs.forEach((t, i) => out.push(makeGlyph(base + hs.length + i, t.R, { name: `portrait.nosemouth.${t.id}.R`, source: 'portrait:nosemouth', joiner: border(t.R) })));
  return out;
}
/** Every nose-and-mouth product: the 4 x 7 set at U+F0E40, then the 4 x 5 lips at U+F1100. */
export const allNosemouthParts = () => [...nosemouthParts(0xF0E40, NOSEMOUTH.mouths), ...nosemouthParts(0xF1100, NOSEMOUTH.lips)];

// ---- the chin family (the high-mouth layout, row 3): the chin lines in src/portrait/chin.tiles, each split into a left and a right part -------
export function chinParts(base = 0xF0E80) {
  const tiles = parseTiles(fs.readFileSync(path.join(ROOT, 'src', 'portrait', 'chin.tiles'), 'utf8'), 'src/portrait/chin.tiles').filter(t => t.family === 'chin');
  const border = rows => rows[0] !== 0 || rows[15] !== 0 || rows.some(v => (v & 0x80) || (v & 0x01)), hs = tiles.map(t => ({ ...t, ...halves(t) })), out = [];
  hs.forEach((t, i) => out.push(makeGlyph(base + i, t.L, { name: `portrait.chin.${t.id}.L`, source: 'portrait:chin', joiner: border(t.L) })));
  hs.forEach((t, i) => out.push(makeGlyph(base + hs.length + i, t.R, { name: `portrait.chin.${t.id}.R`, source: 'portrait:chin', joiner: border(t.R) })));
  return out;
}

// ---- the jaw contours (row 3, either side of the chin): a 16 x 16 tile per form, outer half (a) and inner half (b), left side drawn, right side its mirror ----
export function jawParts(base = 0xF0A00) {
  const tiles = parseTiles(fs.readFileSync(path.join(ROOT, 'src', 'portrait', 'jaw.tiles'), 'utf8'), 'src/portrait/jaw.tiles').filter(t => t.family === 'jaw');
  const border = rows => rows[0] !== 0 || rows[15] !== 0 || rows.some(v => (v & 0x80) || (v & 0x01)), left = [];
  for (const t of tiles) { const h = halves(t); left.push({ id: `${t.id}_a`, rows: h.L }, { id: `${t.id}_b`, rows: h.R }); }
  const out = left.map((p, i) => makeGlyph(base + i, p.rows, { name: `portrait.jaw.${p.id}.L`, source: 'portrait:jaw', joiner: border(p.rows) }));
  left.forEach((p, i) => { const m = mirror(p.rows); out.push(makeGlyph(base + left.length + i, m, { name: `portrait.jaw.${p.id}.R`, source: 'portrait:jaw', joiner: border(m) })); });
  return out;
}

// ---- the cheeks: single 8 x 16 cells, the outer face edge (_a) and the inner cheek marks (_b); the left side drawn, the right its mirror ----
export function parseCells(text, file = '?') {
  const cells = []; let cur = null; const flush = () => { if (cur) { cells.push(cur); cur = null; } };
  for (const raw of text.split('\n')) {
    const l = raw.trimEnd(); if (l.startsWith('# ') || l === '#') continue;   // a comment is `# ...`: a row of all ink starts with # too
    const m = /^cell\s+([a-z]+)\s+([a-z0-9_]+)\s+top=(\d+)$/.exec(l);
    if (m) { flush(); cur = { family: m[1], id: m[2], top: +m[3], rows: [] }; continue; }
    if (l === '') { flush(); continue; }
    if (!cur) throw new Error(`${file}: row outside a cell: "${l}"`);
    if (!/^[#.]{8}$/.test(l)) throw new Error(`${file}: cell ${cur.id}: row "${l}" is not 8 columns of # and .`);
    cur.rows.push(l);
  }
  flush(); for (const c of cells) if (c.top + c.rows.length > 16) throw new Error(`${file}: cell ${c.id} runs below row 15`);
  return cells;
}
/**
 * Single-cell parts from a cells file: the left side drawn, the right its mirror, named portrait.<family>.<id>.L/.R. A cell that is the same picture
 * as an existing glyph is not drawn again: it is returned as an alias, a named part that points at the existing glyph's code point. { glyphs, aliases }.
 */
export function cellParts(file, family, base, existing = []) {
  const cells = parseCells(fs.readFileSync(path.join(ROOT, 'src', 'portrait', file), 'utf8'), 'src/portrait/' + file).filter(c => (Array.isArray(family) ? family : [family]).includes(c.family));
  const toRows = c => { const r = emptyRows(); c.rows.forEach((s, i) => { let v = 0; for (let k = 0; k < 8; k++) if (s[k] === '#') v |= 0x80 >> k; r[c.top + i] = v; }); return r; };
  const border = rows => rows[0] !== 0 || rows[15] !== 0 || rows.some(v => (v & 0x80) || (v & 0x01)), glyphs = [], aliases = [];
  const same = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]), find = rows => existing.find(g => g.cp >= 0 && !(g.cp >= 0xE000 && g.cp < 0xF900) && (g.cp < 0xF0000 || isPartName(g.name)) && same(g.rows, rows));   // any glyph but the other private-use ones: the legacy blocks and an earlier portrait part included
  let n = 0;
  const add = (c, side, rows) => { const name = `portrait.${c.family}.${c.id}.${side}`, e = find(rows) || glyphs.find(g => same(g.rows, rows) && !(side === 'R' && g.name === name.replace(/\.R$/, '.L'))); if (e) aliases.push({ name, cp: e.cp, rows, joiner: border(rows), alias: true }); else glyphs.push(makeGlyph(base + n++, rows, { name, source: 'portrait:' + file.replace('.cells', ''), joiner: border(rows) })); };
  for (const c of cells) add(c, 'L', toRows(c));
  for (const c of cells) add(c, 'R', mirror(toRows(c)));
  return { glyphs, aliases };
}
export const cheekParts = (existing = []) => cellParts('cheeks.cells', 'cheek', 0xF0D80, existing);
export const cheekEarParts = (existing = []) => cellParts('cheek-ears.cells', 'cheek', 0xF0DA0, existing);
export const sideParts = (existing = []) => cellParts('sides.cells', ['side', 'neck'], 0xF0F00, existing);
const isPartName = name => typeof name === 'string' && name.startsWith('portrait.');
export const hairParts = (existing = []) => cellParts('hair.cells', 'hair', 0xF0F40, existing);
export const hairSideParts = (existing = []) => cellParts('hairside.cells', ['hairside', 'hairend'], 0xF1000, existing);
