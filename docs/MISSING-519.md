# The 519 code points R3i6nos Mono had

`tools/lib/missing.mjs` draws the 519 code points the font lacked when it was to replace R3i6nos Mono. The list was
made from the repertoire only (the `ENCODING` lines of the old BDF, a fact, never a shape) and r3i6nos's
`docs/ANSIAPPS-MONO-FONT.md`. Every shape is new: small pixel tables, 3 x 5 digits and capital letters, and code that
builds outlines, halves and flips from this font's own glyphs.

| Group | Code points | How |
| --- | --- | --- |
| NUL, hyphens, dot leader | U+0000, U+2010, U+2011, U+2024 | blank; copies of the hyphen; a full stop |
| Super and subscripts | U+2070-207E, U+2080-208E (the ones missing) | 3 x 5 digits and signs, rows 3-7 and 9-13 |
| Arrows, math, technical | U+21A9-21E9, U+2207, U+2262, U+22A2, U+22EE-22EF, U+2303-23FA | pixel tables; media triangles from one generator |
| Control pictures | U+2400-2421, U+2423 | the abbreviation in 3 x 5 capitals, two lines for three letters |
| Circled digits | U+2460-2473, U+24EA, U+2776-277F | a tall ring (rows 1-14), a number in it; two digits stacked |
| Geometric shapes | U+25A2-25FE | outlines (`outline()`), halves (`mask()`) and flips of the shapes already drawn |
| Symbols, dingbats | U+2600-2718, U+2726-2727, U+2794-27A4, U+2B1B-2B1C | pixel tables |
| Powerline | U+E0A3, U+E0B8-E0BF | diagonals from corner to corner of the cell (they tile) |
| Legacy computing | U+1FB7C-1FB8B | rectangles |
| Music | U+1D100-1D161 (the ones missing) | pixel tables |
| Raw code page 437 | U+F000 + byte, all 256 (U+F001 and U+F002 too, 2026-12-07: WGL4 footnotes them as fi and fl, but the raw addressing wins; the ligatures are at U+FB01, U+FB02) | copies of this font's code page 437 glyphs, built last |

Drafted 2026-11-26, approved 2026-12-03 (`provenance/LOG.md`). Weak spots to look at first: the circled numbers (7 wide
rings are narrow), `↺ ↻`, the sun, cloud, gear, clefs and the eighth and sixteenth rests. The 10 x 20 size carries all of
them by the existing rules (U+F0B0-F0DF, the box and block copies, tile like the originals).
