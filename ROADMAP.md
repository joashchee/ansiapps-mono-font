# ansiapps-mono-font roadmap

Order is the order to do them in. Effort: **S** an hour or less, **M** a
few hours to a day, **L** several days, **XL** a week or more. Moved here
from BitArmy's roadmap (section 3b) on 2026-11-25. `docs/DESIGN-BRIEF.md`
has the principles each item serves.

- [ ] [M] Choose the working name and the reserved font name, and fix the
  metrics in the brief (ascent, descent, cap and x-heights, stem, side
  bearings, accent room, the reserved top and bottom rows), by drawing the
  confusables first; the maintainer approves.
- [ ] [L] The build and the checks, before any glyph: pixel source format,
  generator to OpenType, WOFF2, PCF/BDF/PSF and the Rust table; coverage
  report; metrics linter; collision and seam tests; confusables matrix;
  similarity scan against other fonts; reproducible output; a specimen page
  that shows every glyph at 1x to 6x and in running text and code.
- [ ] [L] Font Browser, the macOS tool that shows every aspect of the font
  (`docs/FONT-BROWSER.md`, modelled on r3i6nos's IO Checker): the skeleton
  and the Glyphs, Metrics, Formats and Tables pages with the build (above),
  `scripts/build-font-browser.sh`, the report in the device-report grammar and
  a headless `--report`. Untested until built and run on the Mac.
- [ ] [M] Font Browser pages that follow the glyphs: Confusables, Seams, Text
  and Scales with Phase 1; Coverage, Provenance and Similarity as their
  checks land; Game glyphs with the Plane 15 item. Each page is `SKIP` until
  its data exists and a person has looked.
- [ ] [L] Phase 1: ASCII, Latin-1 and Latin Extended-A, with the
  confusables solved first (digits, `Il1|`, `O0`, quotes, brackets),
  then box drawing, blocks, braille and the geometric shapes the UI uses.
  This is enough to replace the interim font in BitArmy.
- [ ] [M] The UI and status glyphs BitArmy's theme uses (selection and
  page marks, bars, spinner frames, battery and Wi-Fi, check and cross,
  the disabled-key look) under R3i6nos Mono's names, each with a word
  alternative so no state is shown by a picture alone.
- [ ] [L] Legibility testing with people: low-vision readers and a
  dyslexic reader at 1x and each integer scale on a Retina and a non-Retina
  screen, on an iPhone and an iPad; fix what they find. Untested until done.
- [ ] [L] Phase 2: complete Greek and Cyrillic, WGL4 and CP437 coverage by
  code point, Latin Extended-B, IPA, Vietnamese, typographic punctuation,
  currency and math; the Powerline and file-tree private-use glyphs.
- [ ] [M] Symbols for Legacy Computing, sextants, octants (Unicode 16, the
  best existing pixel source for portraits; confirm code points in the
  coverage report) and the eighths, the remaining arrows and technical
  symbols.
- [ ] [L] Game glyphs for R36S Rogue in Plane 15, after Phase 1 and the
  legacy set (unblocked: layout approved): the 325 single-cell glyph IDs
  (terrain, walls, landmarks, actors, items, effects, status marks), then
  the 24 square (16 x 16) and 16 large square (32 x 32) tiles as fragment
  glyphs under the seam test,
  each with a single-cell fallback; drawn clean-room from the names only.
  Themes, colours, simulation and architecture stay in the game's repo.
- [ ] [M] Portrait gap analysis: an original true-colour corpus of 64 x 64
  portraits, the
  fitter (existing glyphs first) and the gain ranking of what is missing
  (blocked on Phase 1 and the legacy set).
- [ ] [XL] Portrait supplementary glyphs, about 420-610 in seven families
  (contours, tone, eyes and brows, nose and cheek, mouth and chin, hair and
  ears, accessories), drawn clean-room as layers and emitted as products,
  highest gain first, with `portrait-glyphs.json` (blocked on the gap
  analysis and the Seams and edge-profile checks).
- [ ] [M] Font Browser Portrait page: the corpus fitted with existing and
  supplementary glyphs colour-coded, the residual map and the Builder's
  compatibility matrix, plus the Colour page (24-bit pairs, contrast, seams,
  quantised views) with the Font Browser pages.
- [ ] [L] Phase 3: Hebrew and pre-composed combining marks.
- [ ] [XL] Phase 4: double-width kana and Hangul; then Han as far as is
  sensible. Arabic and Indic scripts stay out of scope.
- [ ] [M] Replace the interim font in BitArmy and drop it; update
  `docs/IOS-THEME.md`, the About credits and the licence check; close A-007's
  font half.
- [ ] [M] Adopt it as the default shipped font in every ansiapps app and
  every r3i6nos (r36s) app, replacing R3i6nos Mono's CC BY-SA 256 (decided
  2026-11-25; their generated tables are adaptations of the VGA font, which a
  clean-room font ends). Per app: bundle, licence and About credits, drop the
  old font. Blocked on Phase 1 and the legacy set (and BitArmy's item above).

## Done

- [x] Decided the font is the default shipped font for all ansiapps and
  r3i6nos (r36s) apps (2026-11-25).
- [x] Decided where it lives: this repository, `~/Coding/ansiapps-mono-font`
  (2026-11-25).
- [x] Approved the Plane 15 block layout for R36S Rogue's glyphs, tile sizes
  and clean-room rules in `docs/making-r36s-rogue.md` (2026-11-25).
- [x] Approved the portrait glyph set: Plane 15 blocks U+F0A00 to U+F10FF,
  stylised proportions (eyes in row 1), one glyph plus foreground and
  background palette colours per cell, no photo conversion, Text style
  allowed; the maker works as a layered part picker
  (`docs/PORTRAIT-GLYPHS.md`, 2026-11-25).
