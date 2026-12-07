#!/usr/bin/env node
// Specimen page: every glyph at 1x to 6x from the pixel data (canvas, smoothing off),
// running text and code through the WOFF2 itself, and the confusables.
// Usage: node tools/specimen.mjs [outFile]  (default fonts/specimen.html)
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './lib/pixels.mjs';
import { buildGlyphSet, glyphId, VERSION } from './lib/glyphset.mjs';
import { CONFUSABLES } from './lib/confusables.mjs';

export function specimenHtml() {
  const { glyphs } = buildGlyphSet();
  const data = glyphs.filter(g => g.cp >= 0).map(g => [g.cp, Array.from(g.rows, v => v.toString(16).padStart(2, '0')).join(''), g.name]);
  const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const code = `fn main() {\n    let v: Vec<u8> = (0..16).map(|i| i * 2).collect();\n    if v[0] == 0 && v.len() != 1 { println!("{:?} -> '{}'", v, \`ok\`); }\n}`;
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>ANSIapps Mono specimen (draft)</title>
<style>
@font-face{font-family:"ANSIapps Mono";src:url("AnsiappsMono-Regular.woff2") format("woff2"),url("AnsiappsMono-Regular.woff") format("woff");}
:root{color-scheme:light dark;--bg:#fff;--fg:#111;--dim:#666}
@media (prefers-color-scheme:dark){:root{--bg:#111;--fg:#eee;--dim:#999}}
body{margin:1rem;background:var(--bg);color:var(--fg);font:16px/1.4 system-ui,sans-serif}
h1,h2{font-weight:600} h2{margin-top:2rem;font-size:1.1rem}
.m{font-family:"ANSIapps Mono",monospace;font-size:16px;line-height:16px;font-kerning:none;font-variant-ligatures:none;white-space:pre;-webkit-font-smoothing:none}
.s2{font-size:32px;line-height:32px}.s3{font-size:48px;line-height:48px}
canvas{image-rendering:pixelated;display:block;margin:.3rem 0}
.g{display:flex;flex-wrap:wrap;gap:2px}.g div{text-align:center;font:10px system-ui;color:var(--dim)}
.note{color:var(--dim);max-width:60ch}
</style></head><body>
<h1>ANSIapps Mono, specimen</h1>
<p class="note">Draft ${VERSION}. Glyph batches approved by the maintainer; not looked at by readers. The grid below is drawn from the pixel source; the text blocks use the WOFF2 build, so a difference between them points at the converter.</p>
<label>scale <select id="sc"><option>1</option><option>2</option><option selected>3</option><option>4</option><option>5</option><option>6</option></select></label>
<label>search <input id="q" placeholder="U+0041 or name" size="22"></label>
<h2>Glyphs</h2><div id="grid" class="g"></div>
<h2>Running text (WOFF2) at 1x, 2x, 3x</h2>
<div class="m">The quick brown fox jumps over the lazy dog. 0123456789\nSphinx of black quartz, judge my vow. Il1| O0Q rn m vv w</div>
<div class="m s2">Pack my box with five dozen liquor jugs.</div>
<div class="m s3">Hamburgefonstiv 0Oo 1lI</div>
<h2>Code</h2><div class="m">${esc(code)}</div>
<h2>Confusables (drawn from the pixel data at 4x)</h2><div id="conf" class="g"></div>
<h2>Joining glyphs</h2><div class="m">┌──┬──┐ ╔══╦══╗ ░▒▓█▄▀▌▐\n│  │  │ ║  ║  ║ ⠁⠃⠉⠙⠑⠋⠛⠓\n├──┼──┤ ╠══╬══╣ ▖▗▘▙▚▛▜▝▞▟\n└──┴──┘ ╚══╩══╝</div>
<script>
const D=${JSON.stringify(data)};const CONF=${JSON.stringify(CONFUSABLES)};
const by=new Map(D.map(g=>[g[0],g]));
function cv(g,s){const c=document.createElement('canvas');c.width=8*s;c.height=16*s;const x=c.getContext('2d');x.imageSmoothingEnabled=false;
 x.fillStyle=getComputedStyle(document.body).color;for(let r=0;r<16;r++){const v=parseInt(g[1].substr(r*2,2),16);for(let k=0;k<8;k++)if(v>>(7-k)&1)x.fillRect(k*s,r*s,s,s);}return c}
function draw(){const s=+document.getElementById('sc').value,q=document.getElementById('q').value.trim().toUpperCase();const gr=document.getElementById('grid');gr.textContent='';
 for(const g of D){const hex=g[0].toString(16).toUpperCase().padStart(4,'0');if(q&&!('U+'+hex).includes(q)&&!g[2].includes(q))continue;
  const d=document.createElement('div');d.title=g[2];d.append(cv(g,s));d.append(hex);gr.append(d);}}
document.getElementById('sc').onchange=draw;document.getElementById('q').oninput=draw;draw();
const cf=document.getElementById('conf');for(const [a,b] of CONF){for(const ch of [a,b]){const g=by.get(ch.codePointAt(0));if(g)cf.append(cv(g,4));}const sp=document.createElement('div');sp.style.width='24px';cf.append(sp);}
</script></body></html>
`;
}
if (import.meta.url === 'file://' + process.argv[1]) {
  const out = path.resolve(process.argv[2] || path.join(ROOT, 'fonts', 'specimen.html'));
  fs.writeFileSync(out, specimenHtml()); console.log('wrote', out);
}
