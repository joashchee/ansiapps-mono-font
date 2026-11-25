#!/usr/bin/env node
// Build every output from the pixel source. No network, no dependencies.
// Usage: node tools/build.mjs [outDir]   (default: fonts/)
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, nameOf } from './lib/pixels.mjs';
import { buildGlyphSet, VERSION } from './lib/glyphset.mjs';
import { buildSfnt, toWoff, toWoff2 } from './lib/sfnt.mjs';
import { specimenHtml } from './specimen.mjs';
import { toBdf, toPsf2, toPcf, toRust, toJson } from './lib/bitmapfmt.mjs';
import { sidecar, isPart } from './lib/portrait.mjs';

export function buildAll() {
  const { glyphs, missing, aliases } = buildGlyphSet();
  const ttf = buildSfnt(glyphs);
  const files = {
    'AnsiappsMono-Regular.ttf': ttf,
    'AnsiappsMono-Regular.woff': toWoff(ttf),
    'AnsiappsMono-Regular.woff2': toWoff2(ttf),
    'AnsiappsMono-Regular.bdf': toBdf(glyphs),
    'AnsiappsMono-Regular.pcf': toPcf(glyphs),
    'AnsiappsMono-Regular.psf': toPsf2(glyphs),
    'ansiapps_mono.rs': toRust(glyphs),
    'ansiapps-mono.json': toJson(glyphs, g => g.name),
    'portrait-glyphs.json': Buffer.from(JSON.stringify(sidecar([...glyphs.filter(g => g.cp >= 0 && isPart(g)), ...aliases]), null, 1) + '\n'),
    'specimen.html': Buffer.from(specimenHtml()),
  };
  return { files, glyphs, missing, aliases };
}

if (import.meta.url === 'file://' + process.argv[1]) {
  const out = path.resolve(process.argv[2] || path.join(ROOT, 'fonts'));
  fs.mkdirSync(out, { recursive: true });
  const { files, glyphs, missing } = buildAll();
  for (const [n, b] of Object.entries(files)) fs.writeFileSync(path.join(out, n), b);
  console.log(`built ${glyphs.length} glyphs (v${VERSION}) into ${out}; ${missing.length} Latin compositions not made`);
}
