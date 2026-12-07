# Design brief

**Goal:** an original 8 x 16 monospace pixel font that is a drop-in for
R3i6nos Mono's text and symbol repertoire (same glyph names), owned
outright by the project, so no CC BY-SA asset (VileR's IBM VGA, which
R3i6nos Mono's first 256 glyphs are) is in BitArmy, the app stores, or
anything open-sourced. It is also the chance to design in what text-mode
fonts of the 1980s could not.

Users: BitArmy (iOS and iPadOS first, `~/Coding/bitarmy`), r3i6nos,
MyAiTwin and the rest of the ansiapps family.

**Status (2026-12-03): drawn, every batch approved, untested with people.** The metrics are in
`docs/METRICS.md` (`src/metrics.json`, approved for visual inspection), the build and checks
exist (`docs/BUILD.md`), Phase 1 and most later batches are approved, and the font has 5,100
glyphs in an 8 x 16 and a 10 x 20 size. The last batches (R1 to R6, the 519 code points and the
10 x 20 size) were approved 2026-12-03 (`provenance/LOG.md`). Legibility is untested with real readers.

Design principles, each with a check that fails the build, not a
guideline:

- **Readable first.** Large x-height (8 of the 16 rows); open counters
  and apertures (c, e, a, s, 3, 5, 6, 8, 9 stay open at 1x); generous
  stems; shapes a person with low vision or dyslexia tells apart (b d p q
  not mirror images of each other in any detail that matters; a and g
  single- or double-storey chosen for legibility, not nostalgia).
- **No confusable pairs.** The set 0 O Q D, 1 l I | i j !, 5 S, 2 Z, 8 B,
  6 b, 9 g q, rn m, vv w, cl d, ' ` " and the brackets ( ) [ ] { } < >
  are each drawn to differ by at least a measured number of pixels, tested
  by script (a confusables matrix with a minimum Hamming distance), at
  1x and at every integer scale. Zero is slashed or dotted; one has a flag
  and foot; lowercase l has a tail; capital I has serifs; `|` is distinct
  from all.
- **No visual collisions.** One pixel of side bearing is part of the
  design: no letter touches the next in running text; no glyph's pixels
  reach the top or bottom row of the cell except the ones meant to join
  (box drawing, blocks, lines, braille, the legacy-computing set), so
  successive lines never fuse; accents on capitals fit under the top of the
  cell; descenders clear the next line's ascenders. Joining glyphs join
  exactly: a test tiles every box, block and line glyph against its
  neighbours and checks the seams.
- **Made for code and terminals.** Strictly one cell per character, **no
  ligatures and no contextual substitution** (they break the grid and
  surprise readers); a distinct `0`, `l`, `1`; clear `. , : ; ' " ` ~ ^ - _
  = + * # / \ @`; visible control pictures and a visible-space option;
  braces and backticks that read at 1x; the Powerline and common
  file-tree and VCS private-use glyphs at the code points those tools
  expect.
- **Widest possible support**, in phases (each a coverage report, not a
  claim): 1. ASCII, Latin-1, Latin Extended-A and B, WGL4 and CP437
  (every legacy encoding's repertoire by code point), all of Box Drawing,
  Block Elements, Braille, Geometric Shapes, Arrows, Mathematical
  Operators, Symbols for Legacy Computing, Powerline. 2. Complete Greek
  and Cyrillic (including Ukrainian, Serbian, Bulgarian, Kazakh forms),
  Vietnamese's stacked marks, IPA, typographic punctuation and currency.
  3. Hebrew, and combining marks handled by pre-composed cells (no
  shaping). 4. Double-width cells (16 x 16) for kana and Hangul, then a
  start on Han; and Arabic and Indic scripts are **out of scope for a
  grid font** (they need shaping), said so plainly in the coverage
  report. Every glyph has a name; the Plane-16 named registry of
  R3i6nos Mono (gamepad, keyboard, UI, status, icons) keeps its names so
  apps swap fonts without code changes, with only the text and symbol
  glyphs required for the first release.
- **Clean-room, provably.** Glyphs are drawn from the design brief and
  the Unicode character names and properties, not from another font's
  outlines or bitmaps. The designer does not open or trace the VGA font,
  R3i6nos Mono, or any restrictively licensed font while drawing; a
  provenance log records, per batch, who drew it, from what, and when. A
  script compares every glyph with VGA, Terminus and other 8 x 16 fonts and
  flags near-identical bitmaps for review (some overlap is unavoidable for
  `-` or `l`; a shared whole design is not acceptable). The maintainer
  approves each batch.
- **Licence.** MIT for the font files and for the source and tooling
  (decided 2026-12-07, replacing SIL OFL 1.1 for the fonts and MIT OR
  Apache-2.0 for the source; fine to embed in App Store and Play apps, no
  DRM clause), and nothing in it that depends on a CC BY-SA asset. `NOTICE` and the
  provenance log ship with it.
- **One source, every format.** A plain-text pixel source (reviewable in a
  diff), a build that emits outline OpenType (pixel-square outlines
  snapped to the grid, so it is crisp at integer sizes), WOFF2, PCF/BDF and
  PSF for consoles, and a compact Rust glyph table the cell renderer in
  `bitarmy-ui`'s shell draws from directly, so the grid needs no font
  engine at all. A designed bold (not synthesised), and optionally an
  italic that is a real redraw, are later options; a text-mode screen
  still uses color and position for hierarchy first.

## Colour

The font is **one-bit and monocolour**; apps are expected to draw it in
**true colour** (any foreground over any background), so legibility cannot
assume black on white. The font ships no colour tables. Checks: glyphs
render as pure masks with smoothing off; the Font Browser's Colour page
shows contrast ratios and seams between cells of different backgrounds at
integer scales; and the design principle that nothing important is carried
by colour alone stands (a state also has a word or shape).

## Metrics (see `docs/METRICS.md`, which holds the approved numbers)

Cell 8 x 16, advance 8. The starting point was: x-height 8 rows,
capital height 10 rows, ascenders to 11, descenders 3 rows, accent room on
capitals, rows 0 and 15 empty except for joining glyphs, one pixel of side
bearing inside the 8. Verify by drawing the confusables first.

## Related

- r3i6nos's IO Checker, the model for the Font Browser (pages, one stack per
  answer, the device-report grammar, "untested" as a result):
  `~/Coding/r3i6nos/docs/IO-CHECKER.md`, `docs/DEVICE-REPORTS.md`,
  `apps/io-checker-native/`. The Font Browser: `docs/FONT-BROWSER.md`.
- r3i6nos Mono, the font this replaces: `~/Coding/r3i6nos/docs/R3I6NOS-MONO-FONT.md`
  (names in `theme/font/r3i6nos-mono/glyph-names.json`). **Reference for
  names and repertoire only, never for shapes.**
- BitArmy's use of it: `~/Coding/bitarmy/docs/IOS-THEME.md`.
