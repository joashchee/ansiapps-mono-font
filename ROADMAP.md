# ansiapps-mono-font roadmap

Order is the order to do them in. Effort: **S** an hour or less, **M** a
few hours to a day, **L** several days, **XL** a week or more. Moved here
from BitArmy's roadmap (section 3b) on 2026-11-25. Docs and README refreshed 2026-11-26 (5,100 glyphs, 84 PASS 0 FAIL 10 SKIP, 37 tests). Every glyph batch approved 2026-12-03 (86 PASS 0 FAIL 8 SKIP, 37 tests). v0.2.0 and v0.2.1 checkpoints 2026-12-07; v0.3.0 (code page 437 for DOS) 2026-12-11. `docs/DESIGN-BRIEF.md`
has the principles each item serves.

- [ ] [S] Look at the approved metrics in the Font Browser and the specimen, then say
  they are final or what to change (`docs/METRICS.md`). The metrics were approved for
  visual inspection and the name `ANSIapps Mono` was confirmed,
  both 2026-11-25; the descender stays 2 rows unless the look says otherwise.
- [x] The build and the checks, before any glyph (2026-11-25, `docs/BUILD.md`): pixel
  source, generator to TrueType, WOFF, WOFF2 (Node's brotli), BDF, PCF (BMP only),
  PSF, the Rust table and JSON; coverage report, metrics linter, collision and seam
  tests, confusables matrix (minimum 4 px), similarity scan tool, reproducible output
  (a test), specimen page. 8 tests pass. Not yet: the WGL4 list, a run of the
  similarity scan, the specimen opened in a browser (all below).
- [ ] [S] Run the similarity scan (`node tools/similarity.mjs <other 8 x 16 .bdf>`) on
  the Mac and record each flagged glyph's review in
  `provenance/similarity-reviews.json`. Waits on the maintainer: the scan reads other
  fonts, which Claude does not open.
- [x] WGL4 list in `data/wgl4.json` and its coverage line in the report (2026-11-25). Written from
  memory: it totals 654 code points against the published 652, so two entries are wrong.
- [x] Checked `data/wgl4.json` against Microsoft's published tables (2026-11-25, through the fetch
  tool): four Cyrillic letters with grave (U+0400, U+040D, U+0450, U+045D) were missing and U+FFFD
  was extra; the list is now 655 entries. Microsoft states no total, and lists U+F001 and U+F002
  only as a legacy footnote (since 2026-12-07 they hold code page 437 bytes 1 and 2, the smiley faces, as ansiapps-dos asked; fi and fl stay at U+FB01, U+FB02). WGL4 coverage 653 of 655 (missing `Ǻ ǻ`).
- [ ] [S] Open `fonts/specimen.html` in Safari and Firefox and look at the
  WOFF2 text blocks beside the canvas grid. Waits on the maintainer. **Chrome done 2026-12-11**
  (Chrome 158, macOS, 2x screen): WOFF2 and WOFF load, text, code and box blocks look right, and
  5,098 of 5,099 glyphs drawn by Chrome at 16 px match the source pixels (the other is the soft
  hyphen U+00AD, which browsers do not draw by design). ansiapps-ui asked for this.
- [x] Font Browser skeleton, the Glyphs, Metrics, Formats and Tables pages, the report in
  the device-report grammar, a headless `--report` and `scripts/build-font-browser.sh`
  (2026-11-25, `docs/FONT-BROWSER.md`). The headless report was run in a sandbox:
  CoreText read the TrueType, WOFF and WOFF2 and every glyph matched the source.
- [ ] [S] Run the Font Browser window on the Mac (`scripts/build-font-browser.sh`, then
  open the app): the window was rewritten 2026-11-25 to the r3i6nos theme and mapping and has not been run (its old Glyphs page had been confirmed): every page, the menus, the keys and Command-R are untested, and the Seams picture page is a placeholder and the Game glyphs page is the glyph grid over Plane 15 (Seams are checked by `tools/check.mjs`).
- [ ] [L] R36S port of the Font Browser (`docs/FONT-BROWSER.md`, "The R36S port"): a native C
  app on r3i6nos's theme, input map, main menu and Keymap showing the same pages from the font's
  JSON and the Mac's report; needs a compact glyph table from the build and a unit to try it on.
  Untested until run on a unit.
