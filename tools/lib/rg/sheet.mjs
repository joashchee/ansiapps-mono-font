// Contact sheet of Pix items as a grey PNG (for looking at drafts): items are { pix, label? }, laid out in a grid with a hairline between.
import { pngGray } from '../png.mjs';
export function sheet(items, { cols = 16, scale = 3, pad = 2 } = {}) {
  const cw = Math.max(...items.map(i => i.pix.w)) + pad, ch = Math.max(...items.map(i => i.pix.h)) + pad;
  const rows = Math.ceil(items.length / cols), W = cols * cw * scale, H = rows * ch * scale, img = new Uint8Array(W * H).fill(255);
  items.forEach((it, n) => { const x0 = (n % cols) * cw * scale, y0 = Math.floor(n / cols) * ch * scale;
    for (let y = 0; y < it.pix.h; y++) for (let x = 0; x < it.pix.w; x++) if (it.pix.p[y][x]) for (let dy = 0; dy < scale; dy++) for (let dx = 0; dx < scale; dx++) img[(y0 + y * scale + dy) * W + x0 + x * scale + dx] = 0;
    // faint cell boundary ticks so cell edges can be seen
    for (let x = 0; x <= it.pix.w; x += 8) for (let y = 0; y < it.pix.h * scale; y += 4) { const px = x0 + x * scale - (x === it.pix.w ? 1 : 0); if (img[(y0 + y) * W + px] === 255) img[(y0 + y) * W + px] = 215; } });
  return { png: pngGray(W, H, img), w: W, h: H };
}
