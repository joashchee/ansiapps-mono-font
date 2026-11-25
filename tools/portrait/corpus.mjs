// An original corpus of stylised 64 x 64 true-colour portraits, made by code for this project
// (docs/PORTRAIT-GLYPHS.md, section 5). Cel-shaded pixel art: hard edges, four tones per material,
// light from the upper left. Faces are built from parts (head shape, hair, ears, brows, eyes, nose,
// mouth, accessories, expression, background), the layout follows the plan's grid (eyes in row 1 at
// columns 2 and 5, nose and mouth in rows 2 and 3). No photograph, no real person, no other font:
// a seeded generator, so the same seed is the same portrait. Synthetic: the contours are the ones
// this generator draws, which the gap report says plainly.
export const SIZE = 64;

function rng(seed) { let a = (seed * 2654435761) >>> 0 || 1; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const clamp = (v, a = 0, b = 255) => Math.max(a, Math.min(b, v));
const hex = h => [(h >> 16) & 255, (h >> 8) & 255, h & 255];
/** four tones of a colour: light, base, shade, deep (shadows lean cool) */
const ramp = c => [[1.14, 1.12, 1.08], [1, 1, 1], [0.8, 0.77, 0.84], [0.6, 0.55, 0.68]].map(m => c.map((v, i) => clamp(Math.round(v * m[i]))));
const SKIN = [0xF6D2B0, 0xEBB98E, 0xD79B6E, 0xB77A52, 0x8D5A3A, 0x5E3B28, 0xF2C9C0, 0xC9A27E];
const HAIR = [0x1E1A1A, 0x4A2F20, 0x7A4A22, 0xC9A044, 0xD9D2C8, 0xA63A2A, 0x3C4E7A, 0x6B3F86, 0x2E7D5B, 0x909090];
const EYE = [0x2A5DA8, 0x3E8E4E, 0x6B4423, 0x1E1E1E, 0x7A5CA8, 0x2E8E9E, 0xA87A2E];
const BG = [0x2B3A55, 0x56706B, 0x7A5A4F, 0x4A4A66, 0x9AB0C4, 0xC8B68A, 0x3C2F3C, 0x6A8F5A];
const CLOTH = [0x9E3B3B, 0x3B6E9E, 0x4E4E4E, 0xC9A04A, 0x5B8E5B, 0x7A4E9E, 0xD8D8D0];

export function makePortrait(seed) {
  const R = rng(seed + 17), pick = a => a[Math.floor(R() * a.length)], px = new Uint8Array(SIZE * SIZE * 3);
  const set = (x, y, c) => { x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= SIZE || y >= SIZE) return; const o = (y * SIZE + x) * 3; px[o] = c[0]; px[o + 1] = c[1]; px[o + 2] = c[2]; };
  const get = (x, y) => { const o = (y * SIZE + x) * 3; return [px[o], px[o + 1], px[o + 2]]; };
  const P = {
    skin: pick(SKIN), hair: pick(HAIR), eye: pick(EYE), bg: pick(BG), cloth: pick(CLOTH),
    shape: pick(['round', 'oval', 'square', 'narrow', 'heart']), style: pick(['bald', 'short', 'short', 'fringe', 'long', 'curly', 'bun', 'mohawk', 'hat', 'side', 'long']),
    brow: pick(['thin', 'thick', 'arched', 'flat', 'angled']), eyes: pick(['round', 'almond', 'narrow', 'big', 'sleepy']), nose: pick(['small', 'long', 'wide', 'button', 'pointed']),
    mouth: pick(['neutral', 'smile', 'smile', 'frown', 'open', 'grin', 'smirk', 'small']), ears: pick(['small', 'big', 'none-visible']),
    acc: pick(['none', 'none', 'glasses_round', 'glasses_rect', 'beard', 'moustache', 'scar', 'freckles', 'earring', 'eyepatch', 'beard_moustache']),
    age: pick([0, 0, 0, 1, 2]), blush: R() < 0.3, bgKind: pick(['flat', 'flat', 'bands', 'half']),
  };
  const skin = ramp(hex(P.skin)), hair = ramp(hex(P.hair)), bg = ramp(hex(P.bg)), cloth = ramp(hex(P.cloth)), iris = ramp(hex(P.eye));
  const dark = [28, 22, 30], white = [244, 240, 236], lip = ramp(P.skin === SKIN[5] ? [120, 60, 60] : [196, 98, 98]);
  // background
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) set(x, y, P.bgKind === 'flat' ? bg[1] : P.bgKind === 'bands' ? bg[(y >> 4) % 2 ? 1 : 2] : (x < 32 ? bg[1] : bg[2]));
  // head geometry
  const cx = 32, top = 5, bot = 57, hw = { round: 23, oval: 20, square: 22, narrow: 17, heart: 22 }[P.shape], pw = { round: 2, oval: 2.2, square: 3.4, narrow: 2, heart: 2 }[P.shape];
  const taper = { round: 0.25, oval: 0.35, square: 0.1, narrow: 0.3, heart: 0.75 }[P.shape];
  const half = y => { const t = (y - (top + bot) / 2) / ((bot - top) / 2); if (Math.abs(t) > 1) return -1; let w = hw * Math.pow(1 - Math.pow(Math.abs(t), pw), 1 / pw); if (t > 0.2) w *= 1 - taper * Math.pow((t - 0.2) / 0.8, 1.6); return w; };
  // shoulders and neck
  for (let y = 50; y < SIZE; y++) for (let x = 14; x < 50; x++) if (Math.abs(x - cx) <= 8) set(x, y, y < 56 ? skin[3] : skin[2]);
  for (let y = 59; y < SIZE; y++) for (let x = 4; x < 60; x++) { const e = (y - 59) * 3; if (x > 8 - e && x < 56 + e) set(x, y, x < cx ? cloth[1] : cloth[2]); }
  for (let x = 24; x <= 40; x++) { const d = Math.abs(x - cx); if (d >= 5 && d <= 8) { set(x, 59 + (8 - d) / 3 | 0, cloth[0]); } }
  // ears
  if (P.ears !== 'none-visible') { const ry = P.ears === 'big' ? 6 : 4, ex = hw + 1; for (const s of [-1, 1]) for (let y = 26; y <= 40; y++) for (let x = 0; x < 5; x++) { const d = ((x - 1.5) / 2.6) ** 2 + ((y - 33) / ry) ** 2; if (d <= 1 && half(y) > 0) set(cx + s * (half(y) - 1 + x), y, s < 0 ? skin[1] : skin[2]); } }
  // head base with cel shading
  const L = [-0.5, -0.55, 0.67];
  for (let y = top; y <= bot; y++) { const w = half(y); if (w < 0) continue; const t = (y - 31) / 26; for (let x = Math.ceil(cx - w); x <= Math.floor(cx + w - 0.001); x++) {
    const nx = (x + 0.5 - cx) / Math.max(w, 1), nz = Math.sqrt(Math.max(0.05, 1 - nx * nx * 0.9 - t * t * 0.35)), d = nx * L[0] + t * L[1] + nz * L[2];
    set(x, y, d > 0.78 ? skin[0] : d > 0.38 ? skin[1] : d > 0.05 ? skin[2] : skin[3]); } }
  // blush and cheek shade
  if (P.blush) for (const s of [-1, 1]) for (let y = 34; y < 40; y++) for (let x = 0; x < 6; x++) if ((x + y) % 2 === 0 || y === 37) { const X = cx + s * (10 + x) ; if (Math.abs(X - cx) < half(y) - 2) set(X, y, [Math.min(255, skin[1][0] + 10), skin[1][1] - 24, skin[1][2] - 14]); }
  // hair (back layer for long styles)
  const hairColour = (x, y, band = 0) => { const d = (x - 12) * 0.3 + (y - 6) * 0.22 + band; return d < 1.5 ? hair[0] : d < 7 ? hair[1] : d < 15 ? hair[2] : hair[3]; };
  const hl = x => { // hairline height at column x (smaller = higher)
    const u = (x - cx) / hw; switch (P.style) { case 'fringe': return 21 - 2 * Math.cos(u * 3); case 'side': return 15 + (u + 1) * 4.5; case 'short': return 15 - 2 * u * u + (Math.abs(u) > 0.85 ? 8 : 0); case 'curly': return 17 + 2 * Math.sin(x * 1.7); default: return 15; } };
  const inHair = (x, y) => { const w = half(y), dx = Math.abs(x - cx);
    switch (P.style) {
      case 'bald': return false;
      case 'hat': return (y >= 5 && y <= 15 && dx <= hw + 3) || (y >= 14 && y <= 17 && dx <= hw + 5);
      case 'mohawk': return dx <= 4 && y >= 0 && y <= 20 && y >= 4 - (4 - dx) * 2;
      case 'bun': return (y < 22 && w > 0 && dx <= w + 2 && y < hl(x) + 3) || ((x - cx) ** 2 + (y - 3) ** 2 <= 30);
      case 'long': return (y < hl(x) + 3 && w > 0 && dx <= w + 3) || (y >= 18 && y <= 62 && dx > w - 2 && dx <= hw + 5 && (y < 56 || dx > 14));
      case 'curly': return (y < hl(x) + 3 && w > 0 && dx <= w + 3) || (y < 34 && dx > w - 1 && dx <= w + 4 + (Math.sin(y * 1.3) > 0 ? 2 : 0));
      default: return y < hl(x) + 2 && w > 0 && dx <= w + 2 + (P.style === 'short' ? 0 : 1) && !(y < 3);
    } };
  if (P.style !== 'bald') for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) if (inHair(x, y)) { const h = hairColour(x, y, P.style === 'long' ? (y > 40 ? 3 : 0) : 0); set(x, y, y < 3 && P.style !== 'hat' && P.style !== 'bun' ? get(x, y) : h); }
  if (P.style === 'hat') for (let y = 14; y <= 17; y++) for (let x = 0; x < SIZE; x++) if (Math.abs(x - cx) <= hw + 5 && inHair(x, y) && y >= 15) set(x, y, cloth[y === 15 ? 1 : 2]);
  // eyes
  const ey = 24, eyeX = [20, 44];
  // the plan puts an eye and its brow inside one 8-pixel cell (columns 2 and 5, row 1)
  const ex = { round: [3, 3], almond: [3, 2], narrow: [3, 2], big: [3, 4], sleepy: [3, 3] }[P.eyes];
  const tilt = P.mouth === 'frown' ? 1 : P.mouth === 'smirk' ? -1 : 0;
  for (const [i, X] of eyeX.entries()) {
    // ink-only eye (decided 2026-11-25): a dark lid line and a dark pupil on the skin, no white and no iris colour
    const drop = P.eyes === 'sleepy' ? 1 : 0, gx = X;
    for (let x = X - ex[0]; x <= X + ex[0]; x++) { const d = (x - X) / ex[0]; const yy = Math.round(ey - ex[1] * Math.sqrt(Math.max(0, 1 - d * d))) + drop; set(x, yy, dark); if (P.eyes === 'sleepy') set(x, yy + 1, skin[3]); }
    const ph = P.eyes === 'big' ? 3 : P.eyes === 'narrow' ? 1 : 2; for (let y = ey - 1 + drop; y < ey - 1 + drop + ph; y++) for (let x = gx - 1; x <= gx; x++) set(x, y, dark);
    set(gx - 1 + (i ? 1 : 0) * 0, ey + 2 + (P.eyes === 'big' ? 1 : 0), skin[3]);
    // brows
    const by = ey - ex[1] - 3, th = P.brow === 'thick' ? 2 : 1, bc = P.age >= 2 ? hair[0].map(v => v + 80) : hair[2];
    for (let x = X - 4; x <= X + 3; x++) { const u = (x - X) / 4 * (i ? -1 : 1); let yy = by; if (P.brow === 'arched') yy -= Math.round(2 * (1 - u * u)); else if (P.brow === 'angled') yy += Math.round(-u * 2 * (i ? -1 : 1) * -1) + tilt * (u > 0 ? 1 : 0); else if (P.brow === 'flat') yy = by; else yy -= Math.round(1 - u * u); for (let k = 0; k < th; k++) set(x, yy + k, bc); }
    if (P.age >= 1) for (const dy of [2, 3]) set(X - ex[0] - 1, ey + dy, skin[3]);
  }
  // nose
  const nt = { small: [30, 40, 3], long: [28, 44, 3], wide: [30, 41, 5], button: [31, 40, 3], pointed: [29, 43, 2] }[P.nose];
  for (let y = nt[0]; y <= nt[1]; y++) { const f = (y - nt[0]) / (nt[1] - nt[0]); set(cx + 1 - (f > 0.6 ? 0 : 0), y, skin[2]); set(cx + 2 + (f > 0.5 ? 1 : 0), y, skin[3]); if (f < 0.3) set(cx - 1, y, skin[0]); }
  for (let x = cx - nt[2]; x <= cx + nt[2]; x++) if (Math.abs(x - cx) >= nt[2] - 1) set(x, nt[1] + 1, skin[3]);
  set(cx - 1, nt[1] + 1, dark); set(cx + 2, nt[1] + 1, dark); set(cx, nt[1] - 1, skin[0]);
  // mouth
  const my = 50, mw = { neutral: 7, smile: 7, frown: 7, open: 7, grin: 7, smirk: 7, small: 4 }[P.mouth];
  const mline = (x, yy, c = lip[3]) => set(x, yy, c);
  for (let x = cx - mw; x <= cx + mw; x++) { const u = (x - cx) / mw, s = P.mouth; let yy = my; if (s === 'smile' || s === 'grin') yy = my - Math.round(2 * u * u) + 1; if (s === 'frown') yy = my + Math.round(2 * u * u) - 1; if (s === 'smirk') yy = my - Math.round(u * 2); mline(x, yy); }
  if (P.mouth === 'open' || P.mouth === 'grin') for (let y = my; y <= my + (P.mouth === 'open' ? 5 : 3); y++) for (let x = cx - mw + 2; x <= cx + mw - 2; x++) { const u = (x - cx) / (mw - 2); if (y > my - (P.mouth === 'grin' ? 0 : 0) && (P.mouth === 'grin' || u * u + ((y - my) / 5) ** 2 < 1)) set(x, y, P.mouth === 'grin' ? (y === my + 1 ? white : y === my + 2 ? [231, 225, 220] : lip[3]) : (y > my + 3 ? lip[1] : dark)); }
  if (P.mouth !== 'small' && P.mouth !== 'frown') for (let x = cx - mw + 1; x <= cx + mw - 1; x += 1) if (P.mouth === 'neutral' || P.mouth === 'smirk') set(x, my + 1, lip[1]);
  set(cx, my + 7, skin[2]); set(cx + 1, my + 7, skin[2]);
  // age lines
  if (P.age >= 1) for (const s of [-1, 1]) for (let k = 0; k < 4; k++) set(cx + s * (mw + 1 + (k >> 1)), my - 3 + k, skin[3]);
  if (P.age >= 2) for (let x = cx - 8; x <= cx + 8; x += 2) set(x, 15 + (x % 3 === 0 ? 1 : 0), skin[2]);
  // accessories
  const A = P.acc;
  if (A === 'glasses_round' || A === 'glasses_rect') for (const X of eyeX) { for (let a = 0; a < 40; a++) { const t = a / 40 * Math.PI * 2; const rx = 8, ry = 6; if (A === 'glasses_round') set(X + Math.cos(t) * rx, ey + Math.sin(t) * ry, dark); } if (A === 'glasses_rect') { for (let x = X - 8; x <= X + 8; x++) { set(x, ey - 6, dark); set(x, ey + 6, dark); } for (let y = ey - 6; y <= ey + 6; y++) { set(X - 8, y, dark); set(X + 8, y, dark); } } }
  if (A === 'glasses_round' || A === 'glasses_rect') { for (let x = 28; x <= 36; x++) set(x, ey - 1, dark); for (const s of [-1, 1]) for (let x = 0; x < 6; x++) set(cx + s * (hw - 1 + x * 0), ey - 3 + (x > 3 ? 1 : 0), dark); }
  if (A === 'beard' || A === 'beard_moustache') for (let y = 44; y <= 60; y++) { const w = half(y); if (w < 0) continue; for (let x = Math.ceil(cx - w); x <= Math.floor(cx + w); x++) if (y >= 46 + Math.round(Math.abs(x - cx) / w * 2) && !(Math.abs(x - cx) < mw + 1 && y >= my - 1 && y <= my + 4)) set(x, y, hairColour(x, y, 8)); }
  if (A === 'moustache' || A === 'beard_moustache') for (let x = cx - 9; x <= cx + 9; x++) { const u = Math.abs(x - cx); set(x, my - 3 + (u > 5 ? 1 : 0) + (u > 8 ? 1 : 0), hair[2]); set(x, my - 2 + (u > 5 ? 1 : 0), hair[2]); if (u < 7) set(x, my - 4 + (u > 3 ? 1 : 0), hair[3]); }
  if (A === 'scar') for (let k = 0; k < 14; k++) { set(cx + 12 + (k >> 1), 18 + k, skin[0]); set(cx + 13 + (k >> 1), 18 + k, skin[3]); }
  if (A === 'freckles') for (const s of [-1, 1]) for (const [dx, dy] of [[7, 33], [10, 35], [13, 33], [9, 38], [12, 38], [15, 36]]) set(cx + s * dx, dy, skin[3]);
  if (A === 'earring' && P.ears !== 'none-visible') set(cx - hw - 1, 42, [240, 200, 60]), set(cx - hw - 1, 43, [240, 200, 60]), set(cx - hw, 44, [200, 160, 40]);
  if (A === 'eyepatch') { for (let y = ey - 5; y <= ey + 5; y++) for (let x = eyeX[1] - 7; x <= eyeX[1] + 7; x++) if (((x - eyeX[1]) / 7) ** 2 + ((y - ey) / 5) ** 2 <= 1) set(x, y, dark); for (let x = eyeX[1] - 24; x <= eyeX[1] + 7; x++) set(x, ey - 6 + ((x - eyeX[1]) >> 3), dark); }
  return { px, params: P };
}
export function contactSheet(seeds, cols = 10) {
  const rows = Math.ceil(seeds.length / cols), W = cols * SIZE, H = rows * SIZE, out = new Uint8Array(W * H * 3);
  seeds.forEach((s, i) => { const { px } = makePortrait(s), ox = (i % cols) * SIZE, oy = Math.floor(i / cols) * SIZE; for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) for (let c = 0; c < 3; c++) out[((oy + y) * W + ox + x) * 3 + c] = px[(y * SIZE + x) * 3 + c]; });
  return { W, H, rgb: out };
}