- [ ] [M] Font Browser pages that follow the glyphs: a person looks at Confusables, Text,
  Scales and Colour (drawn, `SKIP` until looked at); the Seams picture page; Game glyphs
  with the Plane 15 item; Portrait with the portrait items. Waits on the maintainer.
- [ ] [M] Phase 1, drafted and **approved 2026-11-25** (`provenance/LOG.md`, all ten batches): ASCII, Latin-1 (96 of 96), Latin Extended-A (128 of 128), Box Drawing 128 of 128, Blocks
  32 of 32, Braille 256 of 256 and 13 Geometric Shapes; the confusables were drawn first.
  Letters were redrawn 6 wide for more space between them (2026-11-25; look at Text and Scales). Left: the missing Latin letters (side marks for
  tall letters), the rest of the geometric shapes the UI uses, and fixes from looking.
- [ ] [M] Registry coverage for adoption (the font is to replace R3i6nos Mono completely): **drafted 2026-11-25, all approved by 2026-12-03, all 884 of R3i6nos Mono's registry names now have a glyph** (the check
  `R3i6nos Mono registry by code point` is 884/884, and the 141 ansiapps additions 141/141). 183 were hand-drawn and approved (batches 1 to 7 of the names the apps call, `docs/UI-GLYPHS.md`);
  the other 701 are drawn by code and were **approved 2026-12-03** (`provenance/LOG.md`, batches R1 to R6, source `registry:rest`; `tools/lib/registryrest.mjs`, `tools/lib/rg/`): the gamepad
  (all 81 face buttons in one cell and 77 more as two-cell `.wide` names from U+10FEC0, shoulders, pills, triggers, d-pad, stick), 264 keycaps, the UI thumbs, rings and frame joins,
  the staff (notes, time signatures), music marks, knobs, waves, curves, piano cells, 23 `code.*`, 5 `sys.*`, 32 `icon.sys.*`, 19 `icon.app.*` and `icon.file.audio`. Names only, never shapes (rule one).
  Two approved things changed: the four hand-drawn two-cell face buttons were renamed `.wide` (a one-cell registry name cannot take a second cell), and `staff.note.q.4` was redrawn to match
  the other 38 notes. Left: hand-redraw whatever looks wrong in use (weakest: the clefs, rests and notes on the staff, `icon.app.*`, the tiny `pad.btn`
  caps in one cell, the eyes on `key.show` and `key.hide`, `mus.segno`); the apps are not yet switched to this font (r3i6nos's `theme/font`); the registry's own
  semantics (which digit of `piano.*.<bits>` is which key, what `staff.note` position 0 to 12 means) were inferred from the names and are untested against the apps. The one-size marks (`mus.*`) have no wide or tall size.
- [ ] [M] The 519 code points R3i6nos Mono had (`docs/MISSING-519.md`): **all drawn 2026-11-26, approved 2026-12-03**. Left: hand-redraw what looks wrong in use (weak: circled numbers, `↺ ↻`, sun, cloud, gear, clefs, rests); r3i6nos's `docs/ANSIAPPS-MONO-FONT.md` still lists them as missing and the 10 x 20 files as not made (its own repository).
- [x] U+F001 and U+F002 are code page 437 bytes 1 and 2 (the smiley faces), like the rest of U+F000 + byte, not the fi and fl ligatures (asked by ansiapps-dos; fixed 2026-12-07, `test/rawcp437.test.mjs` checks all 256 bytes).
- [x] ANSIapps CP437 as an output of this font (asked by ansiapps-dos; 2026-12-11, `docs/CP437.md`): `node tools/buildcp437.mjs` writes `fonts/cp437/` (`.F16`, `.PSF`, `.BDF`, licence). `c/dos/font` took its shapes from this font only, and the new `.F16` and `.PSF` match its files byte for byte. ansiapps-packages switching to them is its own sessions' work.
- [x] A 10 x 20 code page 437 set for DOS (asked by NTT Tracker; 2026-12-11, `docs/CP437.md`): `fonts/cp437/ANSICP437.F20`, with PSF and BDF. Looked at as a sheet, untested in a DOS program; the shades show slightly uneven columns. Using it in ansiapps-packages `c/dos/gfx` is theirs.
- [ ] [M] 10 x 20 size for r3i6nos's theme (`docs/SIZE-10X20.md`): **drafted 2026-11-25, approved 2026-12-03** (`fonts/10x20/`: theme header, BDF, JSON, plus TrueType, WOFF, WOFF2, PSF and Rust table added 2026-11-26; 8 tests). Left: hand-redraw glyphs that look wrong (Text, accented letters, Plane 15/16, `node tools/preview20.mjs`); swap it into r3i6nos's `theme/font` and run on a unit (untested); the TrueType, PSF and Rust files loaded by a real engine (untested; only read back by our own reader); the confusables and metrics checks at 10 x 20.
- [ ] [M] The UI and status glyphs (`docs/UI-GLYPHS.md`): 72 drafted under the registry's
  names with a word for each (`data/ui-words.json`); left are sliders, rings, switches,
  the rest of the `code.*` and `sys.*` names, rings and the unnamed families (sliders, switches, wait frames and thin frames are drawn and approved: see the 138 called names above).
- [ ] [L] Legibility testing with people: low-vision readers and a dyslexic reader at 1x and each integer scale on a Retina and a non-Retina
  screen, on an iPhone and an iPad; fix what they find. Untested until done. Waits on
  people and on the maintainer's approval of Phase 1.
- [ ] [L] Phase 2, started: CP437 by code point is complete (255 of 255, the pictures
  and Greek and math letters it uses) and the Powerline separators U+E0B0-E0B7 are drawn.
  Also drafted 2026-11-25: Cyrillic U+0400-045F and `Ґ ґ`, Greek tonos and
  dialytika letters and the missing capitals and lower case, the Latin gaps (`ĳ Ĳ ŀ Ŀ ŉ ſ`, tall
  letters with marks, `ģ`), spacing modifiers, typographic punctuation, `€ ℅ ℓ № ™ ℮`, eighths,
  `fi fl`. WGL4 is 652 of 654 (missing `Ǻ ǻ`, which need three stacked marks). Phase 2 batch 1 (2026-11-25, approved): 2,031 glyphs now; single-mark accents across Latin Extended-B, Latin Extended Additional and Cyrillic U+0400-04FF, tailed and barred Cyrillic letters, turned and mirrored IPA letters. Left: Cyrillic
  historic letters and the ones with two marks, Greek Extended, the rest of Latin Extended-B and IPA, Vietnamese with two marks (357 compositions are not made), the rest of currency, math and
  arrows (41 more drafted 2026-11-25: diagonal and double arrows, set and logic signs, rupee, ruble, won, Powerline U+E0A0-E0A2; approved 2026-11-25), file-tree glyphs, and a look at the new letters (Љ Њ ℓ ſ ľ ť ℅ № ‰ are the roughest).
- [ ] [S] Symbols for Legacy Computing: sextants (60 of 60) and one-eighth bars (12) are approved;
  **octants U+1CD00-1CDE5 (230 of 230) approved 2026-11-25** (names in
  `data/octant-names.json`, read from the Unicode names list through a summarising fetch and checked
  for order and for the 25 patterns Unicode encodes elsewhere; compare with the chart when to hand).
  Left: the rest of the eighths, the remaining arrows and technical symbols.
- [ ] [M] Game glyphs for R36S Rogue in Plane 15 (2026-11-25: **every glyph drawn**: the 325
  single-cell IDs are approved, and the tile block U+F0900-F09D7 is approved:
  24 square tiles as L and R fragments, 16 large tiles as eight fragments each, and 40
  single-cell fallbacks reduced from the pictures). Left: look at the tiles in the Font Browser
  (the large ones are 16 x 16 sprites doubled, so chunky; redraw any at true 32 x 32 that read
  badly), the seam picture page, and fixes from looking. Drawn clean-room from the names only.
  Themes, colours, simulation and architecture stay in the game's repo.
- [x] Portrait gap analysis, first run (2026-11-25, `docs/PORTRAIT-GAP-ANALYSIS.md`, `npm run portrait`):
  a synthetic corpus of 120 original 64 x 64 portraits, the fitter (closed-form colours, existing
  glyphs first) and the gain ranking with a held-out check. Existing glyphs reach 69.6% of cells
  within tolerance; 11.5% of cells are colour gaps no glyph fixes (the eyes above all); about 100
  chosen shapes fix a bit over half of the reachable shape gaps on unseen portraits, about 200 two
  thirds. The corpus is the generator's, not a person's, so the ranking is provisional.
- [x] Eyes are ink-only (decided by the maintainer 2026-11-25): a dark lid line and pupil on the
  skin, no white and no iris colour. The generated corpus follows it.
- [x] Hand-drawn portrait corpus, first 12 (2026-11-25, `portrait/hand/`, drawn by Claude pixel by
  pixel) and the second run of the analysis with `portrait/visual-check.png` to look at. Result:
  the rankings learned on the generated corpus fix only 10% of the hand-drawn shape gaps, so
  nothing is to be drawn from them; twelve portraits sharing one skeleton are too few to rank.
- [x] More hand-drawn portraits (2026-11-25): 25 now, 13 of them drawn with different layouts on purpose;
  third run done, with the plan's own vocabulary (1,219 geometric candidates) tested beside masks
  learned from the corpora. Result: nothing chosen on one corpus carries to another, and no set of 100 to
  300 glyphs, learned or systematic, fixes more than about a quarter of the hand-drawn shape gaps on unseen
  portraits (about 5 points of cells within tolerance for 100 glyphs).
- [x] Decided: the Builder makes portraits (2026-11-25). The part list is proposed in
  `docs/PORTRAIT-PARTS.md`: about 215 glyphs in eight families, from 120 drawn layers, sized from what the
  hand-drawn portraits ask for of each slot.
- [x] Builder part list and edge-profile classes approved by the maintainer (2026-11-25, `docs/PORTRAIT-PARTS.md`).
- [x] The edge-profile and Seams checks for the portrait parts (2026-11-25, `docs/PORTRAIT-PARTS.md`, "The edge-profile checks"):
  edge classes, partner and smooth-join checks against the 8 x 4 grid, mirror check, the sidecar `fonts/portrait-glyphs.json`,
  a `portrait parts` section in `tools/check.mjs` and 5 tests on synthetic parts. Untested on real parts; the Font Browser
  Portrait page (compatibility matrix) is not built.
- [x] Eyes and brows approved by the maintainer (2026-11-25): 13 layers, 40 products, 80 glyphs with mirrors, ink-only, U+F0C00-F0C4F
  (`portrait/eyes-sheet.png`, `portrait/eyes-in-context.png`). He noted that the parts also work one row lower (`portrait/eyes-low-context.png`).
- [ ] [M] The low-eyes layout (approved by the maintainer 2026-11-25; not yet built) (`docs/PORTRAIT-PARTS.md`, "A lower row of eyes"): a second grid with hair and headgear in rows 0 and 1,
  eyes in row 2, and a combined nose-and-mouth tile in row 3 (a new family); tall hair parts for rows 0 and 1. Part-list change for the maintainer to approve first.
- [x] Nose tiles and bridge cells approved by the maintainer (2026-11-25): 8 noses, 5 bridges, 26 glyphs, U+F0D00-F0D4B.
- [x] Mouth tiles approved by the maintainer (2026-11-25): 14 mouths, 28 glyphs, U+F0E00-F0E1B. He found them low in the face.
- [x] Tested moving the mouth up into the nose's cell (2026-11-25, `portrait/mouth-up-test.png`): better proportions, row 3 freed for chin, neck and collar.
- [x] Decided by the maintainer (2026-11-25): the **high-mouth layout** is adopted ("mouth up looks so much better"): nose and mouth
  together in row 2, row 3 for chin, neck and collar (`docs/PORTRAIT-PARTS.md`, "The chin under the mouth: tested").
- [x] Nose-and-mouth family approved by the maintainer (2026-11-25): 4 noses x 7 mouths, 56 glyphs, U+F0E40-F0E77, two grids in `data/portrait-slots.json`.
- [x] Chin family approved by the maintainer (2026-11-25): 7 chin lines, 14 glyphs, U+F0E80-F0E8D, in a soft skin-shade ink ("much better" than the dark line colour).
- [x] Jaw contours approved by the maintainer (2026-11-25): 12 forms, 48 glyphs, U+F0A00-F0A2F. His caveat: a jaw broader than the cheeks above looks
  awkward. Done: the taper rule (a jaw may not be broader than the part above it), tested on synthetic parts (`docs/PORTRAIT-PARTS.md`,
  "Face width"); it applies once the cheeks are parts.
- [x] Cheeks approved by the maintainer (2026-11-25): 6 outer face edges and 7 inner cheek marks, 26 named parts, 21 new glyphs, U+F0D80-F0D94; five edges are aliases of block elements.
- [x] Sides approved "for now" by the maintainer (2026-11-25): four ears (simple, small and big as curves with a lobe, pointed kept), shoulder wedges dropped; 16 side glyphs, 12 cheek edges with an ear attachment.
- [x] Hair extension tested (2026-11-25, `portrait/hair-extension-test.png`): it works with the parts that exist, but the maintainer found it "weird", so hair hanging beside the face is not pursued.
- [x] Hair tops looked at by the maintainer (2026-11-25): "looks ok"; hair may be wider than the brow (overhang limit raised to 12). 8 styles, 54 named parts, about 46 new glyphs.
- [x] Hair beside the face approved (2026-11-25, "generally much better with more hair styling"); ears dropped except the elf's pointed ear, the sides given to hair styles instead.
- [x] Seven hanging-hair forms and the hair colour rule approved by the maintainer (2026-11-25): bob, long, wave, straight, curly, puff, flip; hair must differ from the skin by a Lab delta E of 20.
- [x] Lips and makeup approved by the maintainer (2026-11-25): five fuller lips, four larger eyes, red and rose lip colours ("the colour on the lips definitely helps a lot"). The lip colour also colouring the nose line is handled by option 1: keep the cell as it is and recommend muted inks.
- [x] More lash and brow forms approved by the maintainer (2026-11-25): four lash eyes (lashlong, lashbottom, flutter, dolly) and five brows (soft, bushy, sad, short, none); 16 eyes x 10 brows = 160 products, 100 new at U+F1200.
- [x] Ponytail or tied hair at the side tried and dropped (2026-11-25): two forms drawn, the maintainer could not see the difference from the existing hanging hair, so no glyphs were spent on them. Colour does the work (red lips against dark ones read as feminine), so prefer colour rules over near-duplicate shapes.
- [ ] [M] Still to make less masculine and more varied: earrings (a third colour: accessories parts); a fringe wants the low-eyes layout.
- [ ] [M] More headgear and the low-eyes layout's rows 0 and 1 (tall hats, helms, an afro, hair that reaches row 1); the hair tops were approved ("ok", 2026-11-25), so this waits only on the low-eyes layout decision above.
- [x] The maintainer looked at `portrait/visual-check.png` (2026-11-25): the hand-drawn and generated
  portraits (left) are far better than the same portraits drawn with the existing glyphs (right), and
  approved them as the targets. The gap between left and right is what the supplementary glyphs and the
  eye, nose and mouth design have to close.
- [ ] [XL] Portrait supplementary glyphs, in seven families (Builder decided; about 215 glyphs proposed in `docs/PORTRAIT-PARTS.md`, Eyes and brows layers first; the part list and edge-profile checks are approved and built, about 440 of the glyphs are drawn and approved: eyes and brows, nose and mouth, chin, jaw, cheeks, sides, hair tops, hanging hair, lips; left: the low-eyes layout, headgear, accessories)
  (contours, tone, eyes and brows, nose and cheek, mouth and chin, hair and
  ears, accessories), drawn clean-room as layers and emitted as products,
  highest gain first, with `portrait-glyphs.json` (the sidecar exists; the gap
  analysis and the checks are done).
- [x] Font Browser Portrait page (2026-11-25, `docs/FONT-BROWSER.md`, "The Portrait page"): a builder (a slot per part family, colours, random, save a PNG), live join conflicts and the hair colour rule, and a `Portrait joins` page with the compatibility matrix; a `portrait` section in the report (default, 300 random recipes and every step have no conflict). Headless-tested; the window is untested.
- [ ] [S] Run the Portrait page in the Font Browser window on the Mac and build faces (`scripts/build-font-browser.sh`): say what is awkward to use or look at. Waits on the maintainer.
- [ ] [L] Phase 3: Hebrew and pre-composed combining marks.
- [ ] [XL] Phase 4: double-width kana and Hangul; then Han as far as is
  sensible. Arabic and Indic scripts stay out of scope.
- [ ] [M] Replace the interim font in BitArmy and drop it; update
  `docs/IOS-THEME.md`, the About credits and the licence check; close A-007's
  font half (blocked on the maintainer approving Phase 1; the Rust table
  `fonts/ansiapps_mono.rs` is ready to drop in).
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
