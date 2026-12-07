# ansiapps-mono-font

A clean-room 8 x 16 monospace pixel font for the ansiapps family and
BitArmy. Brief: `docs/DESIGN-BRIEF.md`. Order of work: `ROADMAP.md`
(update it, and `CHANGELOG.md`, in the same commit as the work).

## Rule one: it stays clean-room

The point of this repository is a font owned outright, with no CC BY-SA or
other restrictive licence in it. So:

1. **Never open, trace, convert, import or copy shapes from IBM VGA (VileR's
   Ultimate Oldschool PC Font Pack), R3i6nos Mono, Terminus or any other
   font while drawing.** Not for "reference", not to "match". A glyph is
   drawn from the brief and the Unicode character name and properties.
   Claude Code does not read those fonts' bitmaps or outlines here either.
2. **Names and repertoire may be taken from R3i6nos Mono** (its
   `glyph-names.json`, its coverage list) because those are facts and
   interfaces, not artwork. Shapes may not.
3. **Provenance log** (`provenance/LOG.md`): every batch of glyphs records
   who drew it, when, from what, and that rule 1 was kept. A batch with no
   entry is not merged.
4. **Similarity scan** against other 8 x 16 fonts runs in the build and
   flags near-identical glyphs for the maintainer's review. The scan reads
   the other fonts only to compare; its results are not used to draw.
5. The maintainer approves each batch of glyphs.

## Licence

MIT, for the font files and for the source data and tooling (decided
2026-12-07; it was SIL OFL 1.1 for the fonts and MIT OR Apache-2.0 for the
source). Tooling dependencies permissive only. Nothing here may depend on a CC BY-SA asset.

## Supply chain and security

The generator runs only on the maintainer's Mac, with few permissive
dependencies pinned in a lockfile, no network at build time, and its
output checked into the repo and reproducible byte for byte (a test). The
font is shipped inside other apps (BitArmy's Rule One applies to what goes
into it): no scripts, no embedded executables, no hidden data in any table.

## Working here

- Principles, not preferences: each design principle in the brief has a
  check that fails the build (confusables matrix, collision and seam
  tests, coverage report, metrics linter).
- Say "untested" for anything not seen on a real device or with real
  readers; legibility claims need people (roadmap).
