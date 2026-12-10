# ansiapps-mono-font

An original, clean-room **monospace pixel font** (8 x 16, and a 10 x 20 size for r3i6nos's
theme) for the ansiapps family and BitArmy: designed for readability, for code, with no visual
collisions and the widest Unicode support a grid font can have. It is to replace R3i6nos Mono
(CC BY-SA) everywhere. The font and its source are MIT
licensed. Family name: **ANSIapps Mono**.

## Status (2026-12-03)

**5,100 glyphs, all drawn, and every batch approved by the maintainer** (`provenance/LOG.md`,
the last on 2026-12-03). The similarity scan has not been run. `node tools/check.mjs`: 86 PASS, 0 FAIL, 8 SKIP;
41 tests pass. Nothing has been run in a real app, on a unit, or with real readers: legibility
and every other "looks right" claim is **untested** until people look.

What is in it:

- **Text:** ASCII, Latin-1, Latin Extended-A and B (single marks), Cyrillic, Greek, IPA letters,
  typographic punctuation, currency, math and arrows. WGL4 is 653 of 655.
- **Legacy and terminal sets:** CP437 by code point, Box Drawing, Block Elements, Braille,
  sextants, octants, one-eighth bars, Powerline separators, the control pictures, and the raw
  code page 437 at U+F000 + byte.
- **R3i6nos Mono's replacement:** all 884 of its registry names (gamepad, keycaps, UI, staff
  and piano, file and app icons) plus 141 ansiapps additions (two-cell wide and two-row tall
  versions), and the 519 code points it had.
- **Plane 15:** the R36S Rogue game glyphs and tiles, and the portrait parts (eyes, noses,
  mouths, jaws, cheeks, hair and more) for the Builder.

Outputs, checked in and reproducible byte for byte:

| Where | What |
|---|---|
| `fonts/` | 8 x 16: TrueType, WOFF, WOFF2, BDF, PCF (BMP only), PSF, Rust table, JSON, the portrait sidecar and a specimen page |
| `fonts/10x20/` | 10 x 20: the theme header `ansiapps_mono10x20.h`, BDF, TrueType, WOFF, WOFF2, PSF, Rust table, JSON |
| `fonts/cp437/` | Code page 437 for DOS, 8 x 16 and 10 x 20: raw `.F16` and `.F20`, PSF, BDF ([`docs/CP437.md`](docs/CP437.md)) |

## Where to read

- [`docs/DESIGN-BRIEF.md`](docs/DESIGN-BRIEF.md): the principles, each with a check that fails the build.
- [`docs/METRICS.md`](docs/METRICS.md) and [`docs/BUILD.md`](docs/BUILD.md): the grid, the build and the checks.
- [`docs/SIZE-10X20.md`](docs/SIZE-10X20.md), [`docs/MISSING-519.md`](docs/MISSING-519.md), [`docs/UI-GLYPHS.md`](docs/UI-GLYPHS.md): the 10 x 20 size, the replacement set.
- [`docs/FONT-BROWSER.md`](docs/FONT-BROWSER.md): the macOS Font Browser (and the planned R36S port).
- [`docs/PORTRAIT-GLYPHS.md`](docs/PORTRAIT-GLYPHS.md), [`docs/PORTRAIT-PARTS.md`](docs/PORTRAIT-PARTS.md), [`docs/PORTRAIT-GAP-ANALYSIS.md`](docs/PORTRAIT-GAP-ANALYSIS.md): the portrait glyphs.
- [`docs/making-r36s-rogue.md`](docs/making-r36s-rogue.md): what the game needs from the font.
- [`ROADMAP.md`](ROADMAP.md) and [`CHANGELOG.md`](CHANGELOG.md): what is next and what changed.
- [`CLAUDE.md`](CLAUDE.md): the rules for staying clean-room (never open another font's shapes).

## Build

Node 22 or newer, no dependencies, no network, run on the maintainer's Mac:

```
node tools/build.mjs && node tools/check.mjs && node --test test/
node tools/build10x20.mjs        # the 10 x 20 size
node tools/buildcp437.mjs        # code page 437 for DOS
```

## Licence

MIT, for the font files and for the source data and tooling (`LICENSE-MIT`, `NOTICE`).
