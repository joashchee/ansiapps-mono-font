// Keycaps (registry names key.*): a raised cap `.up` and a pressed cap `.dn`, two cells each (16 x 16), the legend the font's own letter shrunk to
// six rows (the approved key.u0041 caps are kept and these are built to match their cap). Named keys use words, arrows and small symbols.
import { Pix, raster } from './vec.mjs';
import { legendChar, legendWord } from './legend.mjs';

const capUp = () => { const p = new Pix(16, 16); p.hline(2, 13, 1).hline(1, 14, 12).hline(2, 13, 13); for (let y = 2; y <= 11; y++) p.set(1, y).set(14, y); return p; };
const capDn = () => { const p = new Pix(16, 16); p.hline(2, 13, 3).hline(2, 13, 13); for (let y = 4; y <= 12; y++) p.set(1, y).set(14, y); return p; };

const WORDS = { esc: 'esc', ctrl: 'ctl', alt: 'alt', fn: 'fn', del: 'del', ins: 'ins', end: 'end', abc: 'abc', sym: 'sym', ok: 'ok' };
export const NAMED = ['up', 'down', 'left', 'right', 'esc', 'tab', 'ctrl', 'alt', 'fn', 'del', 'ins', 'home', 'end', 'pgup', 'pgdn', 'caps', 'abc', 'sym', 'ok', 'cancel', 'shift', 'enter', 'bksp', 'space', 'sup', 'f1', 'f2', 'f3', 'f4', 'f5', 'f6', 'f7', 'f8', 'f9', 'f10', 'f11', 'f12', 'show', 'hide'];


// A 3 x 5 micro alphabet for the words on named keys, drawn here (small capitals: there is no room for lower case at this size).
const MICRO = {
  '0': ['###', '#.#', '#.#', '#.#', '###'], '1': ['.#.', '##.', '.#.', '.#.', '###'], '2': ['##.', '..#', '.#.', '#..', '###'], '3': ['##.', '..#', '.#.', '..#', '##.'], '4': ['#.#', '#.#', '###', '..#', '..#'],
  '5': ['###', '#..', '##.', '..#', '##.'], '6': ['.##', '#..', '###', '#.#', '###'], '7': ['###', '..#', '.#.', '.#.', '.#.'], '8': ['###', '#.#', '###', '#.#', '###'], '9': ['###', '#.#', '###', '..#', '##.'],
  a: ['.#.', '#.#', '###', '#.#', '#.#'], b: ['##.', '#.#', '##.', '#.#', '##.'], c: ['.##', '#..', '#..', '#..', '.##'], d: ['##.', '#.#', '#.#', '#.#', '##.'], e: ['###', '#..', '##.', '#..', '###'],
  f: ['###', '#..', '##.', '#..', '#..'], i: ['###', '.#.', '.#.', '.#.', '###'], k: ['#.#', '#.#', '##.', '#.#', '#.#'], l: ['#..', '#..', '#..', '#..', '###'], m: ['#.#', '###', '###', '#.#', '#.#'],
  n: ['##.', '#.#', '#.#', '#.#', '#.#'], o: ['###', '#.#', '#.#', '#.#', '###'], s: ['.##', '#..', '.#.', '..#', '##.'], t: ['###', '.#.', '.#.', '.#.', '.#.'], y: ['#.#', '#.#', '.#.', '.#.', '.#.'],
};
function micro(word) { const out = new Pix(word.length * 4 - 1, 5); [...word].forEach((ch, i) => out.art(MICRO[ch], i * 4, 0)); return out; }

