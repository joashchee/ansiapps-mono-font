// UI and status glyphs under R3i6nos Mono's registry names (names only, from
// data/registry-names.json). Drawn clean-room from the names and docs/DESIGN-BRIEF.md.
// Where a name leaves the meaning open (the 0-10 bar steps), the choice is stated
// here and in docs/UI-GLYPHS.md and is for the maintainer to approve.
import { W, H, makeGlyph, emptyRows, loadJSON } from './pixels.mjs';

const art = (top, lines) => { const r = emptyRows(); lines.forEach((l, i) => { for (let c = 0; c < W; c++) if (l[c] === '#') r[top + i] |= 0x80 >> c; }); return r; };
const set = (r, y, x) => { if (y >= 0 && y < H && x >= 0 && x < W) r[y] |= 0x80 >> x; };
const rect = (r, y0, y1, x0, x1) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) set(r, y, x); };

export function uiGlyphs() {
  const reg = loadJSON('data/registry-names.json');
  const out = [];
  const JOIN = /^(ui\.pill|ui\.bar|ui\.scroll)/;
  const put = (name, rows) => { if (!(name in reg)) throw new Error('not in registry: ' + name); out.push(makeGlyph(reg[name], rows, { name, joiner: JOIN.test(name), source: 'ui:registry' })); };
  // pills: outline (line) or solid, rows 4-11, left and right caps cut one pixel
  for (const [kind, solid] of [['line', false], ['solid', true]]) for (const [side, x0, x1] of [['l', 1, 7], ['m', 0, 7], ['r', 0, 6]]) {
    const r = emptyRows();
    if (solid) rect(r, 4, 11, x0, x1); else { rect(r, 4, 4, x0, x1); rect(r, 11, 11, x0, x1); if (side === 'l') rect(r, 5, 10, 1, 1); if (side === 'r') rect(r, 5, 10, 6, 6); }
    if (side === 'l') { r[4] &= ~0x80; r[11] &= ~0x80; } // round the corners by one pixel
    if (side === 'l' && solid) { r[4] &= ~(0x80 >> 1); r[11] &= ~(0x80 >> 1); }
    if (side === 'r') { r[4] &= ~(0x80 >> 6); r[11] &= ~(0x80 >> 6); if (solid) { r[4] &= ~(0x80 >> 6); } }
    put(`ui.pill.${kind}.${side}`, r);
  }
  // bars: a framed track; m.N fills N * 0.8 of the 8 columns (so 0 is empty, 5 is half, 10 is full), the part column dithered in fifths
  const barCap = (side, full) => { const r = emptyRows(); const x0 = side === 'l' ? 1 : 0, x1 = side === 'l' ? 7 : 6; rect(r, 4, 4, x0, x1); rect(r, 11, 11, x0, x1); const cx = side === 'l' ? 1 : 6; rect(r, 4, 11, cx, cx); if (full) rect(r, 5, 10, x0, x1);
    return r; };
  put('ui.bar.l.empty', barCap('l', false)); put('ui.bar.r.empty', barCap('r', false)); put('ui.bar.l.full', barCap('l', true)); put('ui.bar.r.full', barCap('r', true));
  const PAT = { 0.2: [7], 0.4: [6, 9], 0.6: [5, 7, 8, 10], 0.8: [5, 6, 8, 9, 10] }; // the part-filled column, in six inner rows
  for (let n = 0; n <= 10; n++) { const r = emptyRows(); rect(r, 4, 4, 0, 7); rect(r, 11, 11, 0, 7); const w = n * 0.8, k = Math.floor(w + 1e-9), f = Math.round((w - k) * 5) / 5; if (k) rect(r, 5, 10, 0, k - 1); if (f > 0 && PAT[f]) for (const y of PAT[f]) set(r, y, k); put(`ui.bar.m.${n}`, r); }
  // spinner: eight places round a ring; the lit one is a 2 x 2 block, the others single dots
  const pos = [[3, 2], [5, 3], [6, 7], [5, 11], [3, 12], [1, 11], [0, 7], [1, 3]]; // [x, y] of the dot's top-left
  for (let i = 0; i < 8; i++) { const r = emptyRows(); pos.forEach(([x, y], k) => { if (k === i) rect(r, y, y + 1, x, Math.min(x + 1, 6)); else set(r, y, x); }); put(`ui.spinner.${i}`, r); }
  // chevrons, four pixels deep
  put('ui.chevron.up', art(6, ['...#...', '..#.#..', '.#...#.', '#.....#']));
  put('ui.chevron.down', art(6, ['#.....#', '.#...#.', '..#.#..', '...#...']));
  put('ui.chevron.left', art(4, ['....#..', '...#...', '..#....', '.#.....', '..#....', '...#...', '....#..']));
  put('ui.chevron.right', art(4, ['.#.....', '..#....', '...#...', '....#..', '...#...', '..#....', '.#.....']));
  put('ui.grip', art(5, ['.#.#.#.', '.......', '.#.#.#.', '.......', '.#.#.#.']));
  put('ui.badge.dot', art(5, ['..###..', '.#####.', '.#####.', '.#####.', '..###..']));
  put('ui.badge.ring', art(5, ['..###..', '.#...#.', '.#...#.', '.#...#.', '..###..']));
  put('ui.check.mixed', art(4, ['#######', '#.....#', '#.....#', '#.###.#', '#.###.#', '#.....#', '#.....#', '#######']));
  put('ui.radio.off', art(4, ['..###..', '.#...#.', '#.....#', '#.....#', '#.....#', '#.....#', '.#...#.', '..###..']));
  put('ui.radio.on', art(4, ['..###..', '.#...#.', '#.....#', '#..#..#', '#..#..#', '#.....#', '.#...#.', '..###..']));
  // scroll bar: track is a thin line; the thumb is a solid column with caps
  put('ui.scroll.track', art(0, new Array(16).fill('...#...')).map((v, i) => (i === 0 || i === 15) ? 0x10 : v));
  put('ui.scroll.thumb.top', art(0, ['...#...', ...new Array(15).fill('..###..')]));
  put('ui.scroll.thumb.mid', art(0, new Array(16).fill('..###..')));
  put('ui.scroll.thumb.bot', art(0, [...new Array(15).fill('..###..'), '...#...']));
  put('ui.scroll.thumb.solo', art(2, new Array(12).fill('..###..')));
  // battery in quarters: body 6 wide, a nub on the right, four inner columns
  for (let q = 0; q <= 4; q++) { const r = emptyRows(); rect(r, 5, 5, 0, 5); rect(r, 10, 10, 0, 5); rect(r, 5, 10, 0, 0); rect(r, 5, 10, 5, 5); rect(r, 7, 8, 6, 6); if (q) rect(r, 6, 9, 1, q); put(`sys.bat.${q}`, r); }
  put('sys.bat.charge', art(5, ['######.', '#..#..#', '#.##..#', '#..##.#', '#..#..#', '######.'].map(l => l.slice(0, 7))));
  // Wi-Fi: three rising bars; lit bars solid, the others a single dot at the base
  for (let n = 0; n <= 3; n++) { const r = emptyRows(); [[1, 2], [3, 4], [5, 6]].forEach(([x], i) => { const h = 3 + i * 2; if (i < n) rect(r, 11 - h + 1, 11, x, x + 1 - 0 === x ? x : x); else set(r, 11, x); }); put(`sys.wifi.${n}`, r); }
  // volume: a speaker and 0-3 sound waves; mute has a slash
  const spk = r => { rect(r, 7, 8, 0, 0); rect(r, 6, 9, 1, 1); rect(r, 5, 10, 2, 2); rect(r, 4, 11, 3, 3); };
  for (let n = 0; n <= 3; n++) { const r = emptyRows(); spk(r); if (n >= 1) { set(r, 7, 5); set(r, 8, 5); } if (n >= 2) { set(r, 6, 6); set(r, 9, 6); rect(r, 7, 8, 6, 6); } if (n >= 3) { set(r, 4, 6); set(r, 11, 6); rect(r, 5, 10, 6, 6); r[6] |= 0; } put(`sys.vol.${n}`, r); }
  { const r = emptyRows(); spk(r); set(r, 6, 5); set(r, 7, 6); set(r, 8, 6); set(r, 9, 5); set(r, 6, 6); set(r, 9, 6); put('sys.mute', r); }
  put('sys.lock', art(3, ['..###..', '.#...#.', '.#...#.', '#######', '#######', '###.###', '###.###', '#######', '#######']));
  put('sys.unlock', art(3, ['..###..', '.#...#.', '.#.....', '#######', '#######', '###.###', '###.###', '#######', '#######']));
  put('sys.clock', art(4, ['..###..', '.#.#.#.', '#..#..#', '#..##.#', '#.....#', '.#...#.', '..###..'].concat([])));
  put('sys.headphones', art(4, ['..###..', '.#...#.', '#.....#', '#.....#', '###.###', '###.###', '###.###']));
  // code and status
  put('code.ok', art(5, ['.....##', '....##.', '#..##..', '.####..', '..##...']));
  put('code.error', art(4, ['##...##', '###.###', '.#####.', '..###..', '.#####.', '###.###', '##...##'].map((l, i) => l)));
  put('code.warn', art(3, ['...#...', '..###..', '..#.#..', '.#.#.#.', '.#.#.#.', '#..#..#', '#.....#', '#..#..#', '#######']));
  put('code.info', art(3, ['..###..', '.#...#.', '#..#..#', '#.....#', '#..#..#', '#..#..#', '#..#..#', '.#...#.', '..###..']));
  put('code.add', art(5, ['...#...', '...#...', '#######', '...#...', '...#...']));
  put('code.del', art(7, ['#######']));
  put('code.fold.open', art(6, ['#######', '.#####.', '..###..', '...#...']));
  put('code.fold.closed', art(5, ['#......', '###....', '#####..', '###....', '#......'].concat([])));
  put('code.cursor', art(3, new Array(10).fill('###....'.slice(0, 7)).map((l, i) => i < 10 ? '#######' : l).map(() => '..###..')));
  return out;
}
