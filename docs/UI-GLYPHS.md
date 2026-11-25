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

- **Batch 1, pending approval:** the 17 file-type icons (`icon.file` and `.archive .code .data .disk .doc .exec .folder .folder.open .font .image .link
  .midi .music .text .tracker .video`, two cells each) and the 6 thin frame cells (`ui.frame.thin.h`, `.v`, `.round.tl .tr .bl .br`). Pictograms: a page with a
  folded corner and a mark inside (lines, a heading, braces, a mountain, a note, a ring of pins, columns, stacked discs, a play triangle, an A, an arrow), and
  a box, a disc, a window with a prompt, a folder shut and open. `build/registry-batch1.png` (`node tools/preview.mjs`).
- **Batch 2, pending approval:** the 18 gamepad caps, two cells each: the round buttons `pad.btn.cir.on`, `cro.off`, `squ.on`, `tri.off` (a ring, outline when off and filled
  with the symbol cut out when on), `pad.pill.sel/sta/fn` off and on (a pill with a bar mark, a triangle or "Fn"), `pad.shoulder.l1/r1` off and on (a slanted cap with the
  letter and a 1), `pad.dpad.up` (a cross with the up arm lit), `pad.stick.0.0` and `pad.stick.press`, `pad.trig.l.4` (a bar filled to half). The letters on the shoulder
  caps are the drawn ones; a face button's own label is not in the glyph. `build/registry-batch2.png`.
- **Piano keys, added to batch 2 at the maintainer's direction:** `piano.bk.off` is the plain keys (two white keys with a black key between, drawn solid, no mark) and
  `piano.bk.on` is the same with a dot cut out of the black key, so the on state is only a dot. Two cells each.
- **Batch 3, pending approval (UI and system):** `sys.usb`, `sys.dc`, `sys.card`, `sys.pad` (a USB trident, a barrel plug, a solid card with a cut corner, a label window and contact slots, a solid controller with a d-pad, two buttons and handles; redrawn after the maintainer found the first versions weak: they are one cell by the registry, since the next names sit at the next code points, so they use the full 8 x 13 pixels instead), the slider `ui.slider.track`, `.end.l`, `.end.r` and `ui.vslider.track` (lines to the cell edges, so they join), `code.bp.on` (a disc),
  `ui.switch.off/on/dis` (two cells: an outline pill with the knob at the left, a filled pill with the knob cut out at the right, a dotted pill) and **all 16 `ui.wait` frames**
  (`hourglass.0-7`: the sand drains over 0 to 5, 6 is spent, 7 is turned on its side; `orbit.0-7`: eight dots with a lead dot and a shrinking tail), two cells each. The apps call
  only frames 0 and 7 and orbit 7 by name, but print the frame by number at run time, so all 16 were drawn. 28 names. `build/registry-batch3.png`.
- **Two-cell versions of the weak art, and the ansiapps names (2026-11-25, the maintainer: ansiapps mono is the default font and the sister apps will refresh to it, not to
  R3i6nos Mono):** a one-cell registry name cannot take a second cell (the next name sits at the next code point), so the two-cell versions are **new names appended in
  our own file**, `data/ansiapps-names.json`, from **U+10FE00** (R3i6nos Mono's registry ends at U+10FD88), append only like the registry: `sys.usb.wide` (a horizontal USB trident),
  `sys.dc.wide` (a barrel plug lying down), `sys.card.wide` (a landscape card with a cut corner, contact slots and a label window) and `sys.pad.wide` (a controller with a d-pad,
  four buttons and two small keys), 16 x 16 each, the left half at the code point and the right at the next (`<name>.cell2`). The one-cell versions stay for apps still on the
  registry. `icon.file.midi` (already two cells) was redrawn as a piano roll (staggered bars) because the ring of pins was unclear. `build/registry-wide.png`.
- **Left (about 38 names):** `key.u0041`, music (`staff.*`,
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
