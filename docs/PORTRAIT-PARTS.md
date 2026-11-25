# The Builder: the part list (proposed 2026-11-25, nothing drawn)

**Decided by the maintainer, 2026-11-25: portraits are made by the Builder** (one designed part per
slot, nothing fitted), not the Fitter. See `docs/PORTRAIT-GLYPHS.md` (sections 3, 4, 6) for the grid,
families and colour model and `docs/PORTRAIT-GAP-ANALYSIS.md` for why. The Fitter stays a tool for
checking, not for making. This file turns the Builder into a part list that can be approved and drawn.

## What the measurements say about the size of the list

`npm run portrait` (and `node tools/portrait/parts.mjs`) counts, per slot, the distinct shapes the
hand-drawn portraits ask for (masks within 6 of 128 pixels count as one piece, either polarity; a cell
with one colour is not a part). `portrait/parts-report.txt` has the numbers. Of the 25 hand-drawn portraits:

| Slot kind | Cells with a shape | Distinct pieces seen | Pieces covering 80% of cells |
|---|---:|---:|---:|
| eye (cols 2 and 5, row 1) | 50 | 29 | 19 |
| bridge (cols 3 and 4, row 1) | 48 | 25 | 16 |
| nose (cols 3 and 4, row 2) | 49 | 15 | 7 |
| mouth (cols 3 and 4, row 3) | 48 | 26 | 17 |
| cheek | 116 | 56 | 33 |
| jaw | 98 | 46 | 27 |
| hair (row 0) | 147 | 51 | 23 |
| side, neck | 10 | 8 | 7 |

Read it as sizing, not as a spec: 25 portraits is a sample and **about half the pieces appear once**
(the long tail again), so the options a maker needs are the common ones plus a deliberate spread, not
every shape seen. The generated corpus sees more (eyes 123, cheeks 192) because its parts vary
independently; it overstates what a person wants.

## Proposed slots and options

The 8 x 4 grid of the plan (row 0 hair; row 1 side, cheek, **eye**, bridge, bridge, **eye**, cheek, side;
row 2 side, cheek, cheek, **nose** (two cells), cheek, cheek, side; row 3 neck, jaw, jaw, **mouth** (two cells),
jaw, jaw, neck). A part is one cell glyph with a foreground and background colour from the palette
(the font stays monocolour). Counts are proposals, to be changed by the maintainer.

