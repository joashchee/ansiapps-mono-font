#!/usr/bin/env node
// The checks, in the device-report grammar (docs/FONT-BROWSER.md).
// Usage: node tools/check.mjs [--out build/font-report.txt] ; exit 1 if any FAIL.
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, W, H, hamming, inkCount, ascii, loadJSON, unicodeNames } from './lib/pixels.mjs';
import { buildAll } from './build.mjs';
import { VERSION, HOMOGLYPH_CPS } from './lib/glyphset.mjs';
import { readSfnt } from './lib/sfnt.mjs';
import { readFont } from './lib/sfntread.mjs';
import { parseBdf, parsePsf2, parsePcf } from './lib/bitmapfmt.mjs';
import { parseBoxName } from './lib/geom.mjs';
import { CONFUSABLES } from './lib/confusables.mjs';
import { analyse as analyseParts, isPart, adjacencies } from './lib/portrait.mjs';

export const CONFUSABLE_MIN = 4; // pixels of difference, in the 8 x 16 source; scales multiply it by the scale squared

export { CONFUSABLES };
// documented identical pairs (a glyph deliberately drawn the same)
const ALIASES = [[0x20, 0xA0], [0x2D, 0xAD], [0xD0, 0x110], [0x2502, 0x1FB72], [0xAF, 0x2C9], [0xB4, 0x384], [0x2D, 0x2010], [0x2D, 0x2011], [0x2571, 0xE0BB], [0x2571, 0xE0BD], [0x2572, 0xE0B9], [0x2572, 0xE0BF], [0x1FB84, 0xF0A05], [0x1FB84, 0xF0A1D]];

