# Metrics (approved for visual inspection, 2026-11-25)

Data: `src/metrics.json`. Roadmap item 1. The numbers below were fixed by drawing
the confusables first (`0 O Q D`, `1 l I |`, `i j !`, `5 S`, `2 Z`, `8 B`, `. , : ;`,
quotes), then everything else; `tools/check.mjs` measures them back from the glyphs.

| | Rows (0 is the top of the 16) | Count |
|---|---|---|
| Reserved, empty except for joiners | 0 and 15 | 2 |
| Accents on capitals | 1 and 2 (the capital is shortened by one row so row 3 is a gap) | 2 |
| Accents on lowercase | 2 and 3 (row 4 is a gap) | 2 |
| Ascender top (b d f h k l, and the dots of i j) | 2 | 11 rows to the baseline |
| Capital and digit top | 3 | **10** |
| x-height top | 5 | **8** |
| Baseline (last row of ink for most letters) | 12 | |
| Descenders | 13 and 14 | **2** (the brief proposed 3; row 15 stays empty so lines cannot fuse) |
| Cell | 8 columns, **column 7 empty** (one pixel of right bearing). Digits and symbols: ink in 0 to 6. **Letters (A-Z, a-z and the Latin letters drawn like them) are 6 wide, ink in columns 1 to 6, so two letters side by side have a 2 pixel gap** (changed 2026-11-25: 7-wide letters with a 1 pixel gap looked cramped in Text and Scales). `I T i j l t f m` keep 1 pixel stems on column 3 or 2 (`m` is 5 wide) | |

Outlines (OpenType): 1024 units to the em, one pixel is 64 units, advance 512,
ascent 832 (13 rows above the baseline), descent 192 (3 rows below it).

Decisions the maintainer can reverse (each is one place in the source):

- **Descenders are 2 rows, not 3.** A 3-row descender needs the baseline at row 11
  and then capitals lose a row or accents lose room.
- **Stems are 1 pixel.** The counters stay open at 1x (the brief's first rule). A
  designed bold is a later item.
- **Zero is slashed**, `1` has a flag and a foot, `I` has serifs, `l` has a tail,
  `i` has a foot, `|` is plain and runs rows 2 to 14.
- **The `. , : ; !` dots are 2 x 2 pixels in columns 3 and 4** (centred in the cell,
  not in the ink), which also keeps `. :` and `, ;` at least 4 pixels apart.
- **Light box lines are 1 pixel (column 3, row 7)**, heavy are 2 (columns 3-4, rows
  7-8), double are two lines (columns 2 and 5, rows 6 and 9). Even-sized cells
  have no centre pixel; the choice puts light lines 0.5 pixel left of and above the
  geometric centre.
- **Sextant bands are 5, 6 and 5 rows** (16 does not divide by 3).
- **Braille dots are 2 x 2** in columns 1-2 and 5-6, rows 1-2, 5-6, 9-10 and 13-14.
- **Name:** `ANSIapps Mono` is the font name and the reserved font name (confirmed 2026-11-25). The OFL
  needs the reserved name fixed before release. Do not change it after the first
  public release.

Confusable minimum distance: **4 pixels** in the 8 x 16 source (a scale `k` makes it
`4 * k * k`). The closest pair now is `O Q` at 4.

Not decided here: bold, italic, the wide (16 x 16) forms, Latin letters with both an
accent and a descender (`ģ`) and tall letters with an accent (`ť ď ľ`): they need
side marks, listed as not made in the coverage report.
