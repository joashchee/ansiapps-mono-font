# Font Browser

A macOS tool, built and run on the maintainer's Mac, to **look at every
aspect of the ANSIapps mono font** and say what was and was not looked at.
It is the font's counterpart of r3i6nos's **IO Checker**
(`~/Coding/r3i6nos/docs/IO-CHECKER.md`, `apps/io-checker-native/`), and
borrows its method:

- **Pages, one question each,** chosen from a list, with the finding beside
  each page's name (IO Checker's list of checks).
- **Each stack answers for itself.** IO Checker is built three ways because
  a tone heard in one and not the other points at the stack. The font ships
  in several formats, so the Font Browser draws each glyph from **every
  output** (pixel source, OpenType through CoreText, WOFF2, BDF/PCF/PSF, the
  Rust table) and compares them; a disagreement points at the converter.
- **A report in the device-report grammar**
  (`~/Coding/r3i6nos/docs/DEVICE-REPORTS.md`): plain ASCII, one fact a line,
  `PASS`, `FAIL`, `INFO` and `SKIP` under `== section ==` headings, a
  summary and `end`. Written by the window and by a headless
  `--report`, so the build and a test can run the checks with nothing shown.
- **Untested is a result.** IO Checker asks "heard or not heard". The
  Browser asks "looked at" for each page that only a person can judge; a page
  not looked at is `SKIP`, never `PASS`. Legibility claims still need real
  readers (roadmap); the Browser never says a glyph is legible.

## What it is

- One macOS app, Swift with AppKit and CoreText, **no packages**, built by
  `scripts/build-font-browser.sh` with `swiftc` (no Xcode project) into
  `build/Font Browser.app` (not committed). Ad hoc signed, for this Mac
  only: it is a maintainer tool, never shipped, so the signing and
  notarization pipeline for ansiapps does not apply. If it is ever shipped,
  that pipeline and the PWA and fast-start rules apply first.
- It reads only this repo's own generated outputs and pixel source. **No
  network, no telemetry, no other fonts' bitmaps.** It never opens VGA,
  R3i6nos Mono or Terminus (`CLAUDE.md` rule one); see the Similarity page
  for the one place a comparison appears.
- Starts with a window and a progress line at once; font loading and the
  format comparison run off the main thread.

## The pages