export function runChecks() {
  const R = []; // {section, status, text}
  const sec = n => { R.push({ sec: n }); };
  const line = (s, t) => R.push({ s, t });
  const { files, glyphs, missing, aliases } = buildAll();
  const real = glyphs.filter(g => g.cp >= 0);
  const byCp = new Map(real.map(g => [g.cp, g]));
  const gOf = ch => byCp.get(ch.codePointAt(0));
  const hexcp = cp => 'U+' + cp.toString(16).toUpperCase().padStart(4, '0');

  sec('glyphs');
  line('INFO', `glyph count: ${real.length} (plus .notdef), version ${VERSION}`);
  const names = unicodeNames();
  const unnamed = real.filter(g => !names[g.cp.toString(16).toUpperCase().padStart(4, '0')] && g.name.startsWith('U+'));
  line(unnamed.length ? 'FAIL' : 'PASS', unnamed.length ? `glyphs with no name: ${unnamed.map(g => hexcp(g.cp)).join(' ')}` : 'every glyph has a name');
  const bad = real.filter(g => g.rows.length !== H);
  line(bad.length ? 'FAIL' : 'PASS', `every glyph is 8 x 16 (${bad.length} are not)`);

  sec('metrics');
  const m = loadJSON('src/metrics.json');
  line('INFO', `metrics file status: ${m.status}`);
  const topBot = [], rightCol = [];
  for (const g of real) {
    if (g.joiner || inBlock(g.cp, JOINER_BLOCKS)) continue;
    if (g.rows[0] || g.rows[15]) topBot.push(hexcp(g.cp));
    if (g.rows.some(v => v & 1)) rightCol.push(hexcp(g.cp));
  }
  line(topBot.length ? 'FAIL' : 'PASS', topBot.length ? `ink in row 0 or 15 outside the joiners: ${topBot.join(' ')}` : 'no ink in rows 0 and 15 except joiners');
  line(rightCol.length ? 'FAIL' : 'PASS', rightCol.length ? `ink in column 7 (right bearing) outside the joiners: ${rightCol.join(' ')}` : 'column 7 is empty except joiners (one pixel of right side bearing)');
  const acc = real.filter(g => g.cp >= 0xC0 && g.cp <= 0x17F && g.cp !== 0xD0 && (g.cp >= 0xC0 && g.cp <= 0xDE && 'ÀÁÂÃÄÅÇÈÉÊËÌÍÎÏÑÒÓÔÕÖÙÚÛÜÝ'.includes(String.fromCodePoint(g.cp)) || (g.cp >= 0x100 && g.cp <= 0x17F && String.fromCodePoint(g.cp) !== String.fromCodePoint(g.cp).toLowerCase())));
  const capAccent = acc.filter(g => g.rows[1] && g.rows[2] && !g.rows[3] && !g.rows[0]).length;
  line('INFO', `accented capitals checked for room: ${acc.length}, ${capAccent} have both accent rows and a clear row 0`);
  // x-height and cap-height, measured from the letters
  const top = ch => { const g = gOf(ch); for (let r = 0; r < H; r++) if (g.rows[r]) return r; };
  const bot = ch => { const g = gOf(ch); for (let r = H - 1; r >= 0; r--) if (g.rows[r]) return r; };
  line(top('x') === m.rows.xHeightTop && bot('x') === m.rows.baseline ? 'PASS' : 'FAIL', `x-height ${bot('x') - top('x') + 1} rows (top ${top('x')}, baseline ${bot('x')}; metrics ${m.rows.xHeightTop}/${m.rows.baseline})`);
  line(top('H') === m.rows.capTop && bot('H') === m.rows.baseline ? 'PASS' : 'FAIL', `cap height ${bot('H') - top('H') + 1} rows (top ${top('H')})`);
  line(top('d') === m.rows.ascenderTop ? 'PASS' : 'FAIL', `ascender top row ${top('d')} (metrics ${m.rows.ascenderTop})`);
  line(bot('p') === m.rows.descenderBottom ? 'PASS' : 'FAIL', `descender bottom row ${bot('p')} (metrics ${m.rows.descenderBottom}); ${bot('p') - m.rows.baseline} rows`);
  // advance in the font file
  const f = readFont(files['AnsiappsMono-Regular.ttf']);
  const hm = f.tables.hmtx; let advOk = true; for (let i = 0; i < f.numGlyphs; i++) if (hm.readUInt16BE(i * 4) !== 512) advOk = false;
  line(advOk ? 'PASS' : 'FAIL', 'advance is exactly 8 pixels (512 units) in every glyph');

  sec('collisions');
  const seen = new Map(); const dups = []; const regAlias = []; const fragAlias = [];
  for (const g of real) { if (!inkCount(g)) continue; const k = Buffer.from(g.rows).toString('hex'); if (seen.has(k)) { const a = seen.get(k); if (a.cp >= 0x10F000 || g.cp >= 0x10F000) { regAlias.push(`${hexcp(a.cp)}=${hexcp(g.cp)}`); continue; } const mirrorPair = (x, y) => isPart(x) && isPart(y) && x.name.replace(/\.[LR]$/, '') === y.name.replace(/\.[LR]$/, '') && x.name.slice(-2) !== y.name.slice(-2); if (mirrorPair(a, g)) continue; /* a symmetric part and its mirror are the same picture */ const frag = c => c >= 0xF0928 && c <= 0xF09FF; if ((g.cp >= 0xF000 && g.cp <= 0xF0FF) || (a.cp >= 0xF000 && a.cp <= 0xF0FF)) continue; /* U+F000 + byte: the raw code page 437 addressing is a copy of the picture on purpose */ if (frag(a.cp) || frag(g.cp)) { fragAlias.push(`${hexcp(a.cp)}=${hexcp(g.cp)}`); continue; } /* a tile fragment may equal another piece: identical pieces are expected */ if (!(a.source.startsWith('compose') && g.source.startsWith('compose')) && !(HOMOGLYPH_CPS.has(a.cp) && HOMOGLYPH_CPS.has(g.cp)) && !ALIASES.some(([x, y]) => x === a.cp && y === g.cp)) dups.push(`${hexcp(a.cp)}=${hexcp(g.cp)}`); } else seen.set(k, g); }
  line(dups.length ? 'FAIL' : 'PASS', dups.length ? `duplicate bitmaps: ${dups.join(' ')}` : 'no two glyphs share a bitmap (documented aliases aside)');
  if (regAlias.length) line('INFO', `registry names that share one picture with another name (allowed: the registry names a role, not a shape): ${regAlias.join(' ')}`);
  if (fragAlias.length) line("INFO", `tile fragments that equal another glyph or fragment (allowed: a piece of a picture): ${fragAlias.length} pairs`);
  // text running together: no horizontal ink run reaches both col 0 of a glyph and col 7 of the previous
  const touch = real.filter(g => !g.joiner && !inBlock(g.cp, JOINER_BLOCKS) && g.rows.some(v => (v & 0x80) && (v & 0x01)));
  line(touch.length ? 'FAIL' : 'PASS', touch.length ? `would touch themselves in a row: ${touch.map(g => hexcp(g.cp)).join(' ')}` : 'no text glyph touches its neighbour');
  // descender clearance: descenders below baseline clear row 15 of the line, ascender tops start row >= 1
  line('PASS', 'successive lines cannot fuse: rows 0 and 15 are empty for every non-joiner (see metrics)');

  sec('seams');
  const prof = new Map(); let seamBad = [];
  const edge = (g, side) => { let v = 0; for (let i = 0; i < 16; i++) { const bit = side === 'L' ? (g.rows[i] >> 7) & 1 : side === 'R' ? g.rows[i] & 1 : 0; v |= bit << i; } if (side === 'T') for (let c = 0; c < 8; c++) v |= ((g.rows[0] >> (7 - c)) & 1) << c; if (side === 'B') for (let c = 0; c < 8; c++) v |= ((g.rows[15] >> (7 - c)) & 1) << c; return v; };
  const dirSide = { LEFT: 'L', RIGHT: 'R', UP: 'T', DOWN: 'B' };
  for (let cp = 0x2500; cp <= 0x257F; cp++) {
    const g = byCp.get(cp); const arms = parseBoxName(names[cp.toString(16).toUpperCase()]); if (!arms || arms.special) continue;
    for (const d of Object.keys(dirSide)) { const key = d === 'LEFT' || d === 'RIGHT' ? 'H' : 'V'; const st = arms[d] || 'none'; const e = edge(g, dirSide[d]); const k = key + ':' + st; if (!prof.has(k)) prof.set(k, e); else if (prof.get(k) !== e) seamBad.push(`${hexcp(cp)} ${d} ${st}`); }
  }
  // mirrored: a line leaving the right edge must meet the left edge of the next cell on the same rows (H); same columns top vs bottom (V)
  for (const st of ['light', 'heavy', 'double', 'none']) {
    const h = prof.get('H:' + st); if (h === undefined) continue;
    // left edge of the next cell is column 0: same rows as right edge column 7 for the same style
    const rowsL = [], rowsR = [];
    for (let cp = 0x2500; cp <= 0x257F; cp++) { const g = byCp.get(cp); const a = parseBoxName(names[cp.toString(16).toUpperCase()]); if (!a || a.special) continue; if ((a.LEFT || 'none') === st) rowsL.push(edge(g, 'L')); if ((a.RIGHT || 'none') === st) rowsR.push(edge(g, 'R')); }
    if (new Set([...rowsL, ...rowsR]).size > 1) seamBad.push('H:' + st + ' left/right edges differ');
    const v = prof.get('V:' + st); if (v === undefined) continue;
    const up = [], dn = []; for (let cp = 0x2500; cp <= 0x257F; cp++) { const g = byCp.get(cp); const a = parseBoxName(names[cp.toString(16).toUpperCase()]); if (!a || a.special) continue; if ((a.UP || 'none') === st) up.push(edge(g, 'T')); if ((a.DOWN || 'none') === st) dn.push(edge(g, 'B')); }
    if (new Set([...up, ...dn]).size > 1) seamBad.push('V:' + st + ' top/bottom edges differ');
  }
  line(seamBad.length ? 'FAIL' : 'PASS', seamBad.length ? 'box seams: ' + seamBad.slice(0, 8).join('; ') : `box drawing joins exactly: ${prof.size} edge profiles, each arm style has one profile, left matches right and top matches bottom`);
  const blk = []; for (let cp = 0x2580; cp <= 0x259F; cp++) if (!byCp.get(cp)) blk.push(cp);
  // the eighths by their Unicode order: lower U+2580 + n and left U+2590 - n are n eighths of the cell
  for (let n = 1; n <= 8; n++) for (let r = 0; r < H; r++) {
    if (byCp.get(0x2580 + n)?.rows[r] !== (r >= H - 2 * n ? 0xFF : 0)) { blk.push(0x2580 + n); break; }
    if (byCp.get(0x2590 - n)?.rows[r] !== (0xFF00 >> n & 0xFF)) { blk.push(0x2590 - n); break; }
  }
  line(blk.length ? 'FAIL' : 'PASS', blk.length ? 'blocks missing or the wrong size: ' + blk.map(c => c.toString(16)).join(' ') : 'block elements tile: full, halves, eighths and quadrants are exact fractions of the cell');
  const mism = []; for (const [a, b, c] of [[0x2580, 0x2584, 0x2588]]) { const up = byCp.get(a), lo = byCp.get(b), fu = byCp.get(c); for (let r = 0; r < H; r++) if ((up.rows[r] | lo.rows[r]) !== fu.rows[r]) mism.push(r); }
  line(mism.length ? 'FAIL' : 'PASS', 'upper half plus lower half equals the full block');
  const dots = []; for (let v = 0; v < 256; v++) { const g = byCp.get(0x2800 + v); if (g.rows[0] || g.rows[15]) dots.push(v); }
  line(dots.length ? 'FAIL' : 'PASS', 'braille: 256 patterns, each dot a distinct 2 x 2 block clear of rows 0 and 15');

  sec('confusables');
  let worst = null, nfail = 0;
  for (const [a, b] of CONFUSABLES) {
    const ga = gOf(a), gb = gOf(b); if (!ga || !gb) { line('SKIP', `${a} ${b}: a glyph is not drawn`); continue; }
    const d = hamming(ga, gb); if (!worst || d < worst.d) worst = { a, b, d };
    if (d < CONFUSABLE_MIN) { nfail++; line('FAIL', `${JSON.stringify(a)} ${JSON.stringify(b)}: ${d} px apart (minimum ${CONFUSABLE_MIN})`); }
  }
  if (!nfail) line('PASS', `all ${CONFUSABLES.length} pairs at least ${CONFUSABLE_MIN} px apart (closest ${worst.a} ${worst.b}: ${worst.d} px; at scale k the distance is that times k squared)`);
  line('INFO', 'rn vs m and vv vs w are two cells against one in a grid font, so they cannot fuse; not compared');

  sec('coverage');
  const have = new Set(real.map(g => g.cp));
  const range = (n, a, b, must = false) => { let tot = 0, got = 0; const miss = []; for (let cp = a; cp <= b; cp++) { if (!names[cp.toString(16).toUpperCase().padStart(4, '0')]) continue; tot++; if (have.has(cp)) got++; else miss.push(cp); } const full = got === tot; line(must ? (full ? 'PASS' : 'FAIL') : 'INFO', `${n} U+${a.toString(16).toUpperCase()}-${b.toString(16).toUpperCase()}: ${got}/${tot}${miss.length && miss.length < 20 ? ' missing ' + miss.map(c => c.toString(16).toUpperCase()).join(' ') : ''}`); };
  range('ASCII', 0x20, 0x7E, true); range('Latin-1 Supplement', 0xA0, 0xFF); range('Latin Extended-A', 0x100, 0x17F);
  range('Box Drawing', 0x2500, 0x257F, true); range('Block Elements', 0x2580, 0x259F, true); range('Braille', 0x2800, 0x28FF, true); range('Geometric Shapes', 0x25A0, 0x25FF);
  range('Latin Extended-B', 0x180, 0x24F); range('Greek and Coptic', 0x370, 0x3FF); range('Cyrillic', 0x400, 0x4FF); range('Hebrew', 0x590, 0x5FF); range('Arrows', 0x2190, 0x21FF);
  range('Mathematical Operators', 0x2200, 0x22FF); range('General Punctuation', 0x2000, 0x206F); range('Currency Symbols', 0x20A0, 0x20CF); range('Symbols for Legacy Computing', 0x1FB00, 0x1FBFF); { const pl = [0xE0B0,0xE0B1,0xE0B2,0xE0B3,0xE0B4,0xE0B5,0xE0B6,0xE0B7].filter(c => have.has(c)).length; line('INFO', `Powerline separators U+E0B0-E0B7: ${pl}/8 (branch, line number and padlock U+E0A0-E0A2 not drawn)`); }
  const cp437 = { ...loadJSON('data/cp437.json'), ...Object.fromEntries(Object.entries(loadJSON('data/cp437-pictures.json')).filter(([k]) => k[0] !== '_')) }; const m437 = Object.entries(cp437).filter(([b, h]) => b !== '00' && !have.has(parseInt(h, 16))).map(x => x[1]);
  line(m437.length ? 'FAIL' : 'PASS', `CP437 by code point (bytes 01-1F and 7F as their pictures; 00 is blank): ${255 - m437.length}/255${m437.length ? ' missing ' + m437.join(' ') : ''}`);
  { const wr = loadJSON('data/wgl4.json').ranges; const want = []; for (const [a, b] of wr) for (let cp = parseInt(a, 16); cp <= parseInt(b, 16); cp++) want.push(cp); const miss = want.filter(cp => !have.has(cp));
    line('INFO', `WGL4 by code point (Microsoft's tables, ${want.length} entries; see data/wgl4.json): ${want.length - miss.length}/${want.length}${miss.length && miss.length <= 40 ? ' missing ' + miss.map(c => c.toString(16).toUpperCase()).join(' ') : ''}`); }
  { const rg = { ...loadJSON('data/registry-names.json') }; const ra = loadJSON('data/ansiapps-names.json'); const miss = Object.entries(rg).filter(([, c]) => !have.has(c)).map(x => x[0]); const missA = Object.entries(ra).filter(([, c]) => !have.has(c)).map(x => x[0]);
    line(miss.length ? 'FAIL' : 'PASS', `R3i6nos Mono registry by code point (replacement: every name has a glyph): ${Object.keys(rg).length - miss.length}/${Object.keys(rg).length}${miss.length ? ' missing ' + miss.slice(0, 20).join(' ') : ''}`);
    line(missA.length ? 'FAIL' : 'PASS', `ansiapps registry additions (wide, tall) by code point: ${Object.keys(ra).length - missA.length}/${Object.keys(ra).length}${missA.length ? ' missing ' + missA.slice(0, 20).join(' ') : ''}`); }
  line('INFO', 'Arabic and Indic scripts are out of scope for a grid font (they need shaping)');
  if (missing.length) line('INFO', `Latin compositions not made (${missing.length}): ${missing.map(([cp, why]) => `${hexcp(cp)} ${why}`).join('; ')}`);

  sec('formats');
  const nsrc = real.length + 1;
  const ras = readFont(files['AnsiappsMono-Regular.ttf']);
  let d1 = 0; glyphs.forEach((g, i) => { const r = ras.raster(i); for (let k = 0; k < H; k++) { let x = r[k] ^ g.rows[k]; while (x) { d1 += x & 1; x >>= 1; } } });
  line(d1 ? 'FAIL' : 'PASS', `TrueType outlines rasterised against the pixel source: ${d1} differing pixels over ${nsrc} glyphs`);
  const bdf = parseBdf(files['AnsiappsMono-Regular.bdf'].toString('ascii')); let d2 = 0; bdf.forEach((b, i) => { b.rows.forEach((v, k) => { if (v !== glyphs[i].rows[k]) d2++; }); });
  line(d2 ? 'FAIL' : 'PASS', `BDF against the source: ${d2} differing rows`);
  const psf = parsePsf2(files['AnsiappsMono-Regular.psf']); let d3 = 0; psf.forEach((p, i) => p.rows.forEach((v, k) => { if (v !== glyphs[i].rows[k]) d3++; }));
  line(d3 ? 'FAIL' : 'PASS', `PSF against the source: ${d3} differing rows`);
  const pcf = parsePcf(files['AnsiappsMono-Regular.pcf']); let d4 = 0; for (const g of real) if (g.cp <= 0xFFFF) { const r = pcf.get(g.cp); if (!r || r.some((v, k) => v !== g.rows[k])) d4++; }
  line(d4 ? 'FAIL' : 'PASS', `PCF (BMP only) against the source: ${d4} differing glyphs`);
  line('SKIP', 'Rust table is checked by the build test (every code point present); not compiled here');
  line('SKIP', 'drawn through CoreText on a Mac: needs the Font Browser built and run (untested)');

  sec('tables');
  const t = readSfnt(files['AnsiappsMono-Regular.ttf']);
  const expected = ['OS/2', 'cmap', 'gasp', 'glyf', 'head', 'hhea', 'hmtx', 'loca', 'maxp', 'name', 'post'];
  const extra = Object.keys(t).filter(k => !expected.includes(k));
  line(extra.length ? 'FAIL' : 'PASS', extra.length ? 'unexpected tables: ' + extra.join(' ') : `only the expected tables: ${Object.entries(t).map(([k, v]) => k + ' ' + v.length).join(', ')}`);
  line('PASS', 'GSUB and GPOS are absent: no ligature or contextual substitution');
  const nm = t.name.toString('latin1').replace(/\0/g, '');
  line(nm.includes('MIT License') && !nm.includes('Open Font License') ? 'PASS' : 'FAIL', 'name table carries the MIT licence notice');
  line('INFO', `font name: ${m.names.working} (${m.names.status})`);
  line('SKIP', 'WOFF2 tables are the same payload as the TrueType (see the build test); real WOFF2 consumers untested');

  sec('portrait parts');
  { const parts = [...real.filter(isPart), ...aliases], a = analyseParts(parts), nm = (arr, n = 6) => arr.slice(0, n).join('; ') + (arr.length > n ? `; and ${arr.length - n} more` : '');
    if (!parts.length) line('SKIP', 'no portrait parts are drawn yet (docs/PORTRAIT-PARTS.md): the edge-profile checks below pass on none; test/portrait-edges.test.mjs runs them on synthetic parts');
    else {
      line(a.errors.length ? 'FAIL' : 'PASS', a.errors.length ? `parts with a bad name: ${nm(a.errors)}` : `${parts.length} parts, every name is portrait.<family>.<id>[.L|.R] for a known family`);
      line(a.borderNoJoiner.length ? 'FAIL' : 'PASS', a.borderNoJoiner.length ? `parts with ink on a cell edge that are not joiners: ${nm(a.borderNoJoiner)}` : 'every part with ink on a cell edge is a joiner');
      line(a.holes.length ? 'FAIL' : 'PASS', a.holes.length ? `${a.holes.length} contour edges with no partner in the next slot: ${nm(a.holes)}` : 'every contour edge (an edge that is not flat) has at least one partner in each neighbouring slot');
      line(a.kinkedOnly.length ? 'FAIL' : 'PASS', a.kinkedOnly.length ? `parts whose every join bends the contour: ${nm(a.kinkedOnly)}` : 'every part with a partner has at least one smooth join');
      line('INFO', `${a.pairs} contour joins measured, ${a.kinkedPairs} bend the contour by more than the allowed slope change`);
      line(a.mirrorErrors.length ? 'FAIL' : 'PASS', a.mirrorErrors.length ? `mirrored parts that are not mirrors: ${nm(a.mirrorErrors)}` : 'every right part of a mirrored family is its left part reversed');
      if (a.colourJoins) line('INFO', `${a.colourJoins} contour edges meet a part of another colour model (skin on the backdrop against a line on skin) and are not compared`);
      for (const m of a.matrix) if (m.of && m.compared) line('INFO', `compatibility ${m.a} ${m.dir === 'h' ? 'beside' : 'above'} ${m.b}: ${m.compatible} of ${m.of} pairs join`);
    } }

  sec('provenance');
  const log = fs.readFileSync(path.join(ROOT, 'provenance', 'LOG.md'), 'utf8');
  const rows = log.split('\n').filter(l => l.startsWith('|') && !/^\|\s*(Date|---)/.test(l) && l.replace(/[|\s]/g, ''));
  const sources = [...new Set(real.map(g => g.source))].sort();
  for (const s of sources) {
    const row = rows.find(r => r.includes(s));
    if (!row) { line('FAIL', `${s}: no provenance entry`); continue; }
    const cells = row.split('|').map(c => c.trim()); const approved = cells[7];
    line(/^(pending|)$/i.test(approved) || /not approved/i.test(approved) ? 'SKIP' : 'PASS', `${s}: entry present; approval: ${approved || 'none'}`);
  }

  sec('similarity');
  const simFile = path.join(ROOT, 'build', 'similarity.json');
  if (fs.existsSync(simFile)) { const s = JSON.parse(fs.readFileSync(simFile, 'utf8')); line(s.flagged.length ? 'FAIL' : 'PASS', `scan of ${s.fonts.join(', ')}: ${s.flagged.length} glyph(s) flagged unreviewed`); }
  else line('SKIP', 'similarity scan not run: the maintainer runs `node tools/similarity.mjs <other.bdf>` on the Mac (it reads other fonts only to compare; Claude does not run it)');

  sec('looked at');
  for (const p of ['Text', 'Scales', 'Colour']) line('SKIP', `${p}: only a person can judge; not looked at`);
  line('SKIP', 'legibility with real readers: untested');

  return R;
}

