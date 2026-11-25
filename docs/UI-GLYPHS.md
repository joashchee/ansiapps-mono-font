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

Not drawn yet: `ui.slider.*`, `ui.vslider.*`, `ui.ring.*`, `ui.switch.*`, the 16
`ui.wait.*` frames (two cells), `ui.frame.thin.*`, the rest of `code.*` and `sys.*`,
and the keys, pads, music and icons of the registry.

Choices the maintainer decides: `ui.bar.m.N` fills `N * 0.8` of the 8 columns with the
part column dithered in fifths (the registry says only 0 to 10); the spinner's lit
place is a 2 x 2 block and the others single dots; `ui.pill.line.*` and `ui.bar.*.empty`
share a picture, as do `ui.pill.solid.m` and `ui.bar.m.10` (the registry names a role,
not a shape; `tools/check.mjs` lists them).
