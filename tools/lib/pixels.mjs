// Pixel source parser and glyph model. Zero dependencies.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
export const W = 8, H = 16;

export function loadJSON(rel) { return JSON.parse(fs.readFileSync(path.join(ROOT, rel), 'utf8')); }

let _names;
export function unicodeNames() {
  if (!_names) _names = loadJSON('data/unicode-names.json').names;
  return _names;
}
export function nameOf(cp) {
  const n = unicodeNames()[cp.toString(16).toUpperCase().padStart(4, '0')];
  return n || ('U+' + cp.toString(16).toUpperCase().padStart(4, '0'));
}

/** A glyph: { cp, name, rows: Uint8Array(16) (bit 7 = column 0), joiner, source } */
export function makeGlyph(cp, rows, opts = {}) {
  return { cp, name: opts.name || nameOf(cp), rows: Uint8Array.from(rows), joiner: !!opts.joiner, source: opts.source || '' };
}
export const emptyRows = () => new Array(H).fill(0);

export function parseGlyphs(text, source) {
  const out = [];
  const lines = text.split('\n');
  let cur = null;
  const flush = () => {
    if (!cur) return;
    const rows = emptyRows();
    if (cur.top + cur.lines.length > H) throw new Error(`${source}: U+${cur.cp.toString(16)} runs off the cell`);
    cur.lines.forEach((l, i) => {
      if (l.length < 7 || l.length > 8 || /[^#.]/.test(l)) throw new Error(`${source}: U+${cur.cp.toString(16)} bad row "${l}"`);
      let v = 0;
      for (let c = 0; c < W; c++) if (l[c] === '#') v |= 0x80 >> c;
      rows[cur.top + i] = v;
    });
    out.push(makeGlyph(cur.cp, rows, { joiner: cur.joiner, source, name: cur.name }));
    cur = null;
  };
  for (const raw of lines) {
    const l = raw.trimEnd();
    if (l.startsWith('#') && !l.startsWith('#.') && !/^#+$/.test(l) && !/^[#.]+$/.test(l)) { continue; }
    const h = /^U\+([0-9A-Fa-f]{4,6})\s*(.*)$/.exec(l);
    if (h) {
      flush();
      cur = { cp: parseInt(h[1], 16), top: 0, joiner: false, name: undefined, lines: [] };
      for (const t of h[2].split(/\s+/).filter(Boolean)) {
        if (t.startsWith('top=')) cur.top = +t.slice(4);
        else if (t === 'joiner') cur.joiner = true;
        else if (t.startsWith('name=')) cur.name = t.slice(5).includes('.') ? t.slice(5) : t.slice(5).replace(/_/g, ' ');
      }
      continue;
    }
    if (l === '') { flush(); continue; }
    if (cur) cur.lines.push(l);
  }
  flush();
  return out;
}

export function loadSourceGlyphs() {
  const dir = path.join(ROOT, 'src', 'glyphs');
  const all = [];
  for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.glyphs')).sort())
    all.push(...parseGlyphs(fs.readFileSync(path.join(dir, f), 'utf8'), 'src/glyphs/' + f));
  return all;
}

export const px = (g, r, c) => (g.rows[r] >> (7 - c)) & 1;
export function inkCount(g) { let n = 0; for (const v of g.rows) { let x = v; while (x) { n += x & 1; x >>= 1; } } return n; }
export function hamming(a, b) {
  let n = 0;
  for (let r = 0; r < H; r++) { let x = a.rows[r] ^ b.rows[r]; while (x) { n += x & 1; x >>= 1; } }
  return n;
}
export function ascii(g) {
  return Array.from(g.rows, v => Array.from({ length: W }, (_, c) => ((v >> (7 - c)) & 1 ? '#' : '.')).join('')).join('\n');
}