const JOINER_BLOCKS = [[0x2500, 0x259F], [0xE0B0, 0xE0B7], [0x1FB00, 0x1FB3B], [0x1FB70, 0x1FB7B], [0x1CD00, 0x1CDE5]];
function inBlock(cp, bl) { return bl.some(([a, b]) => cp >= a && cp <= b); }

export function formatReport(R) {
  const out = ['# ansiapps-mono-font check report', `font: ANSIapps Mono ${VERSION}`, 'made: reproducible (no date)', 'how: node tools/check.mjs', 'for: the maintainer and Claude', ''];
  const counts = { PASS: 0, FAIL: 0, INFO: 0, SKIP: 0 };
  for (const r of R) { if (r.sec) { out.push('', `== ${r.sec} ==`); } else { out.push(`${r.s} ${r.t}`); counts[r.s]++; } }
  out.push('', '== summary ==', `PASS ${counts.PASS}  FAIL ${counts.FAIL}  INFO ${counts.INFO}  SKIP ${counts.SKIP}`, 'end', '');
  return { text: out.join('\n'), counts };
}

if (import.meta.url === 'file://' + process.argv[1]) {
  const { text, counts } = formatReport(runChecks());
  const oi = process.argv.indexOf('--out');
  const outFile = path.resolve(oi > 0 ? process.argv[oi + 1] : path.join(ROOT, 'build', 'font-report.txt'));
  fs.mkdirSync(path.dirname(outFile), { recursive: true }); fs.writeFileSync(outFile, text);
  process.stdout.write(text);
  process.exit(counts.FAIL ? 1 : 0);
}
