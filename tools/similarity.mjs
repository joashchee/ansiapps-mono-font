#!/usr/bin/env node
// Similarity scan (CLAUDE.md rule 4). The MAINTAINER runs this on the Mac:
//   node tools/similarity.mjs /path/to/other-8x16.bdf [more.bdf ...]
// It reads other fonts only to compare, writes build/similarity.json (flags) and
// build/similarity.txt (a list). Claude does not run it and does not read its
// output or the other fonts, so nothing in the drawing is informed by them.
// A glyph is flagged when it is within max(2, 4% of its ink) pixels of a glyph
// at the same code point, or within 1 pixel of any glyph. Reviews are recorded
// in provenance/similarity-reviews.json as { "<cp hex>": "decision, who, when" }.
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, inkCount } from './lib/pixels.mjs';
import { buildGlyphSet } from './lib/glyphset.mjs';

function readBdf(file) {
  const out = []; let cur = null, bm = false, bbx = null;
  for (const l of fs.readFileSync(file, 'latin1').split('\n')) {
    if (l.startsWith('ENCODING ')) { cur = { cp: +l.slice(9), rows: [] }; bbx = null; }
    else if (l.startsWith('BBX ')) bbx = l.slice(4).split(' ').map(Number);
    else if (l === 'BITMAP') bm = true;
    else if (l === 'ENDCHAR') { bm = false; if (bbx && bbx[0] === 8 && bbx[1] === 16 && cur.cp >= 0) { cur.rows = cur.rows.map(r => r); out.push(cur); } }
    else if (bm && l.trim()) cur.rows.push(parseInt(l.trim().slice(0, 2), 16));
  }
  return out.filter(g => g.rows.length === 16);
}
const dist = (a, b) => { let n = 0; for (let i = 0; i < 16; i++) { let x = a[i] ^ b[i]; while (x) { n += x & 1; x >>= 1; } } return n; };

const files = process.argv.slice(2);
if (!files.length) { console.error('usage: node tools/similarity.mjs other.bdf [...]'); process.exit(2); }
const reviews = fs.existsSync(path.join(ROOT, 'provenance', 'similarity-reviews.json')) ? JSON.parse(fs.readFileSync(path.join(ROOT, 'provenance', 'similarity-reviews.json'), 'utf8')) : {};
const { glyphs } = buildGlyphSet(); const mine = glyphs.filter(g => g.cp >= 0 && inkCount(g) >= 6);
const flagged = [], lines = [];
for (const f of files) {
  const other = readBdf(f), byCp = new Map(other.map(g => [g.cp, g]));
  for (const g of mine) {
    const ink = inkCount(g), tol = Math.max(2, Math.floor(ink * 0.04));
    const same = byCp.get(g.cp); const ds = same ? dist(g.rows, same.rows) : 99;
    let best = { d: 99, cp: -1 }; for (const o of other) { const d = dist(g.rows, o.rows); if (d < best.d) best = { d, cp: o.cp }; }
    const hit = ds <= tol ? { why: 'same code point', d: ds, otherCp: g.cp } : best.d <= 1 ? { why: 'any code point', d: best.d, otherCp: best.cp } : null;
    if (hit) { const key = g.cp.toString(16).toUpperCase(); const reviewed = !!reviews[key]; flagged.push({ cp: g.cp, font: path.basename(f), ...hit, reviewed }); lines.push(`U+${key} ~ ${path.basename(f)} U+${hit.otherCp.toString(16).toUpperCase()} (${hit.why}, ${hit.d} px)${reviewed ? ' reviewed: ' + reviews[key] : ''}`); }
  }
}
fs.mkdirSync(path.join(ROOT, 'build'), { recursive: true });
fs.writeFileSync(path.join(ROOT, 'build', 'similarity.json'), JSON.stringify({ fonts: files.map(f => path.basename(f)), flagged: flagged.filter(x => !x.reviewed), all: flagged }, null, 1));
fs.writeFileSync(path.join(ROOT, 'build', 'similarity.txt'), lines.join('\n') + '\n');
console.log(`${flagged.length} glyph(s) flagged, ${flagged.filter(x => !x.reviewed).length} unreviewed; see build/similarity.txt`);
