#!/usr/bin/env node
// Build the 10 x 20 size from the 8 x 16 source (docs/SIZE-10X20.md). No network, no dependencies.
// Usage: node tools/build10x20.mjs [outDir]   (default: fonts/10x20/)
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './lib/pixels.mjs';
import { buildGlyphSet } from './lib/glyphset.mjs';
import { scaleGlyphs } from './lib/scale10x20.mjs';
import { toThemeHeader, toBdf20, toJson20, toPsf20, toRust20 } from './lib/scaledfmt.mjs';
import { buildSfnt, toWoff, toWoff2 } from './lib/sfnt.mjs';

// Font units: 64 per pixel, 20 pixels to the em; the baseline is the bottom of row 14 (BASE2 = 15 is the first row below it).
export const SFNT20 = { w: 10, h: 20, top: 15, font: { unitsPerEm: 1280, pixel: 64, advance: 640, ascent: 960, descent: 320 }, family: 'ANSIapps Mono 10x20', ps: 'ANSIappsMono10x20-Regular' };

export function buildAll20() {
  const { glyphs } = buildGlyphSet();
  const scaled = scaleGlyphs(glyphs);
  const ttf = buildSfnt(scaled, SFNT20);
  return { glyphs: scaled, files: { 'AnsiappsMono10x20-Regular.ttf': ttf, 'AnsiappsMono10x20-Regular.woff': toWoff(ttf), 'AnsiappsMono10x20-Regular.woff2': toWoff2(ttf), 'AnsiappsMono10x20-Regular.psf': toPsf20(scaled), 'ansiapps_mono10x20.rs': toRust20(scaled), 'ansiapps_mono10x20.h': toThemeHeader(scaled), 'AnsiappsMono10x20-Regular.bdf': toBdf20(scaled), 'ansiapps-mono10x20.json': toJson20(scaled) } };
}

if (import.meta.url === 'file://' + process.argv[1]) {
  const out = path.resolve(process.argv[2] || path.join(ROOT, 'fonts', '10x20'));
  fs.mkdirSync(out, { recursive: true });
  const { files, glyphs } = buildAll20();
  for (const [n, b] of Object.entries(files)) fs.writeFileSync(path.join(out, n), b);
  console.log(`built ${glyphs.length - 1} glyphs at 10 x 20 into ${out}`);
}
