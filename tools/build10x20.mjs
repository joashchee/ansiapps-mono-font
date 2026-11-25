#!/usr/bin/env node
// Build the 10 x 20 size from the 8 x 16 source (docs/SIZE-10X20.md). No network, no dependencies.
// Usage: node tools/build10x20.mjs [outDir]   (default: fonts/10x20/)
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './lib/pixels.mjs';
import { buildGlyphSet } from './lib/glyphset.mjs';
import { scaleGlyphs } from './lib/scale10x20.mjs';
import { toThemeHeader, toBdf20, toJson20 } from './lib/scaledfmt.mjs';

export function buildAll20() {
  const { glyphs } = buildGlyphSet();
  const scaled = scaleGlyphs(glyphs);
  return { glyphs: scaled, files: { 'ansiapps_mono10x20.h': toThemeHeader(scaled), 'AnsiappsMono10x20-Regular.bdf': toBdf20(scaled), 'ansiapps-mono10x20.json': toJson20(scaled) } };
}

if (import.meta.url === 'file://' + process.argv[1]) {
  const out = path.resolve(process.argv[2] || path.join(ROOT, 'fonts', '10x20'));
  fs.mkdirSync(out, { recursive: true });
  const { files, glyphs } = buildAll20();
  for (const [n, b] of Object.entries(files)) fs.writeFileSync(path.join(out, n), b);
  console.log(`built ${glyphs.length - 1} glyphs at 10 x 20 into ${out}`);
}
