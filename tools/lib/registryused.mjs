// Registry names that the r3i6nos apps call (docs/UI-GLYPHS.md, "Names the apps call"): glyphs under R3i6nos Mono's registry names (names and
// code points only, data/registry-names.json), drawn clean-room in src/registry/used.cells. A one-cell glyph is 8 x 16; a two-cell glyph is
// 16 x 16, split into the registry's code point (left) and the next one (right, named `<name>.cell2`); three and four cells likewise (`.cell3`, `.cell4`); `rows=2` makes a block two cells tall, the second row at the next code points (`<name>.row2`, `<name>.row2.cell2`).
import fs from 'node:fs';
import path from 'node:path';
import { makeGlyph, loadJSON, ROOT } from './pixels.mjs';

export function registryUsedGlyphs() {
  const reg = { ...loadJSON('data/registry-names.json'), ...loadJSON('data/ansiapps-names.json') };   // R3i6nos Mono's names, then the ansiapps additions (U+10FE00 and on, append only)
  const text = fs.readFileSync(path.join(ROOT, 'src/registry/used.cells'), 'utf8');
  const out = [];
  let cur = null;
  const flush = () => {
    if (!cur) return;
    const w = cur.cells * 8;
    if (cur.rows.length !== 16 * cur.tall || cur.rows.some(r => r.length !== w)) throw new Error(`used.cells: ${cur.name} must be ${w} columns by ${16 * cur.tall} rows`);
    if (!(cur.name in reg)) throw new Error('not in registry: ' + cur.name);
    for (let t = 0; t < cur.tall; t++) for (let k = 0; k < cur.cells; k++) {
      const rows = cur.rows.slice(t * 16, t * 16 + 16).map(r => { let v = 0; for (let c = 0; c < 8; c++) if (r[k * 8 + c] === '#') v |= 0x80 >> c; return v; });
      const edge = rows[0] || rows[15] || rows.some(v => (v & 0x80) || (v & 0x01));
      const name = cur.name + (t ? `.row${t + 1}` : '') + (k ? `.cell${k + 1}` : '');
      out.push(makeGlyph(reg[cur.name] + t * cur.cells + k, rows, { name, joiner: !!edge, source: 'registry:used' }));
    }
    cur = null;
  };
  for (const line of text.split('\n')) {
    if (line.startsWith('# ')) continue;
    const m = line.match(/^cell (\S+) cells=([1-4])(?: rows=([12]))? top=0$/);
    if (m) { flush(); cur = { name: m[1], cells: +m[2], tall: +(m[3] || 1), rows: [] }; }
    else if (/^[.#]+$/.test(line) && cur) cur.rows.push(line);
    else if (line.trim() === '') flush();
  }
  flush();
  return out;
}
