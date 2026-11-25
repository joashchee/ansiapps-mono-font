# The 10 x 20 size

For r3i6nos's theme (its text-mode UI is a 10 x 20 cell). `node tools/build10x20.mjs` writes
`fonts/10x20/`: `ansiapps_mono10x20.h` (the theme's header, the same identifiers as r3i6nos's
`r3i6nos_mono10x20.h`: `r3mono_glyph`, `r3mono_cp`, `r3mono_idx`, `r3mono_find`, so the theme takes it
unchanged), `AnsiappsMono10x20-Regular.bdf` and `ansiapps-mono10x20.json`, and since 2026-11-26 `AnsiappsMono10x20-Regular.ttf`, `.woff`, `.woff2`, `.psf` (2 bytes a row, 10 bits left-aligned) and `ansiapps_mono10x20.rs` (u16 rows). `node tools/preview20.mjs out.png 3 "text"`
draws it. It is made from this font's own 8 x 16 pixels by `tools/lib/scale10x20.mjs`: nothing from any other font.

A plain 1.25 x enlargement cannot keep stroke weight, so there are two rules.

**Text** (letters, digits, punctuation, symbols; every glyph not in the next list). A line is inserted after
source columns 4 and 7 and after source rows 8, 10, 13 and 14. The inserted line is ink only where both its
neighbours are (so long bars and stems grow and 1 pixel strokes stay 1 pixel), plus one pixel where two pixels
touch at a corner (a diagonal stays joined). Places were picked by `tools/size10x20-search.mjs`
(fewest 2 pixel runs swollen to 3) and by looking. Result: baseline on row 15, capitals rows 3-14 (12),
x-height 10, descenders 4, letters 7 wide with a 3 pixel gap (2 in 8 x 16).

**Tiling glyphs** (Box Drawing, Block Elements, Braille, sextants and octants, powerline, geometric shapes,
Miscellaneous Technical, and every Plane 15 and 16 glyph: UI, portrait, registry, game). Source columns 0 and 7
and rows 0, 4, 11 and 15 are repeated, so edges between cells line up exactly as before: a half is 5 columns or
10 rows, light box lines stay 1 pixel (column 4, row 9, half a pixel up and left of the centre as in 8 x 16), heavy
stay 2 and centred (columns 4-5, rows 9-10), double lines symmetric, braille dots 2 x 2, sextant bands 7, 6 and 7.

Tests: `test/size10x20.test.mjs`. **Untested**: the theme has not been built with this header or run on a unit;
the TrueType, WOFF, WOFF2, PSF and Rust files are read back by our own reader only (not loaded by a browser, FreeType or the Linux console); the generator has not been looked at beyond ASCII and the box and
block sheets (look at Text, the accented letters and the Plane 15/16 glyphs); the 8 x 16 checks (confusables,
metrics linter) are not run on the 10 x 20 bitmaps; hand redrawing of any glyph that looks wrong is not started.
