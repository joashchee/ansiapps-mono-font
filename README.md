# ansiapps-mono-font

An original, clean-room **8 x 16 monospace pixel font** for the ansiapps family and
BitArmy: designed for readability, for code, with no visual collisions and the widest
Unicode support a grid font can have. Private for now; font files are SIL OFL 1.1 and
the source MIT OR Apache-2.0. Working name: ANSIapps Mono (not approved).

Status: **a first draft exists and nothing is approved.** About 940 glyphs build to
TrueType, WOFF, WOFF2, BDF, PCF, PSF, a Rust table and JSON: ASCII, Latin-1, most of Latin
Extended-A, CP437 by code point, Box Drawing, Blocks, Braille, sextants, Powerline
separators and 72 UI glyphs. Start at [`docs/DESIGN-BRIEF.md`](docs/DESIGN-BRIEF.md),
[`docs/METRICS.md`](docs/METRICS.md), [`docs/BUILD.md`](docs/BUILD.md) and
[`ROADMAP.md`](ROADMAP.md); the rules for staying clean-room are in
[`CLAUDE.md`](CLAUDE.md).

```
node tools/build.mjs && node tools/check.mjs && node --test test/
```