| Page | The question it answers | Checks (PASS or FAIL) |
|---|---|---|
| **Glyphs** | What does each glyph look like? Every glyph by block, with name and code point, search by either, 1x to 6x, a detail view with the cell's guide rows (reserved top and bottom rows, x-height, cap height, ascender, descender, side bearings) | each glyph is 8 x 16 (or 16 x 16 in the double-width phase); none outside its cell; every glyph has a name |
| **Metrics** | Do the numbers match the brief? The metrics linter's findings over the grid, ink extents by glyph, the rows reached | no ink in rows 0 and 15 except joining glyphs; advance exactly 8; side bearing at least 1 pixel except joiners |
| **Confusables** | Can the pairs be told apart? The matrix of `0 O Q D`, `1 l I |`, `rn m`, `vv w` and the rest, each cell's Hamming distance, at 1x and every integer scale, pairs under the minimum in red | every pair at or above the minimum distance |
| **Seams** | Do joining glyphs join? Every box, block, line, braille and legacy-computing glyph tiled against all eight neighbours, and the successive-lines test (a page of lines that must not fuse) | no seam, gap or doubled pixel; no non-joiner reaches rows 0 or 15 |
| **Text** | Does it read? Running text in several languages, code in several languages, a 80 x 30 terminal screen (the R36S's 640 x 480), a 48 x 25 text-mode screen, a table of the confusables in words and numbers, control pictures and the visible-space option | none (a person looks); `SKIP` until marked looked at |
| **Scales** | Is it crisp everywhere? Integer scales 1 to 6, a non-integer scale (shown as a warning), light, dark and inverse, the window's backing scale (Retina or not) | each scale renders without blur or an uneven pixel |
| **Colour** | Does it hold in true colour? Foreground and background pickers (24-bit), the contrast ratio of the pair, ramps of close colours with the dither glyphs, adjacent cells with different backgrounds at integer and fractional scales (seams), the same page quantised to 256 and 16 colours | glyphs are one-bit masks under any pair (smoothing off); no seam at integer scales; contrast ratio reported, a pair under the readable minimum flagged `INFO` |
| **Formats** | Do all outputs agree? Each glyph drawn from the pixel source, the OpenType through CoreText, the WOFF2, the BDF, PCF and PSF, and the Rust table, pixel for pixel; a difference is drawn in red | zero differing pixels in every pair; metrics and names match |
| **Coverage** | What is there and what is not? By Unicode block and by phase, missing code points listed, WGL4 and CP437 by code point, names against the names registry (names only) | each phase's stated coverage is met; `INFO` for the rest, never a claim |
| **Game glyphs** | The Plane 15 set for R36S Rogue (`docs/making-r36s-rogue.md`): each block, every ID, and each square (16 x 16) and large square (32 x 32) tile assembled from its fragments beside its single-cell fallback | each fragment is in its approved block; every tile has a fallback; fragments pass the Seams checks |
| **Portrait** | Can a face be made from the parts? A page to build one: a slot for each part family (hair top, hair sides, ears, eyes, brows, bridge, nose, mouth, chin, jaw, cheek edge, cheek mark) and for the skin, hair and lip colours and the backdrop, the 64 x 64 portrait drawn at 5x from the font's own glyphs, a live line of how many touching pairs of parts do not join and the hair-against-skin colour difference | every touching pair joins (from the sidecar's join lists); the default and 300 random recipes assemble without a conflict; the hair colour rule holds; every name in a join list is a part |
| **Portrait joins** | How many pairs of parts in neighbouring cells join (the sidecar's compatibility matrix), per neighbouring slot | none (a person looks) |
| **Tables** | Is anything hidden in the file? Every table in the OpenType and WOFF2 with its size, the name table, the licence and the reserved font name | only the expected tables; no scripts, no embedded executables, no hidden data; the OFL text and reserved name present; no ligature or contextual substitution (`GSUB` absent or empty) |
| **Provenance** | Is every batch accounted for? `provenance/LOG.md` against the glyphs, each batch's author, date and approval | every glyph in a batch with an entry and the maintainer's approval |
| **Similarity** | What did the scan flag? Reads the scan's report (pairs and scores) and lists flagged glyphs; the side-by-side picture comes from a local, uncommitted cache written by the maintainer's own scan run, and Claude does not open it | no glyph flagged unreviewed; the review decisions recorded |
| **Report** | Everything above in one file | writes `font-browser-report.txt`: `PASS`, `FAIL`, `INFO`, and `SKIP` for every page not looked at |

Pages arrive with the work that feeds them: Glyphs, Metrics, Formats and
Tables with the build; Confusables, Seams, Text and Scales with Phase 1; Game
glyphs with the Plane 15 item; Coverage, Provenance and Similarity as each
check exists. A page whose data does not exist yet says so and is `SKIP`.

## Screen, theme and input (rewritten 2026-11-25)

The Browser follows r3i6nos, so the Mac app and the R36S port are one design:

- **Screen: the r3i6nos-ansiapps theme** (`~/Coding/r3i6nos/docs/R3I6NOS-ANSIAPPS-THEME.md`). A fixed
  640 x 480 screen of 64 x 24 cells of 10 x 20 (each 8 x 16 glyph of ANSIapps Mono taken to
  10 x 20 by the theme's nearest-neighbour rule), scaled by a whole number and centred in the
  window. Row 0 top bar, rows 1-20 display view, 21 reply, 22 prompt, 23 status. Nothing scrolls:
  a long page turns whole pages (`Page 2/3`). The 16 colour slots keep their roles, and the main
  menu's **Colour theme** lists r3i6nos's 13 bundled themes (`tools/gen-browser-themes.mjs`
  writes `tools/font-browser/Themes.swift` from the theme header, MIT). Text pages show
  PASS, FAIL, INFO and SKIP by colour and by the word. A pixel-drawn page (the glyph grid with
  its 8x detail and guide rows, Confusables, Text, Scales, Colour) paints into the display view.
- **Input: `docs/r3i6nos-mapping.md`, keyboard column.** Pages are the panels: **Fn (T)** next,
  **L1 + Fn (Q held, T)** first, **R1 + Fn (O held, T)** the previous one shown. **L1 + R1 (Q + O,
  or backquote)** opens the main menu: About, Colour theme, Keymap, Device report, Rec demo (not
  built), Quit. **L2 + R2 (E + U, or backslash)** and **Y (J)** open the contextual menu (scale,
  mark looked, report). D-pad W A S D and the arrows move; **R1 held (O)** pages up and down and
  goes home and end. On the glyph pages **A (L)** makes the scale bigger and **X (I)** smaller;
  **Start (H)** marks a drawn page looked at (this replaces the old `L` key, which is A now). On
  Colour, left and right pick the text colour and up and down the background. L3 and R3 answer
  that the app has no virtual mouse or keyboard. **No key quits**: Quit is the main menu's, and the
  app menu has no Command-Q. The Keymap item has the help pages and the test page; remapping is
  not built. Command-R still writes the report.
- `--shot <Page> <out.png> [menu|keymap|theme]` draws a page headlessly to a PNG, to check the
  screen without a window.

## The Portrait page (2026-11-25)

Reads `fonts/portrait-glyphs.json` (every part with its `joins` lists, the layouts and the colour rules) and the font's glyphs; nothing else. A **recipe** is one choice per slot and the colours;
the page puts the parts in the 4 x 8 grid of the high-mouth layout (a sided part on the left, its mirror on the right), colours each cell by its family (hair, skin, line, lip, backdrop; the cheek,
jaw and side cells beside hanging hair take the hair colour), and checks every touching pair of parts against the join lists. **Left and right change the selected slot** and, with
"Only compatible parts" on (the default), skip any option that would make a pair that does not join; **A** is a random portrait, **X** resets, **Y** opens More (randomise, soft random, reset,
compatible only, adjust the hair colour, **Save a PNG** to `build/portrait-N.png` at 64 x 64). The hair colour is moved toward black or white when it is too close to the skin
(`colourRules.hairVsSkin`, CIE Lab delta E 20), unless the adjustment is turned off, and the line under the list says what it is. The page's logic is tested headlessly: the report has a `portrait` section
(`--report`: the default recipe, 300 seeded random recipes and every step through every slot have no conflict; the hair colour rule holds; every name in a join list is a part). `--shot Portrait out.png --seed N`
draws a random portrait to a PNG. Untested in the window by a person.

## The R36S port

A port to the R36S (r3i6nos, 640 x 480, the pad) is planned (`ROADMAP.md`). The screen above is
already its screen, so the port is the same pages in C on r3i6nos's theme (`r3i6nos_ansiapps.h`,
`r3i6nos_input.h`, `r3i6nos_mainmenu.h`, `r3i6nos_keymap.h`) as a native app like the IO Checker:

- It draws the font from `fonts/ansiapps-mono.json` or a compact table made by the build, not
  from CoreText, so it is the **source** and **Rust-table** side of the format comparison; the
  Mac's CoreText, WOFF2 and format checks stay on the Mac and reach the unit as the report file
  `build/font-browser-report.txt`, which the port shows on its text pages.
- The pad is the pad column of the mapping (A, B, X, Y, the D-pad, the right stick, R1 held,
  Fn, L1 + R1, L2 + R2), and the same map as the keys above. Its own Device report and Rec demo
  follow the app rules in r3i6nos's `CLAUDE.md`; the menu's Quit leaves it.
- The window of the Mac app and the port show the same pages, so a finding is a finding on
  either. Nothing of this is built or run on a unit.

## Status (2026-11-26, unchanged since 2026-11-25)

Built: `tools/font-browser/` (Swift, AppKit and CoreText, no packages) and
`scripts/build-font-browser.sh`. **Headless `--report` has been run** (in a sandbox, no
window): CoreText opened the TrueType, WOFF and WOFF2 and drew every glyph pixel for pixel
against the pixel source; BDF, PSF and the Rust table agree. **The window has not been
run by anyone** (a sandbox cannot open an app): the Glyphs, Confusables, Text, Scales and
Colour pages, the sidebar findings, `L` and Command-R are untested. The Seams picture
page and the Game glyphs page are placeholders; Seams are checked by `tools/check.mjs`.

## Roadmap

See `ROADMAP.md`: the Browser's skeleton comes with the build and checks,
and each page with the item that feeds it. Everything here is **untested**
until it has been built and run on the Mac.
