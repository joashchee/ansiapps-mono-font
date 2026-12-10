# Build and checks

Node 22 or newer, **no dependencies, no network**. Everything below runs on the
maintainer's Mac and writes only inside this repo.

```
node tools/build.mjs        # fonts/ from src/ (TTF, WOFF, WOFF2, BDF, PCF, PSF, Rust table, JSON, specimen)
node tools/check.mjs        # the checks, in the device-report grammar, to stdout and build/font-report.txt
node --test test/           # build is deterministic, fonts/ matches a fresh build, every format agrees
node tools/build10x20.mjs      # fonts/10x20/ (header, BDF, TTF, WOFF, WOFF2, PSF, Rust table, JSON)
node tools/buildcp437.mjs       # fonts/cp437/ (code page 437 for DOS, 8 x 16 and 10 x 20; docs/CP437.md)
node tools/similarity.mjs other.bdf ...   # the maintainer's scan against other fonts (Claude does not run it)
node tools/preview.mjs out.png 3 "text"    # a PNG of text or a range, for looking
scripts/build-font-browser.sh              # the macOS Font Browser (swiftc, ad hoc signed)
```

## Source

`src/glyphs/*.glyphs`: `U+XXXX top=<row> [joiner]`, then the rows (`#` is ink, seven or
eight columns), then a blank line. Hand-drawn sets: `ascii`, `latin-symbols`, `cp437`.
Everything else is code, in `tools/lib/`:

| Module | Makes |
|---|---|
| `geom.mjs` | Block Elements, Braille, Box Drawing (arms and styles parsed from each Unicode name), a few Geometric Shapes, Powerline separators, sextants and one-eighth bars |
| `compose.mjs` | Latin accents: a drawn base and a drawn mark, by Unicode decomposition |
| `ui.mjs` | UI and status glyphs under the registry names (`data/registry-names.json`, names only), Plane 16 |
| `edgeprofile.mjs`, `portrait.mjs` | edge classes and the smooth-join test of 8 x 16 cells; the portrait parts against the 8 x 4 grid in `data/portrait-slots.json`, and the sidecar |
| `portraitparts.mjs` | the portrait parts: every eye layer x brow layer (`src/portrait/eyes.layers`) and the mirrored right eyes; the nose, bridge and mouth tiles split into left and right halves (`nose.tiles`, `mouth.tiles`); the nose-and-mouth products composed from them; the chin and collar layers (`chin.tiles`) and their products; the jaw contours (`jaw.tiles`); the cheeks, their ear attachments and the sides and neck (`cheeks.cells`, `cheek-ears.cells`, `sides.cells`) and the hair (`hair.cells`), with aliases for cells that are existing glyphs or repeat an earlier cell |
| `registryused.mjs`, `registryrest.mjs`, `rg/` | the R3i6nos Mono registry names: hand-drawn cells (`src/registry/used.cells`) and the 701 drawn by code (gamepad, keycaps, staff, icons, music) |
| `missing.mjs` | the 519 code points R3i6nos Mono had (`docs/MISSING-519.md`) |
| `scale10x20.mjs`, `scaledfmt.mjs` | the 10 x 20 size from the 8 x 16 pixels (`docs/SIZE-10X20.md`) |
| `glyphset.mjs` | puts them together, fractions, stroke letters, the notdef box |

Data (facts, no artwork): `data/unicode-names.json` and `data/cp437*.json` come from
`tools/gen-unicode-names.py` (Python's `unicodedata`, Unicode 13), `data/ui-words.json`
is the word for each UI glyph.

## Outputs (`fonts/`, checked in)

| File | Notes |
|---|---|
| `AnsiappsMono-Regular.ttf` | TrueType outlines, pixel-square, no hinting, no GSUB or GPOS, 11 tables. Read back by CoreText on the Mac (every glyph pixel-exact, see the Font Browser report) |
| `.woff`, `.woff2` | same tables; WOFF2 uses Node's built-in brotli, so its bytes can differ between Node versions: the test compares the decoded payload |
| `.bdf`, `.psf`, `.pcf` | PCF is Basic Multilingual Plane only (its encoding index is two bytes); Planes 1 and above are in the BDF, PSF, TrueType and Rust table. The PCF is read back by the Node test only |
| `ansiapps_mono.rs` | `GLYPHS`, sorted by code point, `glyph(cp)`; compiled with `rustc` (type-checks) |
| `ansiapps-mono.json` | every glyph: code point, id, name, rows, source |
| `portrait-glyphs.json` | the portrait parts' (aliases included) slot, family, edge classes and joiner flag, and the compatibility of neighbouring slots (a sidecar, never in a font table; empty until parts are drawn) |
| `10x20/` | the 10 x 20 size (`docs/SIZE-10X20.md`) |
| `cp437/` | code page 437 for DOS, 8 x 16 and 10 x 20 (`docs/CP437.md`) |
| `specimen.html` | the glyphs at 1x to 6x, running text and code through the WOFF2, the confusables |

## What the checks say

`tools/check.mjs` sections: glyphs, metrics, collisions, seams, confusables, coverage,
formats, tables, portrait parts, provenance, similarity, looked at. `PASS` and `FAIL` have a goal; `SKIP`
is a check that could not run or a page nobody has looked at; a batch of glyphs with no
`provenance/LOG.md` row is a `FAIL`, and one the maintainer has not approved is a `SKIP`.
The Font Browser (`docs/FONT-BROWSER.md`) runs its own copy of the main checks and draws
every glyph from each output, so a converter that disagrees shows up.
