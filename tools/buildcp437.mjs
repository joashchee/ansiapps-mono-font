#!/usr/bin/env node
// ANSIapps CP437: the 256 characters of code page 437, for DOS (a VGA text font holds no more), at 8 x 16 and 10 x 20.
// Only this font's own glyphs: no shape is drawn or imported here. No network, no dependencies. docs/CP437.md.
// Usage: node tools/buildcp437.mjs [outDir]   (default: fonts/cp437/)
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, loadJSON } from './lib/pixels.mjs';
import { buildGlyphSet } from './lib/glyphset.mjs';
import { scaleGlyphs } from './lib/scale10x20.mjs';

/** The Unicode character of each byte 00-FF. Bytes 01-1F and 7F are the pictures; byte 00 is blank. */
export function cp437Chars() {
  const text = loadJSON('data/cp437.json'), pics = loadJSON('data/cp437-pictures.json');
  return Array.from({ length: 256 }, (_, b) => { const k = b.toString(16).toUpperCase().padStart(2, '0'); return parseInt(pics[k] || text[k], 16); });
}

function pick(glyphs, chars) {
  const by = new Map(glyphs.map(g => [g.cp, g.rows]));
  return chars.map((cp, b) => {
    // byte 00 has no character: take the raw copy at U+F000
    const rows = by.get(b === 0 ? 0xF000 : cp);
    if (!rows) throw new Error(`CP437 byte ${b}: no glyph for U+${cp.toString(16)}`);
    return rows;
  });
}

/** Rows as bytes: one byte a row for 8 wide; two, big-endian and left-aligned (bit 15 the leftmost pixel), for 10 wide. */
function pack(rows, w) {
  if (w === 8) return Buffer.from(rows);
  const b = Buffer.alloc(rows.length * 2); rows.forEach((v, i) => b.writeUInt16BE(v << (16 - w), i * 2)); return b;
}

function bdf(g, w, h, descent) {
  const L = ['STARTFONT 2.1', 'COMMENT ANSIapps CP437: from ANSIapps Mono, (c) 2026 Joash Chee, MIT License',
    `FONT -ANSI-ANSIappsCP437-Medium-R-Normal--${h}-${h * 10}-75-75-C-${w * 10}-IBM-437`, `SIZE ${h} 75 75`, `FONTBOUNDINGBOX ${w} ${h} 0 -${descent}`,
    'STARTPROPERTIES 3', 'FAMILY_NAME "ANSIapps CP437"', `FONT_ASCENT ${h - descent}`, `FONT_DESCENT ${descent}`, 'ENDPROPERTIES', 'CHARS 256'];
  g.forEach((rows, i) => L.push(`STARTCHAR cp437_${i.toString(16).toUpperCase().padStart(2, '0')}`, `ENCODING ${i}`, 'SWIDTH 500 0', `DWIDTH ${w} 0`, `BBX ${w} ${h} 0 -${descent}`, 'BITMAP',
    ...pack(rows, w).toString('hex').toUpperCase().match(new RegExp(`.{${w === 8 ? 2 : 4}}`, 'g')), 'ENDCHAR'));
  L.push('ENDFONT', '');
  return Buffer.from(L.join('\n'), 'ascii');
}

export function buildCp437() {
  const { glyphs } = buildGlyphSet();
  const chars = cp437Chars();
  // byte 00 maps to U+0000 in the tables
  const table = chars.map((cp, b) => b === 0 ? 0 : cp);

  const g8 = pick(glyphs, chars), raw8 = Buffer.concat(g8.map(r => pack(r, 8)));
  // PSF1: magic, mode 2 (has a Unicode table), 16 bytes a glyph
  const tbl1 = Buffer.alloc(256 * 4); table.forEach((cp, i) => { tbl1.writeUInt16LE(cp, i * 4); tbl1.writeUInt16LE(0xFFFF, i * 4 + 2); });
  const psf8 = Buffer.concat([Buffer.from([0x36, 0x04, 0x02, 16]), raw8, tbl1]);

  const g20 = pick(scaleGlyphs(glyphs), chars), raw20 = Buffer.concat(g20.map(r => pack(r, 10)));
  // PSF2: 32 byte header, flags 1 (has a Unicode table, UTF-8)
  const head = Buffer.alloc(32); [0x864AB572, 0, 32, 1, 256, 40, 20, 10].forEach((v, i) => head.writeUInt32LE(v, i * 4));
  const psf20 = Buffer.concat([head, raw20, ...table.flatMap(cp => [Buffer.from(String.fromCodePoint(cp), 'utf8'), Buffer.from([0xFF])])]);

  return {
    'ANSICP437.F16': raw8, 'ANSICP437.PSF': psf8, 'ANSICP437.BDF': bdf(g8, 8, 16, 3),
    'ANSICP437.F20': raw20, 'ANSICP437-10X20.PSF': psf20, 'ANSICP437-10X20.BDF': bdf(g20, 10, 20, 5),
    'LICENSE.TXT': fs.readFileSync(path.join(ROOT, 'LICENSE-MIT')),
  };
}

if (import.meta.url === 'file://' + process.argv[1]) {
  const out = path.resolve(process.argv[2] || path.join(ROOT, 'fonts', 'cp437'));
  fs.mkdirSync(out, { recursive: true });
  for (const [n, b] of Object.entries(buildCp437())) fs.writeFileSync(path.join(out, n), b);
  console.log(`built ANSIapps CP437 (256 glyphs, 8 x 16 and 10 x 20) into ${out}`);
}
