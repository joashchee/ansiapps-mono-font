# ansiapps-mono-font roadmap

Order is the order to do them in. Effort: **S** an hour or less, **M** a
few hours to a day, **L** several days, **XL** a week or more. Moved here
from BitArmy's roadmap (section 3b) on 2026-11-25. `docs/DESIGN-BRIEF.md`
has the principles each item serves.

- [ ] [M] Decide where it lives (own repo, `bitarmy-font/`, or shared with
  r3i6nos), its working name and reserved font name, and the licence
  split; write the design brief with the metrics (ascent, descent, cap
  and x-heights, stem, side bearings, accent room, the reserved top and
  bottom rows) and the legibility goals above, for the maintainer to
  approve.
- [ ] [L] The build and the checks, before any glyph: pixel source format,
  generator to OpenType, WOFF2, PCF/BDF/PSF and the Rust table; coverage
  report; metrics linter; collision and seam tests; confusables matrix;
  similarity scan against other fonts; reproducible output; a specimen page
  that shows every glyph at 1x to 6x and in running text and code.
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
- [ ] [M] Symbols for Legacy Computing, sextants and the eighths, the
  remaining arrows and technical symbols.
- [ ] [L] Phase 3: Hebrew and pre-composed combining marks.
- [ ] [XL] Phase 4: double-width kana and Hangul; then Han as far as is
  sensible. Arabic and Indic scripts stay out of scope.
- [ ] [M] Replace the interim font in BitArmy and drop it; update
  `docs/IOS-THEME.md`, the About credits and the licence check; close A-007's
  font half.
- [ ] [S] Offer it to r3i6nos and MyAiTwin as the replacement for R3i6nos
  Mono's CC BY-SA 256 (the maintainer's call; their generated tables are
  adaptations of the VGA font, which a clean-room font would end).

## Done

- [x] Decided where it lives: this repository, `~/Coding/ansiapps-mono-font`
  (2026-11-25).
