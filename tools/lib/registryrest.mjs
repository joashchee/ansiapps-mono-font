// The rest of R3i6nos Mono's registry: every name that the hand-drawn batches (src/registry/used.cells) and the UI set (tools/lib/ui.mjs) do
// not draw, so that this font can replace R3i6nos Mono. Names and code points come from data/registry-names.json (facts, not artwork);
// every shape is drawn here by code from the name and common usage (tools/lib/rg/*.mjs), clean-room: no other font is opened, read or
// compared while drawing, and the families are built to sit beside the approved hand-drawn glyphs (a glyph that already exists is kept).
// Source `registry:rest` in provenance/LOG.md. The build is deterministic: no clock, no random numbers.
import { makeGlyph, loadJSON } from './pixels.mjs';
import { Pix } from './rg/vec.mjs';
import * as PAD from './rg/pad.mjs';
import * as KEY from './rg/keys.mjs';
import * as MK from './rg/marks.mjs';
import * as IC from './rg/icons.mjs';
import { raster } from './rg/vec.mjs';

/** `have` is the glyph map built so far (cp -> glyph); the result is the new glyphs only. */
export function registryRestEntries(have) {
  const reg = { ...loadJSON('data/registry-names.json'), ...loadJSON('data/ansiapps-names.json') };
  const out = [];
  const cpOf = n => { if (!(n in reg)) throw new Error('not in registry: ' + n); return reg[n]; };
  /** The picture of an existing glyph that spans `cells` cells (and `rows`), as a Pix. */
  const existing = (name, cells = 1, rows = 1) => { const p = new Pix(cells * 8, rows * 16); for (let t = 0; t < rows; t++) for (let k = 0; k < cells; k++) { const g = have.get(cpOf(name) + t * cells + k); if (!g) throw new Error('rest: needs the drawn glyph ' + name); for (let y = 0; y < 16; y++) for (let x = 0; x < 8; x++) if ((g.rows[y] >> (7 - x)) & 1) p.set(k * 8 + x, t * 16 + y); } return p; };
  const add = (name, pix) => {
    const cp = cpOf(name), cells = pix.w / 8, rows = pix.h / 16;
    if (!Number.isInteger(cells) || !Number.isInteger(rows)) throw new Error('rest: bad size for ' + name);
    const mine = []; for (let t = 0; t < rows; t++) for (let k = 0; k < cells; k++) mine.push(cp + t * cells + k);
    if (mine.every(c => have.has(c))) return; // already drawn by hand (approved): kept as it is
    if (mine.some(c => have.has(c))) throw new Error('rest: ' + name + ' overlaps a drawn glyph');
    for (let i = 1; i < mine.length; i++) for (const n of Object.keys(reg)) if (reg[n] === mine[i]) throw new Error(`rest: ${name} spills over the code point of ${n}`);
    for (let t = 0; t < rows; t++) for (let k = 0; k < cells; k++) {
      const rowsB = pix.cell(k, t); const edge = rowsB[0] || rowsB[15] || rowsB.some(v => (v & 0x80) || (v & 0x01));
      out.push(makeGlyph(cp + t * cells + k, rowsB, { name: name + (t ? `.row${t + 1}` : '') + (k ? `.cell${k + 1}` : ''), joiner: !!edge, source: 'registry:rest' }));
    }
  };

  // pad.btn: one cell, and `.wide` (two cells) for each, the round cap beside the approved hand-drawn ones
  for (const k of PAD.BTN_KEYS) for (const st of ['off', 'on', 'dis']) { add(`pad.btn.${k}.${st}`, PAD.btn(k, st, false)); add(`pad.btn.${k}.${st}.wide`, PAD.btn(k, st, true)); }
  for (const k of PAD.SHOULDERS) for (const st of ['off', 'on', 'dis']) add(`pad.shoulder.${k}.${st}`, PAD.shoulder(k, st));
  for (const k of PAD.PILLS) for (const st of ['off', 'on', 'dis']) add(`pad.pill.${k}.${st}`, PAD.pill(k, st, ['sel', 'sta', 'fn'].includes(k) ? existing(`pad.pill.${k}.off`, 2) : null));
  for (const side of ['l', 'r']) for (let n = 0; n <= 8; n++) add(`pad.trig.${side}.${n}`, PAD.trig(side, n));
  for (const d of ['neutral', 'up', 'down', 'left', 'right', 'upleft', 'upright', 'downleft', 'downright']) add(`pad.dpad.${d}`, PAD.dpad(d));
  { const ring = existing('pad.stick.0.0', 2); ring.rect(6, 6, 9, 9, 0); for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) add(`pad.stick.${x}.${y}`, PAD.stick(ring, String(x), String(y))); }

  // key caps
  for (let c = 0x21; c <= 0x7e; c++) { const n = 'key.u' + c.toString(16).padStart(4, '0'); for (const st of ['up', 'dn']) add(`${n}.${st}`, KEY.keyCap({ ch: String.fromCodePoint(c) }, st)); }
  for (const k of KEY.NAMED) for (const st of ['up', 'dn']) add(`key.${k}.${st}`, KEY.keyCap({ name: k }, st));

  // ui
  for (let n = 0; n <= 8; n++) add(`ui.slider.thumb.${n}`, MK.sliderThumb(n));
  for (let n = 0; n <= 9; n++) add(`ui.vslider.thumb.${n}`, MK.vsliderThumb(n));
  for (let n = 0; n <= 8; n++) add(`ui.ring.${n}`, MK.ring(n));
  for (const k of ['tl', 'tr', 'bl', 'br', 'tee-l', 'tee-r', 'tee-t', 'tee-b', 'cross']) add(`ui.frame.thin.${k}`, MK.thinFrame(k));

  // staff
  add('staff.bar.start', MK.barStart());
  for (const kind of ['q', 'h', 'w']) for (let n = 0; n <= 12; n++) add(`staff.note.${kind}.${n}`, MK.note(kind, n));
  for (const [a, b] of [[2, 4], [3, 4], [4, 4], [5, 4], [6, 4], [2, 2], [3, 8], [6, 8], [7, 8], [9, 8], [5, 8], [3, 2]]) add(`staff.time.${a}_${b}`, MK.timeSig(a, b));

  // music marks, knobs, waves, curves
  for (const k of Object.keys(MK.MARKS)) add(`mus.${k}`, MK.MARKS[k]());
  for (const s of ['l', 'm', 'r']) add(`mus.slur.down.${s}`, existing(`mus.slur.up.${s}`).flipY());
  for (let n = 0; n <= 12; n++) { add(`mus.knob.s.${n}`, MK.knobSmall(n)); add(`mus.knob.l.${n}`, MK.knobLarge(n)); }
  for (const k of Object.keys(MK.WAVES)) add(`mus.wave.${k}`, raster(16, 16, MK.WAVES[k]));
  for (const k of Object.keys(MK.CURVES)) add(`mus.curve.${k}`, raster(16, 16, MK.CURVES[k]));

  // piano
  const bit = (s, i) => s[i] === '1';
  for (const b of ['000', '001', '100', '101']) add(`piano.R.${b}`, MK.pianoCell(bit(b, 0), null, bit(b, 2)));
  for (const b of ['000', '010', '100', '110']) add(`piano.L.${b}`, MK.pianoCell(bit(b, 0), bit(b, 1), null));
  for (const b of ['000', '001', '010', '011', '100', '101', '110', '111']) add(`piano.LR.${b}`, MK.pianoCell(bit(b, 0), bit(b, 1), bit(b, 2)));
  for (const b of ['000', '100']) add(`piano.N.${b}`, MK.pianoCell(bit(b, 0), null, null));
  for (const c of 'CDEFGAB') add(`piano.name.${c}`, MK.pianoName(c));

  // code and system marks
  for (const k of Object.keys(MK.CODE)) add(`code.${k}`, MK.CODE[k]());
  for (const k of Object.keys(MK.SYS)) add(`sys.${k}`, MK.SYS[k]());

  // icons
  for (const k of Object.keys(IC.SYSICON)) add(`icon.sys.${k}`, IC.SYSICON[k]());
  add('icon.sys.pad', existing('sys.pad.wide', 2));
  for (const k of IC.APPS) add(`icon.app.${k}`, IC.appIcon(k));
  add('icon.file.audio', IC.FILE_AUDIO());
  return out;
}

export function registryRestGlyphs(have) { return registryRestEntries(have); }
