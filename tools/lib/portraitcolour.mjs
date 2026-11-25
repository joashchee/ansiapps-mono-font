// Colour rules for the portrait maker (docs/PORTRAIT-PARTS.md, "Colour rules"). Hair, hats and the like are drawn in a colour of their own beside
// the skin; if the colour is too close to the skin tone the hair stops reading as hair and the head looks very fat, strange, or like a monster
// (maintainer, 2026-11-25). The rule is a minimum colour difference (CIE Lab, delta E 1976) between the hair and the skin of the same portrait.
import { loadJSON } from './pixels.mjs';

const lin = v => { const s = v / 255; return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4); };
/** sRGB (0-255) to CIE Lab, D65. */
export function lab([r, g, b]) {
  const R = lin(r), G = lin(g), B = lin(b);
  const X = (0.4124 * R + 0.3576 * G + 0.1805 * B) / 0.95047, Y = 0.2126 * R + 0.7152 * G + 0.0722 * B, Z = (0.0193 * R + 0.1192 * G + 0.9505 * B) / 1.08883;
  const f = t => (t > 216 / 24389 ? Math.cbrt(t) : (24389 / 27 * t + 16) / 116);
  return [116 * f(Y) - 16, 500 * (f(X) - f(Y)), 200 * (f(Y) - f(Z))];
}
export const deltaE = (a, b) => { const x = lab(a), y = lab(b); return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]); };
export const colourRules = () => loadJSON('data/portrait-slots.json').colourRules;
/** Is the hair colour far enough from the skin tone? */
export const hairOk = (hair, skin, rules = colourRules()) => deltaE(hair, skin) >= rules.hairVsSkin.minDeltaE;
/**
 * The hair colour made to pass: left alone if it does, else moved toward black or white (whichever is farther from the skin) in steps until it does.
 * Returns the colour and whether it was changed.
 */
export function fixHair(hair, skin, rules = colourRules()) {
  if (hairOk(hair, skin, rules)) return { colour: hair, changed: false };
  const toward = lab(skin)[0] > 55 ? [0, 0, 0] : [255, 255, 255];
  for (let k = 1; k <= 20; k++) { const c = hair.map((v, i) => Math.round(v + (toward[i] - v) * k / 20)); if (hairOk(c, skin, rules)) return { colour: c, changed: true }; }
  return { colour: toward, changed: true };
}
