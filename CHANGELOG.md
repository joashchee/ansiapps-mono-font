# Changelog

## Unreleased

- 2026-11-25: the name and reserved font name `ANSIapps Mono` confirmed; the metrics approved for visual inspection (final after it).
- 2026-11-25: a first draft of the font exists, nothing approved. `tools/` (Node, no dependencies, no network) builds about 940 glyphs from `src/` to TrueType, WOFF, WOFF2, BDF, PCF, PSF, a Rust table, JSON and a specimen page, reproducibly (8 tests); `tools/check.mjs` runs the metrics, collision, seam, confusables, coverage, format, table and provenance checks in the device-report grammar (0 FAIL). Drawn: ASCII, Latin-1, Latin Extended-A (115 of 128), CP437 by code point, Box Drawing, Blocks, Braille, sextants, one-eighth bars, Powerline separators, 13 shapes and 72 UI glyphs; each batch has a `provenance/LOG.md` row, all pending approval. Proposed metrics in `docs/METRICS.md`.
- 2026-11-25: Font Browser built (`tools/font-browser/`, `scripts/build-font-browser.sh`); its headless `--report` ran and CoreText read the TrueType, WOFF and WOFF2 and drew every glyph exactly. The window itself is untested.
- 2026-11-25: licence files added (OFL.txt, LICENSE-MIT, LICENSE-APACHE, NOTICE); roadmap re-rated and split into what is done, what waits on the maintainer and what waits on people.
- 2026-11-25: decided: ansiapps mono font is the default shipped font for all ansiapps and r3i6nos (r36s) apps; the "offer it" roadmap item became a rated adoption item, blocked on Phase 1 and the legacy set.
- 2026-11-25: true colour expected: the font stays one-bit with no colour tables; the portrait maker's cells hold RGB (quantised on export), the fitter solves for colour, the Tone family favours fine coverage steps, and the Font Browser gains a Colour page.
- 2026-11-25: portrait glyph set approved (U+F0A00 to U+F10FF; stylised, eyes in row 1; glyph plus fg and bg palette colours per cell; no photo conversion; Text style allowed); the maker is a layered part picker modelled on a public itch.io tool as a feature reference only, none of its assets used.
- 2026-11-25: portrait glyph set planned (`docs/PORTRAIT-GLYPHS.md`): 64 x 64 px portraits are 8 x 4 cells, existing glyphs first, a layered supplementary set (about 420-610 glyphs) chosen by gap analysis; four roadmap items added, octants added to the legacy-computing item. Nothing drawn.
- 2026-11-25: Font Browser specified (`docs/FONT-BROWSER.md`): a macOS tool, modelled on r3i6nos's IO Checker, that shows every aspect of the font across all output formats and writes a report; two roadmap items added. Nothing built.
- 2026-11-25: repository created; design brief and roadmap moved from BitArmy's roadmap (section 3b). No glyphs yet.
- 2026-11-25: validated Perplexity's `docs/making-r36s-rogue.md`; only its font-relevant part (game tile glyphs, multi-cell tile fragments) added to the roadmap, pending the maintainer's scope decision.
- 2026-11-25: Plane 15 block layout approved (U+F0000 to U+F09FF, one 256-point block per class; fragments in U+F0900).
- 2026-11-25: tile sizes fixed everywhere: cell 8 x 16, square tile 16 x 16 (2 x 1 cells), large square 32 x 32 (4 x 2 cells); the source's "2 x 2" and "4 x 4" grids dropped.
- 2026-11-25: game glyphs go in Plane 15 private use (decided); `docs/making-r36s-rogue.md` trimmed to the font's part (325 glyph IDs, 24 small and 16 large tiles; duplicates and the tile-size contradiction removed or flagged).