| Family | Parts (options a maker picks from) | Glyphs | Notes |
|---|---|---:|---|
| Eyes and brows | 8 eye shapes (round, almond, narrow, big, sleepy, closed, flick, lashed) x 5 brow bands (thin, thick, arched, flat, angled) = **40 products** from 13 drawn layers; the right eye is the mirror, generated and checked | **80** (40 left, 40 mirrored right) | **ink-only** (decided): dark lid, pupil and brow on skin colour; no iris colour. **Drawn 2026-11-25** (`src/portrait/eyes.layers`, U+F0C00-F0C4F) |
| Bridge | **5 forms drawn 2026-11-25** (shade_long, shade, shade_short, wide, dot); plain is the existing blank cell; glasses and scar bridges wait for eyes with glasses rims and for cheek parts | **10** (two cells) | joins eye to nose; U+F0D40-F0D49 |
| Nose | 8 forms (small, long, wide, button, pointed, broken, upturned, flat), two cells each, **drawn 2026-11-25** (`src/portrait/nose.tiles`) | 16 | a 16 x 16 tile, left and right fragments; U+F0D00-F0D0F |
| Nose and mouth (the high-mouth layout, adopted 2026-11-25) | **4 noses (small, wide, pointed, upturned) x 7 mouths (neutral, smile, grin, frown, open, smirk, tusks) = 28 products**, composed from the approved nose and mouth tiles: **drawn 2026-11-25** (built, `portrait.nosemouth.<nose>_<mouth>.L/.R`) | **56** | U+F0E40-F0E77. The long nose was dropped: cut to the eight rows the cell allows it is the small nose. The standard layout keeps the separate nose and mouth rows |
| Chin (row 3 of the high-mouth layout) | **7 chin lines (round, square, pointed, cleft, double, soft, jagged)**, a line on skin: ink a **soft skin shade**, lighter than the dark line colour of the eyes and the mouth, so the line does not read as a second mouth; two colours; **drawn 2026-11-25** (`src/portrait/chin.tiles`, `portrait.chin.<chin>.L/.R`). The collar and neck lines first drawn were removed at the maintainer's request (they distracted) | **14** | U+F0E80-F0E8D. Rows 3-10. The face's outline and the backdrop are the jaw parts' business; a collar, if wanted, is the neck cells' |
| Mouth | 14 forms (neutral, smile, grin, frown, open, smirk, small, teeth, tongue, pout, bite, fangs, tusks, surprised), two cells each, **drawn 2026-11-25** (`src/portrait/mouth.tiles`); a beard-covered mouth belongs with the accessories | 28 | a 16 x 16 tile; U+F0E00-F0E1B. Ink is the lip, paper the skin; teeth and tongue are outline and ticks, since a third colour cannot share the cell |
| Cheeks (two tiers, rows 1 and 2) | **6 outer face-edge cells** (`w2` `w3` `w4` `w5`, the straight edges at columns 2 to 5, and tapers `t2_4` and `t3_5`; a silhouette, skin on the backdrop) and **7 inner cheek marks** (blush, dimple, freckles, wrinkle, scar, cheekbone, stubble; a line on skin in a soft skin shade), the left side drawn and the right its mirror, **drawn 2026-11-25** (`src/portrait/cheeks.cells`, `portrait.cheek.<id>_a/_b.L/.R`) | **26 named parts, 21 new glyphs** | U+F0D80-F0D94. Five of the straight edges are exactly the existing block-element glyphs (the right half block and the left three-quarters, five-eighths, half and three-eighths blocks), so they are **aliases**: named parts in the sidecar that point at the existing glyph, adding none. Ears are the sides family's
| Jaw (row 3, either side of the chin) | **12 contours drawn 2026-11-25** (round, oval, square, narrow, heart, long, wide, double, jowls, bearded, orc, elf): each a 16 x 16 tile of two cells, an outer half `_a` (column 1 or 6) and an inner half `_b` (column 2 or 5), the left side drawn and the right its mirror; skin on the backdrop (`src/portrait/jaw.tiles`, `portrait.jaw.<form>_a/_b.L/.R`) | **48** | U+F0A00-F0A2F. The contour is the face's lower outline sloping in from the side to the neck, whose sides are the chin tile's edges
| Hair (row 0) | 14 styles x the top cells they need (short, fringe, long, curly, bun, mohawk, bald, hat, cap, hood, helm, afro, side-swept, braid), each a row of eight cells | about 60 | pieces repeat across styles: a dome is the same cell in several styles |
| Sides, neck | 6 ear forms (small, big, pointed, none, hat-covered, earring) x 2 sides, 4 neck and collar forms | 16 | |
| **Total (proposal)** | | **about 360 with the nose-and-mouth, chin, jaw and cheek families** | **under the plan's 420 to 610; the eyes count 80 because the right eye is a glyph of its own (the earlier 215 counted the 40 products once)** |

Layers become products: a brow band and an eye shape are drawn as separate layers and the build emits
every combination, so 13 pieces of drawing make 40 glyphs, as the plan describes. Drawing effort is the
count of layers (about 120), not of glyphs.

## Edge profiles: how parts join

Every glyph carries a **profile** for each of its four edges (top and bottom: 8 pixels; left and right:
16 pixels), as a named class, and two cells may sit side by side only if the profiles of the touching
edges match. Proposed classes (to be refined while drawing):

