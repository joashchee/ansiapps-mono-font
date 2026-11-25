# UI and status glyphs (draft)

Under the R3i6nos Mono registry names (`data/registry-names.json`, 74 names, names
only) at their Plane 16 code points, so apps can swap fonts without code changes.
Drawn in `tools/lib/ui.mjs`; the word for each, so no state is shown by a picture
alone, is in `data/ui-words.json`.

Drawn (72): `ui.pill.*`, `ui.bar.*` (including `ui.bar.m.0-10`), `ui.spinner.0-7`,
`ui.chevron.*`, `ui.grip`, `ui.badge.*`, `ui.check.mixed`, `ui.radio.*`,
`ui.scroll.*`, `sys.bat.0-4` and `charge`, `sys.wifi.0-3`, `sys.vol.0-3`, `sys.mute`,
`sys.lock`, `sys.unlock`, `sys.clock`, `sys.headphones`, and `code.ok`, `error`, `warn`,
`info`, `add`, `del`, `fold.open`, `fold.closed`, `cursor`.

## Names the apps call (2026-11-25)

A read of r3i6nos's apps and tools finds **138 registry names** called literally; 42 were already drawn and **96 are not**. They are drawn in
batches, each approved before the next (`src/registry/used.cells`, `tools/lib/registryused.mjs`, source `registry:used`; one-cell glyphs are 8 x 16,
two-cell glyphs 16 x 16 split into the registry's code point and the next, the right half named `<name>.cell2`).

- **Batch 1, approved by the maintainer 2026-11-25:** the 17 file-type icons (`icon.file` and `.archive .code .data .disk .doc .exec .folder .folder.open .font .image .link
  .midi .music .text .tracker .video`, two cells each) and the 6 thin frame cells (`ui.frame.thin.h`, `.v`, `.round.tl .tr .bl .br`). Pictograms: a page with a
  folded corner and a mark inside (lines, a heading, braces, a mountain, a note, a ring of pins, columns, stacked discs, a play triangle, an A, an arrow), and
  a box, a disc, a window with a prompt, a folder shut and open. `build/registry-batch1.png` (`node tools/preview.mjs`).
- **Batch 2, approved by the maintainer 2026-11-25:** the 18 gamepad caps, two cells each: the round buttons `pad.btn.cir.on`, `cro.off`, `squ.on`, `tri.off` (a ring, outline when off and filled
  with the symbol cut out when on), `pad.pill.sel/sta/fn` off and on (a pill with a bar mark, a triangle or "Fn"), `pad.shoulder.l1/r1` off and on (a slanted cap with the
  letter and a 1), `pad.dpad.up` (a cross with the up arm lit), `pad.stick.0.0` and `pad.stick.press`, `pad.trig.l.4` (a bar filled to half). The letters on the shoulder
  caps are the drawn ones; a face button's own label is not in the glyph. `build/registry-batch2.png`.
- **Piano keys, added to batch 2 at the maintainer's direction:** `piano.bk.off` is the plain keys (two white keys with a black key between, drawn solid, no mark) and
  `piano.bk.on` is the same with a dot cut out of the black key, so the on state is only a dot. Two cells each.
- **Batch 3, approved by the maintainer 2026-11-25 (UI and system):** `sys.usb`, `sys.dc`, `sys.card`, `sys.pad` (a USB trident, a barrel plug, a solid card with a cut corner, a label window and contact slots, a solid controller with a d-pad, two buttons and handles; redrawn after the maintainer found the first versions weak: they are one cell by the registry, since the next names sit at the next code points, so they use the full 8 x 13 pixels instead), the slider `ui.slider.track`, `.end.l`, `.end.r` and `ui.vslider.track` (lines to the cell edges, so they join), `code.bp.on` (a disc),
  `ui.switch.off/on/dis` (two cells: an outline pill with the knob at the left, a filled pill with the knob cut out at the right, a dotted pill) and **all 16 `ui.wait` frames**
  (`hourglass.0-7`: the sand drains over 0 to 5, 6 is spent, 7 is turned on its side; `orbit.0-7`: eight dots with a lead dot and a shrinking tail), two cells each. The apps call
  only frames 0 and 7 and orbit 7 by name, but print the frame by number at run time, so all 16 were drawn. 28 names. `build/registry-batch3.png`.
- **Two-cell versions of the weak art, and the ansiapps names (2026-11-25, the maintainer: ansiapps mono is the default font and the sister apps will refresh to it, not to
  R3i6nos Mono):** a one-cell registry name cannot take a second cell (the next name sits at the next code point), so the two-cell versions are **new names appended in
  our own file**, `data/ansiapps-names.json`, from **U+10FE00** (R3i6nos Mono's registry ends at U+10FD88), append only like the registry: `sys.usb.wide` (a horizontal USB trident),
  `sys.dc.wide` (a barrel plug lying down), `sys.card.wide` (a landscape card with a cut corner, contact slots and a label window) and `sys.pad.wide` (a controller with a d-pad,
  four buttons and two small keys), 16 x 16 each, the left half at the code point and the right at the next (`<name>.cell2`). The one-cell versions stay for apps still on the
  registry. `icon.file.midi` (already two cells) was redrawn as a piano roll (staggered bars) because the ring of pins was unclear. `build/registry-wide.png`.
- **Batch 4, approved by the maintainer 2026-11-25 (music and keys), 36 names:** the staff cells with five lines three pixels apart (rows 2, 5, 8, 11, 14): `staff.blank`, `staff.bar`, `.bar.double`, `.bar.end`,
  `staff.repeat.start/end/both`, the clefs `treble`, `bass`, `alto`, `perc`, the time signatures `3_4`, `4_4`, `6_8`, `common`, `cut`, the rests `whole`, `half`, `quarter`, `eighth`,
  `sixteenth` and `staff.note.q.4` (a quarter note on G4); the marks `mus.mute` (a boxed M), `mus.solo` (a boxed S), `mus.recarm`, `mus.metronome`, `mus.repeat` (two opposing
  arrows), `mus.loop` (a ring with an arrowhead), `mus.shuffle` (crossing arrows) and `mus.slur.up.l/m/r`; `piano.edge`; `mus.wave.sine` and the A key cap raised and pressed
  `key.u0041.up/dn` (two cells each). **The clefs and the rests are weak**: a few pixels each in a cell 8 wide; a two-cell version is the same option as for the sys pictograms. The
  staff and the time signatures read well. `build/registry-batch4.png`.
- **Batch 5, approved by the maintainer 2026-11-25: a second, wide size for music notation and piano keys (the maintainer's expansion, 2026-11-25),** under new ansiapps names in
  `data/ansiapps-names.json` (U+10FE08 and on, append only), each the name of the small one plus `.wide`: the 22 `staff.*` cells, the three `mus.slur.up.*` and `piano.edge`
  in **two cells (16 x 16)**, and `piano.bk.off` and `piano.bk.on` in **four cells (32 x 16)**: 28 names. They are the same pictures drawn with room: the clefs are drawn with
  curves (a treble clef with a loop and a curl, a bass clef with a head and two dots, an alto clef between bars), the time signatures have wider digits, the rests and the note are
  larger, the bars and repeats have thicker and thinner lines and bigger dots, the slurs are one long arc in three parts, the black key is wide with a bigger dot. The staff keeps five
  lines three pixels apart (a cell is 16 tall). Printed together as one string, never split (`.cell2` to `.cell4` name the later cells). `build/registry-batch5.png` and
  `build/registry-piano.png`. Rows of a larger vertical size (two cells tall) are not drawn.
- **Batch 6, approved by the maintainer 2026-11-25: tall blocks, the piano first (2026-11-25).** The `.wide` piano key was too squat for its width, and printing the same cells in more rows cannot make
  the art taller, so a new strategy: a glyph may be a **block of cells two tall** (`cell <name> cells=4 rows=2` in `src/registry/used.cells`). The first row sits at the name's code
  point and the next three, the **second row at the following code points**, named `<name>.row2`, `<name>.row2.cell2` and so on; an app prints two strings, one under the other.
  Drawn: `piano.bk.off.tall` and `piano.bk.on.tall` (four cells wide, 32 x 32: a black key twice as tall as before, 12 pixels wide, with the white keys' divider below it and, when on,
  a 4 x 4 dot cut out of the key) and `piano.edge.tall` (two cells wide, 16 x 32), U+10FE44 on in `data/ansiapps-names.json`. Cells that repeat share a bitmap, which is allowed
  for registry names. The staff would be done the same way if this is approved (lines six pixels apart). `build/registry-tall.png`.
- **Batch 7, approved by the maintainer 2026-11-25: the tall staff (2026-11-25).** The same two-cells-tall blocks as the tall piano (`rows=2`), for the 22 `staff.*` cells and the three slurs: `<name>.tall`
  (16 x 32, two cells wide and two tall; U+10FE5C on in `data/ansiapps-names.json`), the five lines **six pixels apart** (rows 4, 10, 16, 22, 28). Printed as two strings, one above the other. At this
  size the clefs, the time signatures and the rests are drawn properly: a treble clef with a loop round the G line, a curl above and a hook below; a bass clef with a head, a curve, a tail and two
  dots; an alto clef between bars; 6 x 9 time-signature digits; a C and a cut C; a zigzag quarter rest; the eighth and sixteenth rests with dots and a diagonal stem (the weakest); the note a round
  head with a stem; long slurs. 25 names, 100 glyph entries. `build/registry-tall-staff.png`.
- **Left (about 2 names):** `icon.app.hydrolik` and `icon.app.klamansi` (they need a picture of each app), the rest below is not called by name.
- **Not yet drawn** (the old list, for the whole registry): `key.u0041`, music (`staff.*`,
  `mus.*`, `piano.*`), `sys.usb/dc/card/pad`, `ui.slider`, `ui.vslider`, `ui.switch`, `ui.wait.*`, `code.bp.on`, `icon.app.hydrolik/klamansi`.
- The two-cell names are picture pairs that must be printed together; whole families that the apps build at run time (`ui.wait.<kind>.<0-7>`,
  `pad.trig.<l/r>.<0-8>`, the staff notes) are not found by a text search and are not counted.

Not drawn yet: `ui.slider.*`, `ui.vslider.*`, `ui.ring.*`, `ui.switch.*`, the 16
`ui.wait.*` frames (two cells), `ui.frame.thin.*`, the rest of `code.*` and `sys.*`,
and the keys, pads, music and icons of the registry.

Choices the maintainer decides: `ui.bar.m.N` fills `N * 0.8` of the 8 columns with the
part column dithered in fifths (the registry says only 0 to 10); the spinner's lit
place is a 2 x 2 block and the others single dots; `ui.pill.line.*` and `ui.bar.*.empty`
share a picture, as do `ui.pill.solid.m` and `ui.bar.m.10` (the registry names a role,
not a shape; `tools/check.mjs` lists them).
