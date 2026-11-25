// The portrait parts (docs/PORTRAIT-PARTS.md): which glyphs are parts, which slot kinds they fit, whether their edges
// find a partner in the neighbouring slots, and the sidecar portrait-glyphs.json the maker reads. A part is a glyph named
// portrait.<family>.<id> plus .L or .R for a sided family (the font stays one cell per character, nothing is hidden in it).
import { loadJSON } from './pixels.mjs';
import { edges, classOf, isFlat, compatible, kinkAcross, mirror } from './edgeprofile.mjs';

export const slots = () => loadJSON('data/portrait-slots.json');

/** { family, id, side, kind } for a part name, or { error }. */
export function parsePartName(name, S = slots()) {
  const m = /^portrait\.([a-z]+)\.([a-z0-9_]+)(?:\.([LR]))?$/.exec(name);
  if (!m) return { error: 'not named portrait.<family>.<id>[.L|.R]' };
  const [, family, id, side] = m, f = S.families[family];
  if (!f) return { error: `unknown family "${family}"` };
  if (f.sided && !side) return { error: `${family} is a sided family: needs .L or .R` };
  if (!f.sided && side) return { error: `${family} has no sides` };
  let kind = f.sided ? `${family}.${side}` : family;
  if (f.tiers) { const t = /_([a-z])$/.exec(id); if (!t || !f.tiers.includes(t[1])) return { error: `${family} parts end in _${f.tiers.join(' or _')}` }; kind += '.' + t[1]; }
  return { family, id, side: side || null, kind };
}
export const isPart = g => typeof g.name === 'string' && g.name.startsWith('portrait.');

/** Adjacent kind pairs from the grid: { a, b, dir } with a left of or above b. */
/** The colour model of a kind: the family's, or its tier's when the family gives its tiers different models (tierModel). */
export const modelOf = (kind, S) => { const [family, ...rest] = kind.split('.'), f = S.families[family], tier = rest[rest.length - 1]; return (f.tierModel && f.tierModel[tier]) || f.model; };
export const grids = S => S.layouts ? Object.values(S.layouts) : [S.grid];
export function adjacencies(S = slots()) {
  const seen = new Map();
  for (const g of grids(S)) for (let r = 0; r < g.length; r++) for (let c = 0; c < g[r].length; c++) {
    if (c + 1 < g[r].length) seen.set(`${g[r][c]}|${g[r][c + 1]}|h`, { a: g[r][c], b: g[r][c + 1], dir: 'h' });
    if (r + 1 < g.length) seen.set(`${g[r][c]}|${g[r + 1][c]}|v`, { a: g[r][c], b: g[r + 1][c], dir: 'v' });
  }
  return [...seen.values()];
}

/** Analyse parts: [{ name, cp, rows, joiner }] -> everything the checks and the sidecar need. */
export function analyse(parts, S = slots()) {
  const out = { colourJoins: 0, errors: [], parts: [], holes: [], kinkedOnly: [], kinkedPairs: 0, pairs: 0, matrix: [], mirrorErrors: [], borderNoJoiner: [] };
  const byKind = new Map();
  for (const p of parts) {
    const n = parsePartName(p.name, S); if (n.error) { out.errors.push(`${p.name}: ${n.error}`); continue; }
    const e = edges(p.rows), cls = { top: classOf(e.top), right: classOf(e.right), bottom: classOf(e.bottom), left: classOf(e.left) };
    const q = { ...p, ...n, edge: e, cls }; out.parts.push(q); if (!byKind.has(n.kind)) byKind.set(n.kind, []); byKind.get(n.kind).push(q);
    const border = Object.values(e).some(b => b.some(v => v)); if (border && !p.joiner) out.borderNoJoiner.push(p.name);
  }
  const adj = adjacencies(S), need = new Map(); // part -> list of { edge name, neighbour kind, partners }
  const link = (p, side, other, myEdge, theirEdge, dir, first) => {
    const bits = p.edge[myEdge]; if (isFlat(bits)) return; // a flat edge joins any flat fill, which always exists
    if (modelOf(other, S) !== modelOf(p.kind, S)) { out.colourJoins++; return; } // a different colour model: not compared
    const step = Math.max(S.families[p.family].edgeStep || 0, S.families[other.split('.')[0]].edgeStep || 0);
    // a taper family (the jaw) under another part: the lower edge must not be broader than the upper one (vertical joins only)
    const lowerIsTaper = dir === 'v' && S.families[(first ? other : p.family).split('.')[0]].taper;
    const partners = (byKind.get(other) || []).filter(o => compatible(first ? bits : o.edge[theirEdge], first ? o.edge[theirEdge] : bits, step, lowerIsTaper));
    let smooth = 0; for (const o of partners) { const k = first ? kinkAcross(p.rows, o.rows, dir, S.kink.maxSlopeChange) : kinkAcross(o.rows, p.rows, dir, S.kink.maxSlopeChange); if (first) { out.pairs++; if (k === true) out.kinkedPairs++; } if (k !== true) smooth++; }
    if (!need.has(p.name)) need.set(p.name, []); need.get(p.name).push({ side, other, partners: partners.length, smooth });
  };
  for (const { a, b, dir } of adj) {
    const [ea, eb] = dir === 'h' ? ['right', 'left'] : ['bottom', 'top'];
    for (const p of byKind.get(a) || []) link(p, ea, b, ea, eb, dir, true);
    for (const p of byKind.get(b) || []) link(p, eb, a, eb, ea, dir, false);
    const A = byKind.get(a) || [], B = byKind.get(b) || []; let ok = 0; const stepAB = Math.max(S.families[a.split('.')[0]].edgeStep || 0, S.families[b.split('.')[0]].edgeStep || 0); for (const x of A) for (const y of B) if (compatible(x.edge[ea], y.edge[eb], stepAB)) ok++;
    out.matrix.push({ a, b, dir, partsA: A.length, partsB: B.length, compatible: ok, of: A.length * B.length, compared: modelOf(a, S) === modelOf(b, S) });
  }
  for (const [name, needs] of need) { for (const n of needs) if (n.partners === 0) out.holes.push(`${name}: its ${n.side} edge has no partner among ${n.other} parts`); if (needs.length && needs.every(n => n.partners > 0 && n.smooth === 0)) out.kinkedOnly.push(name); }
  // mirrors: the right part of a mirrored family is the left part's picture reversed
  for (const q of out.parts) if (S.families[q.family].mirrored && q.side === 'L') { const r = out.parts.find(o => o.family === q.family && o.id === q.id && o.side === 'R'); if (!r) out.mirrorErrors.push(`${q.name}: no .R counterpart`); else { const m = mirror(q.rows); if (!m.every((v, i) => v === r.rows[i])) out.mirrorErrors.push(`${r.name}: not the mirror of ${q.name}`); } }
  return out;
}

/** The sidecar: slot, family, edge classes and colour roles of every part, and the grid; generated by the build. */
export function sidecar(parts, S = slots()) {
  const a = analyse(parts, S);
  return { _note: 'Generated by the build from the portrait parts (docs/PORTRAIT-PARTS.md); never edited by hand and never inside a font table.', layouts: S.layouts || { standard: S.grid }, families: S.families, kink: S.kink,
    parts: a.parts.map(p => ({ name: p.name, codePoint: p.cp, ...(p.alias ? { alias: true } : {}), family: p.family, kind: p.kind, edges: p.cls, joiner: !!p.joiner })), compatibility: a.matrix };
}
