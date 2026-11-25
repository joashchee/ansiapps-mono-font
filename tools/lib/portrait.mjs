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
/** A grid cell is one kind or a list of kinds that may sit there (an ear or a piece of hanging hair). */
export const kindsOf = cell => (Array.isArray(cell) ? cell : [cell]);
export function adjacencies(S = slots()) {
  const seen = new Map();
  for (const g of grids(S)) for (let r = 0; r < g.length; r++) for (let c = 0; c < g[r].length; c++) {
    const link = (r2, c2, dir) => { for (const a of kindsOf(g[r][c])) for (const b of kindsOf(g[r2][c2])) seen.set(`${a}|${b}|${dir}`, { a, b, dir }); };
    if (c + 1 < g[r].length) link(r, c + 1, 'h');
    if (r + 1 < g.length) link(r + 1, c, 'v');
  }
  return [...seen.values()];
}

/**
 * Hair over the face: the upper edge (hair, ink where there is hair) must start at or outside the lower edge (the face edge, ink where there is skin),
 * by at most `max` pixels. On the right side the edges are read from the right. No ink in the hair, or none in the face, puts no constraint.
 */
export function overhangOk(upper, lower, max, rightSide = false) {
  const u = rightSide ? [...upper].reverse() : upper, l = rightSide ? [...lower].reverse() : lower, ua = u.indexOf(1), la = l.indexOf(1);
  if (ua < 0 || la < 0) return true;
  return ua <= la && la - ua <= max;
}

/**
 * Analyse parts: [{ name, cp, rows, joiner }] -> everything the checks and the sidecar need.
 * A part is checked at every grid position where it can sit: its kind matches the position, and an id with _eu_ (an ear's upper cell)
 * sits only at the top of a run of its kind, one with _el_ (its lower cell) only below another of its kind. At a position, each edge that
 * is not flat and meets a part of the same colour model needs a partner among the parts allowed at the neighbouring position. A part
 * passes when it works at one position at least.
 */
