# Changelog

## Unreleased

- 2026-11-25: Font Browser specified (`docs/FONT-BROWSER.md`): a macOS tool, modelled on r3i6nos's IO Checker, that shows every aspect of the font across all output formats and writes a report; two roadmap items added. Nothing built.
- 2026-11-25: repository created; design brief and roadmap moved from BitArmy's roadmap (section 3b). No glyphs yet.
- 2026-11-25: validated Perplexity's `docs/making-r36s-rogue.md`; only its font-relevant part (game tile glyphs, multi-cell tile fragments) added to the roadmap, pending the maintainer's scope decision.
- 2026-11-25: Plane 15 block layout approved (U+F0000 to U+F09FF, one 256-point block per class; fragments in U+F0900).
- 2026-11-25: tile sizes fixed everywhere: cell 8 x 16, square tile 16 x 16 (2 x 1 cells), large square 32 x 32 (4 x 2 cells); the source's "2 x 2" and "4 x 4" grids dropped.
- 2026-11-25: game glyphs go in Plane 15 private use (decided); `docs/making-r36s-rogue.md` trimmed to the font's part (325 glyph IDs, 24 small and 16 large tiles; duplicates and the tile-size contradiction removed or flagged).