/** A symbol in a w x h box. */
function sym(k, w, h) {
  const cx = w / 2, cy = h / 2;
  return raster(w, h, g => {
    switch (k) {
      case 'up': g.poly([[cx, 0], [w, h], [0, h]]); break;
      case 'down': g.poly([[0, 0], [w, 0], [cx, h]]); break;
      case 'left': g.poly([[0, cy], [h, 0], [h, h]]); break;
      case 'right': g.poly([[w, cy], [w - h, 0], [w - h, h]]); break;
      case 'tab': g.line(0.4, cy, w - 2.2, cy, 1); g.polyline([[w - 4, 0.6], [w - 2.2, cy], [w - 4, h - 0.6]], 1); g.line(w - 0.5, 0.2, w - 0.5, h - 0.2, 1); break;
      case 'home': g.polyline([[0.4, h * 0.5], [cx, 0.4], [w - 0.4, h * 0.5]], 1.1); g.polyline([[w * 0.2, h * 0.45], [w * 0.2, h - 0.5], [w * 0.8, h - 0.5], [w * 0.8, h * 0.45]], 1.1); break;
      case 'pgup': g.polyline([[0.4, h * 0.5], [cx, 0.4], [w - 0.4, h * 0.5]], 1.1); g.polyline([[0.4, h - 0.6], [cx, h * 0.5 + 0.2], [w - 0.4, h - 0.6]], 1.1); break;
      case 'pgdn': g.polyline([[0.4, 0.6], [cx, h * 0.5 - 0.2], [w - 0.4, 0.6]], 1.1); g.polyline([[0.4, h * 0.5 + 0.4], [cx, h - 0.4], [w - 0.4, h * 0.5 + 0.4]], 1.1); break;
      case 'caps': g.poly([[cx, 0], [w - 1, h * 0.55], [1, h * 0.55]]); g.line(1, h - 0.6, w - 1, h - 0.6, 1.1); break;
      case 'cancel': g.line(0.6, 0.4, w - 0.6, h - 0.4, 1.1); g.line(w - 0.6, 0.4, 0.6, h - 0.4, 1.1); break;
      case 'shift': g.polyline([[cx, 0.4], [w - 0.5, h * 0.55], [w * 0.7, h * 0.55], [w * 0.7, h - 0.5], [w * 0.3, h - 0.5], [w * 0.3, h * 0.55], [0.5, h * 0.55], [cx, 0.4]], 1); break;
      case 'enter': g.polyline([[w - 0.5, 0.3], [w - 0.5, h * 0.55], [1.8, h * 0.55]], 1); g.polyline([[3.6, h * 0.55 - 1.7], [1.2, h * 0.55], [3.6, h * 0.55 + 1.7]], 1); break;
      case 'bksp': g.polyline([[2.6, 0.5], [w - 0.5, 0.5], [w - 0.5, h - 0.5], [2.6, h - 0.5], [0.5, cy], [2.6, 0.5]], 1); g.line(w * 0.45, h * 0.3, w * 0.75, h * 0.7, 1); g.line(w * 0.75, h * 0.3, w * 0.45, h * 0.7, 1); break;
      case 'space': g.polyline([[0.5, cy - 0.5], [0.5, h - 0.8], [w - 0.5, h - 0.8], [w - 0.5, cy - 0.5]], 1); break;
      case 'sup': g.polyline([[cx, 0.4], [w - 0.6, cy], [cx, h - 0.4], [0.6, cy], [cx, 0.4]], 1.1); break;
      case 'show': g.ellipse(cx, cy, w / 2 - 0.4, h / 2 - 0.4, true); g.ellipse(cx, cy, w / 2 - 1.6, h / 2 - 1.5, false); g.disc(cx, cy, 1.1, true); break;
      case 'hide': g.ellipse(cx, cy, w / 2 - 0.4, h / 2 - 0.4, true); g.ellipse(cx, cy, w / 2 - 1.6, h / 2 - 1.5, false); g.disc(cx, cy, 1.1, true); g.line(0.6, h - 0.6, w - 0.6, 0.6, 1.9, false); g.line(0.6, h - 0.6, w - 0.6, 0.6, 1.0, true); break;
      default: throw new Error('key symbol ' + k);
    }
  });
}

const SYMBOLS = { up: [6, 5], down: [6, 5], left: [5, 6], right: [5, 6], tab: [10, 6], home: [8, 6], pgup: [8, 6], pgdn: [8, 6], caps: [7, 6], cancel: [6, 6], shift: [7, 6], enter: [9, 6], bksp: [10, 6], space: [9, 6], sup: [8, 6], show: [10, 6], hide: [10, 6] };

/** The legend for a key as a Pix, placed so its baseline (letters) or box (symbols) sits where the cap wants it. */
function legend(spec, state) {
  const top = state === 'up' ? 4 : 6; // the first legend row (symbols are six rows tall; micro words five, one lower)
  let leg;
  if (spec.ch) { leg = legendChar(spec.ch, { sx: 1, sy: 0.6, baseDst: top + 6, thr: 0.34 }).pix; }
  else if (SYMBOLS[spec.name]) { const [w, h] = SYMBOLS[spec.name]; const s = sym(spec.name, w, h); leg = new Pix(16, 16); leg.put(s, Math.floor((16 - w) / 2) - 4, top); return place(leg, 4, top, true); }
  else { const m = micro(WORDS[spec.name] ?? spec.name); const o = new Pix(16, 16); o.put(m, 0, top + 1); return place(o, 0, top, true); }
  return place(leg, 0, top, false);
}
/** Centre a legend's ink in the cap (16 wide) and keep it above the cap's lower border. */
function place(leg, _x, top, isSym) {
  const bb = leg.bbox(); const out = new Pix(16, 16); if (!bb) return out;
  const w = bb.x1 - bb.x0 + 1; const ox = Math.floor((16 - w) / 2) - bb.x0; let oy = isSym ? 0 : 0;
  if (isSym) { // symbols were already put at `top`; centre them
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) if (leg.p[y][x]) out.set(x + ox, y + oy);
    return out;
  }
  if (bb.y1 > 11) oy = 11 - bb.y1;
  for (let y = 0; y < leg.h; y++) for (let x = 0; x < leg.w; x++) if (leg.p[y][x]) out.set(x + ox, y + oy);
  return out;
}

export function keyCap(spec, state) {
  const cap = state === 'up' ? capUp() : capDn();
  cap.put(legend(spec, state));
  return cap;
}

export function specFromName(n) { const m = /^key\.u([0-9a-f]{4})$/.exec(n); return m ? { ch: String.fromCodePoint(parseInt(m[1], 16)) } : { name: n.slice(4) }; }