export function analyse(parts, S = slots()) {
  const out = { colourJoins: 0, errors: [], parts: [], holes: [], kinkedOnly: [], kinkedPairs: 0, pairs: 0, matrix: [], mirrorErrors: [], borderNoJoiner: [] };
  const byKind = new Map();
  for (const p of parts) {
    const n = parsePartName(p.name, S); if (n.error) { out.errors.push(`${p.name}: ${n.error}`); continue; }
    const e = edges(p.rows), cls = { top: classOf(e.top), right: classOf(e.right), bottom: classOf(e.bottom), left: classOf(e.left) };
    const q = { ...p, ...n, edge: e, cls }; out.parts.push(q); if (!byKind.has(n.kind)) byKind.set(n.kind, []); byKind.get(n.kind).push(q);
    const border = Object.values(e).some(b => b.some(v => v)); if (border && !p.joiner) out.borderNoJoiner.push(p.name);
  }
  const stepOf = (a, b) => Math.max(S.families[a.split('.')[0]].edgeStep || 0, S.families[b.split('.')[0]].edgeStep || 0);
  const positions = []; for (const g of grids(S)) for (let r = 0; r < g.length; r++) for (let c = 0; c < g[r].length; c++) positions.push({ g, r, c, kinds: kindsOf(g[r][c]) });
  const sameAbove = (pos, kind) => pos.r > 0 && kindsOf(pos.g[pos.r - 1][pos.c]).includes(kind);
  const allowedAt = (p, pos) => pos.kinds.includes(p.kind) && (!/_eu_/.test(p.id) || !sameAbove(pos, p.kind)) && (!/_el_/.test(p.id) || sameAbove(pos, p.kind));
  const at = (pos, dr, dc) => { const r = pos.r + dr, c = pos.c + dc; return r >= 0 && c >= 0 && r < pos.g.length && c < pos.g[r].length ? { g: pos.g, r, c, kinds: kindsOf(pos.g[r][c]) } : null; };
  const NB = [{ dr: 0, dc: 1, mine: 'right', theirs: 'left', dir: 'h', first: true }, { dr: 0, dc: -1, mine: 'left', theirs: 'right', dir: 'h', first: false },
              { dr: 1, dc: 0, mine: 'bottom', theirs: 'top', dir: 'v', first: true }, { dr: -1, dc: 0, mine: 'top', theirs: 'bottom', dir: 'v', first: false }];
  const pairSeen = new Set(), colourSeen = new Set(); out.joins = new Map();   // part name -> side -> neighbour kinds -> the partner names that join (only where a join is compared)
  const noteJoin = (p, side, kinds, names) => { const m = out.joins.get(p.name) || {}; out.joins.set(p.name, m); const s = (m[side] = m[side] || {}); const k = kinds.join('/'); const set = new Set([...(s[k] || []), ...names]); s[k] = [...set].sort(); };
  for (const p of out.parts) {
    let best = null, anyPosition = false;
    for (const pos of positions) {
      if (!allowedAt(p, pos)) continue; anyPosition = true; const needs = [];
      for (const nb of NB) {
        const npos = at(pos, nb.dr, nb.dc); if (!npos) continue; const bits = p.edge[nb.mine];
        const allowedHere = npos.kinds.flatMap(k => (byKind.get(k) || []).filter(o => allowedAt(o, npos)));       // every part that may sit in the neighbouring cell
        const ov = S.families[p.family].overhang;
        if (ov && nb.dir === 'v' && nb.first && npos.kinds.some(k => ov.over.includes(k.split('.')[0]))) {         // hair over the face: the hair must not be narrower than the face below
          if (bits.every(b => !b)) continue;
          const rightSide = p.side === 'R', cands = allowedHere.filter(o => ov.over.includes(o.family) && overhangOk(bits, o.edge.top, ov.max, rightSide));
          noteJoin(p, nb.mine, npos.kinds, cands.map(o => o.name)); needs.push({ side: nb.mine, other: npos.kinds.join('/'), partners: cands.length, smooth: cands.length }); continue;
        }
        if (isFlat(bits)) continue;
        const sameKinds = npos.kinds.filter(k => modelOf(k, S) === modelOf(p.kind, S));
        if (!sameKinds.length) { colourSeen.add(`${p.name}|${nb.mine}|${npos.kinds.join('/')}`); continue; }  // a different colour model: not compared
        const cands = allowedHere.filter(o => sameKinds.includes(o.kind));
        const partners = cands.filter(o => compatible(nb.first ? bits : o.edge[nb.theirs], nb.first ? o.edge[nb.theirs] : bits, stepOf(p.kind, o.kind), nb.dir === 'v' && !!S.families[(nb.first ? o.kind : p.kind).split('.')[0]].taper));
        let smooth = 0; for (const o of partners) { const k = nb.first ? kinkAcross(p.rows, o.rows, nb.dir, S.kink.maxSlopeChange) : kinkAcross(o.rows, p.rows, nb.dir, S.kink.maxSlopeChange); if (nb.first) { const key = `${p.name}|${o.name}|${nb.dir}`; if (!pairSeen.has(key)) { pairSeen.add(key); out.pairs++; if (k === true) out.kinkedPairs++; } } if (k !== true) smooth++; }
        noteJoin(p, nb.mine, sameKinds, partners.map(o => o.name)); needs.push({ side: nb.mine, other: sameKinds.join('/'), partners: partners.length, smooth });
      }
      const ok = needs.every(n => n.partners > 0); if (!best || (ok && !best.ok)) best = { ok, needs };
      if (ok) break;
    }
    if (!anyPosition) { out.holes.push(`${p.name}: no grid position takes a ${p.kind} part like this`); continue; }
    if (!best.ok) { for (const n of best.needs) if (n.partners === 0) out.holes.push(`${p.name}: its ${n.side} edge has no partner among ${n.other} parts`); continue; }
    if (best.ok && best.needs.length && best.needs.every(n => n.smooth === 0)) out.kinkedOnly.push(p.name);
  }
  out.colourJoins = colourSeen.size;
  for (const { a, b, dir } of adjacencies(S)) {
    const [ea, eb] = dir === 'h' ? ['right', 'left'] : ['bottom', 'top'], A = byKind.get(a) || [], B = byKind.get(b) || []; let ok = 0;
    const stepAB = stepOf(a, b); for (const x of A) for (const y of B) if (compatible(x.edge[ea], y.edge[eb], stepAB)) ok++;
    out.matrix.push({ a, b, dir, partsA: A.length, partsB: B.length, compatible: ok, of: A.length * B.length, compared: modelOf(a, S) === modelOf(b, S) });
  }
  // mirrors: the right part of a mirrored family is the left part's picture reversed
  for (const q of out.parts) if (S.families[q.family].mirrored && q.side === 'L') { const r = out.parts.find(o => o.family === q.family && o.id === q.id && o.side === 'R'); if (!r) out.mirrorErrors.push(`${q.name}: no .R counterpart`); else { const m = mirror(q.rows); if (!m.every((v, i) => v === r.rows[i])) out.mirrorErrors.push(`${r.name}: not the mirror of ${q.name}`); } }
  out.kinkedOnly = [...new Set(out.kinkedOnly)];
  return out;
}

/** The sidecar: slot, family, edge classes and colour roles of every part, and the grid; generated by the build. */
export function sidecar(parts, S = slots()) {
  const a = analyse(parts, S);
  return { _note: 'Generated by the build from the portrait parts (docs/PORTRAIT-PARTS.md); never edited by hand and never inside a font table.', layouts: S.layouts || { standard: S.grid }, families: S.families, colourRules: S.colourRules, kink: S.kink,
    parts: a.parts.map(p => ({ name: p.name, codePoint: p.cp, ...(p.alias ? { alias: true } : {}), family: p.family, kind: p.kind, edges: p.cls, joiner: !!p.joiner, ...(a.joins.has(p.name) ? { joins: a.joins.get(p.name) } : {}) })), compatibility: a.matrix };
}