- `flat_skin`, `flat_ink` (an edge that is wholly one colour in the cell's paper or ink),
- `slope` with a direction (1:4, 1:2, 1:1, 2:1, 4:1) and a phase (where the line crosses the edge, as a pixel number), so a contour that leaves one cell lands on the next cell's profile,
- `arc` with a radius (8 or 16) and a phase, `eye_clear` (an edge the eye does not touch), `hair_edge`, `fringe_edge`.

Where the data lives: the sidecar `portrait-glyphs.json` beside the font (never in a font table), generated by
the build, with slot, family, profiles, mirror partner and default colour roles per part. The build fails on a
duplicate bitmap, a design-rule break (one pixel of bearing, rows 0 and 15 only for joiners), or a part with
no compatible neighbour in its slot.

## The chin under the mouth: tested 2026-11-25

The mouth glyphs are approved and "sit quite low" (the maintainer). The test of moving them up into the nose's cell is
`portrait/mouth-up-test.png` (`tools/portrait/mouth-up-test.mjs`; the composites alone in `portrait/nosemouth-sheet.png`):
the nose is shortened to at most eight rows (the line cut in the middle, the wings kept), the mouth is placed with its lowest ink on
cell row 14, and row 3 is left for the chin, neck and collar (shown with each hand-drawn portrait's own lower rows under skin). Result:
**the faces are better proportioned**: the mouth sits under the nose, the face gets a chin, and the bottom row is free.

What it means for the part list, if the maintainer chooses it:

- A **nose-and-mouth** family: every short nose x every mouth as a product (8 x 14 = 112, a left and a right glyph each, so up to 224
  glyphs; fewer if the set is thinned, for example 4 noses x 7 mouths = 56 glyphs). It is made from layers like the eyes: the existing
  nose and mouth tiles are the layers, the short noses are a cut of them, nothing new is drawn for the shapes. The same family serves the
  **low-eyes layout** (the baby): one tile in row 3 for nose and mouth.
- **Row 3 becomes chin, neck and collar**: a new **chin** family (two cells wide, skin on collar colour: the face's lower contour and
  the neck as ink, the collar as paper) beside the jaw and neck cells. Its two colours are skin and cloth; the backdrop beside the
  head is the jaw parts' business (skin on backdrop). Nothing of this is drawn.
- The grid changes: `data/portrait-slots.json` would carry two grids, the standard one (nose in row 2, mouth in row 3) and the high-mouth
  one (nose-and-mouth in row 2, chin in row 3). The approved nose and mouth glyphs stay, as the standard layout's parts and as the layers.

## A lower row of eyes## A lower row of eyes (the maintainer's observation, 2026-11-25)

The eye parts work in row 2 as well as row 1 (`portrait/eyes-low-context.png`: the same parts with the portrait's own eyes
cleared, one pair of eyes). Placed a row lower they read as a baby, as a high brow, or as a face with more room above it; rows 0
and 1 are then free for hair and headgear (a tall hat, an afro, a helm). The in-context sheet that first showed "two sets of
eyes" did so because the baby portrait already draws its own eyes in row 2 and the sheet only replaced row 1.

What it needs, not yet done: a second grid, **the low layout**, with hair and headgear allowed in rows 0 and 1, `eye.L`,
`bridge.L`, `bridge.R`, `eye.R` in row 2 (the cheeks and sides as now), and row 3 left with **one** 16 x 16 tile for both nose
and mouth, because only one tile row remains. That means a new family, a combined **nose and mouth** tile (small features low in the
face, as the baby has), plus hair parts tall enough to fill rows 0 and 1. `data/portrait-slots.json` would carry both grids and a
portrait would choose one; the edge-profile checks already take the grid as data. Eyes need no new parts.

## Face width: a jaw may not be broader than the cheeks above it (maintainer, 2026-11-25)

Looking at the jaws in the hand-drawn portraits, some pairings look awkward when the jaw is broader than the cheeks above it: the outline
steps outward at the row boundary. In the context sheets the cheeks are each portrait's own, so the pairing is accidental; once the cheeks
are parts it must be impossible, so it is a check: the jaw family is a `taper` family (`data/portrait-slots.json`), and a taper part
under a part of the same colour model must start at or inside the upper part's face edge, by at most the family's edgeStep (2 pixels).
`test/portrait-edges.test.mjs` runs it on synthetic cheeks and jaws, left and right.

What it asks of the cheeks, which are drawn next: their **outer cell** (column 1 or 6 of rows 1 and 2) is the face's edge, a silhouette
(skin on the backdrop) like the jaw, in a few widths, and their **inner cell** (column 2 or 5) carries the cheek marks (a line on skin),
so the cheek family gets two tiers with different colour models (`tierModel`, supported in the checks and not yet used). The jaws' top
edges, by form, as the column where the skin starts in the outer cell (a smaller column is a broader face): wide 2; heart, orc, bearded 3;
round, square, double, jowls 4; oval, long 5; narrow 6; elf 7. A jaw joins a cheek whose edge is at the same column or up to two columns
before it, so **cheek outer widths at columns 2, 4 and 5 (three widths) cover all twelve jaws**, and the broader jaws (wide, heart, orc,
bearded) need the broadest cheek. A narrower cheek over a broader jaw is exactly the pairing that is rejected.

## Aliases (added with the cheeks, 2026-11-25)

A part that is the same picture as an existing glyph is not drawn again. `portrait:cheeks` returns it as an **alias**: a named part (`portrait.cheek.w4_a.L`)
with the existing glyph's code point, listed in the sidecar `fonts/portrait-glyphs.json` with `"alias": true` and in the edge checks like any
part, adding no glyph to the font. The duplicate-bitmap check is what found them (a straight face edge is a block element), and it stays
strict for everything else.

## Colour models and sloped contours (added with the jaw, 2026-11-25)

Two things the jaw showed about the edge rule, both in `data/portrait-slots.json`:

- **Colour models.** A cell has two colours, but not the same two in every family: the eyes, bridge, nose, mouth, chin and cheeks are
  *a line on skin* (the `line` model), the jaw, sides and neck *skin or cloth on the backdrop* (`silhouette`), hair its own (`hair`). Equal
  patterns only mean a continuous contour when both cells use the same colours, so touching edges are compared pixel for pixel
  only between families of the same model; across models the join is a change of colour, counted in the report and not compared.
- **Sloped contours.** On a diagonal two neighbouring columns of one tile differ by a pixel or two, so the exact-equality rule would reject
  a form's own two halves. A family may declare an `edgeStep` (the jaw: 2): two edges with a single boundary in the same direction join
  if the boundaries are at most that many pixels apart. The kink test still rejects a join whose slope changes by more than 1 pixel
  over two columns. The line families keep the exact rule, so nothing approved before changed.
- **Tiers.** A family may have an outer and an inner position in a row (the jaw: columns 1 and 2); its parts end in `_a` or `_b` and the
  kind is `jaw.L.a`, `jaw.L.b` and so on, so an inner half is never asked to sit beside the neck.

## The edge-profile checks (built 2026-11-25)

`tools/lib/edgeprofile.mjs` and `tools/lib/portrait.mjs`, the `portrait parts` section of `tools/check.mjs`, the
sidecar `fonts/portrait-glyphs.json` and `data/portrait-slots.json` (the grid and the families). A glyph named
`portrait.<family>.<id>` (plus `.L` or `.R` for a sided family: eye, bridge, nose, mouth, cheek, jaw, side, neck;
hair has no side) is a part. The checks, which fail the build:

- the name is a known family, sided or not as the family says;
- a part with ink on a cell edge is a joiner;
- **every contour edge has a partner**: an edge that is not wholly ink or wholly paper must match, pixel for pixel, the touching edge of at least one part in each neighbouring slot of the grid (a flat edge joins a flat fill, which always exists);
- **every part has a smooth join**: if all its partners bend the contour (its slope differs from the partner's by more than 1 pixel over two columns or rows, `data/portrait-slots.json` `kink`), it fails; bent pairs are counted;
- **mirrors**: the `.R` part of a mirrored family (eye, cheek, jaw, side, neck) is its `.L` part reversed left to right.

An edge's class names how the contour crosses it: `paper`, `ink`, `ink_to_paper@k`, `paper_to_ink@k` (a single
boundary after k pixels), `ink_run@start+length`, `paper_gap@start+length` (a line or a gap), or `complex:<bits>`.
The check also lists the compatibility matrix (how many pairs of parts in neighbouring slots join) for the Font
Browser's Portrait page. No part is drawn yet, so the section reports `SKIP`; `test/portrait-edges.test.mjs`
runs every rule on synthetic parts. Untested on real parts.

## How the corpus is used now

The portraits are the **test of the Builder, not its source**: for each hand-drawn portrait the maker
should be able to assemble a portrait that a person would call a fair stand-in (judged by looking at
`portrait/visual-check.png`, not by a score), and the part list is checked for a hole by asking, slot by slot,
which portraits have a cell no part comes near. A Builder-restricted fit (search only over the part list and
its compatible neighbours) measures that; it is built once parts exist.

## Order of work (the roadmap)

1. **The maintainer approves or edits this part list and the edge-profile classes.**
2. **The edge-profile and Seams checks**, with a test that tiles every part against its neighbours (they
   must exist before contour parts are drawn, per the plan).
3. **Draw the Eyes and brows layers first** (13 layers, 40 products, 80 glyphs with mirrors): done 2026-11-25, pending approval; `portrait/eyes-sheet.png` shows all 40 and `portrait/eyes-in-context.png` six hand-drawn portraits with their eyes replaced. The Font Browser's Game glyphs page lists them (U+F0C00 and on).
4. **Nose tiles with their bridges: done 2026-11-25, pending approval** (`portrait/nose-sheet.png`, `portrait/nose-in-context.png`). **Then mouth tiles, jaw contours, hair and cheeks**, a batch per family, each approved before the next.
5. **The Font Browser Portrait page**, then a Builder-restricted fit against the hand-drawn portraits as the hole check.
