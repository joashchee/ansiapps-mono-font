# The Builder: the part list (proposed and approved 2026-11-25; most families drawn, see `ROADMAP.md`)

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
| Eyes and brows | 16 eye shapes (round, almond, narrow, big, sleepy, closed, flick, lashed; the larger softer ones **doe** with a skin-coloured highlight pixel in the pupil, **doelash**, **cat** with an eyeliner wing and **sparkle**; and, added 2026-11-25 for more lash forms, **lashlong**, **lashbottom**, **flutter** and **dolly** with lashes above and below) x 10 brow bands (thin, thick, arched, flat, angled; added **soft** a tapered arch, **bushy**, **sad** the inner end raised, **short** and **none**) = **160 products**; the original 60 are at U+F0C00 and the other 100 at U+F1200 from 13 drawn layers; the right eye is the mirror, generated and checked | **308 glyphs, 320 named parts** (160 left, 160 mirrored right; 12 are aliases: the sad brow is the angled brow on the other eye) | **ink-only** (decided): dark lid, pupil and brow on skin colour; no iris colour. **Drawn 2026-11-25** (`src/portrait/eyes.layers`, U+F0C00-F0C4F) |
| Bridge | **5 forms drawn 2026-11-25** (shade_long, shade, shade_short, wide, dot); plain is the existing blank cell; glasses and scar bridges wait for eyes with glasses rims and for cheek parts | **10** (two cells) | joins eye to nose; U+F0D40-F0D49 |
| Nose | 8 forms (small, long, wide, button, pointed, broken, upturned, flat), two cells each, **drawn 2026-11-25** (`src/portrait/nose.tiles`) | 16 | a 16 x 16 tile, left and right fragments; U+F0D00-F0D0F |
| Nose and mouth (the high-mouth layout, adopted 2026-11-25) | **4 noses (small, wide, pointed, upturned) x 12 mouths (neutral, smile, grin, frown, open, smirk, tusks, and the five fuller lips below) = 48 products**; the first 28 at U+F0E40, the lips' 20 at U+F1100, composed from the approved nose and mouth tiles: **drawn 2026-11-25** (built, `portrait.nosemouth.<nose>_<mouth>.L/.R`) | **56** | U+F0E40-F0E77. The long nose was dropped: cut to the eight rows the cell allows it is the small nose. The standard layout keeps the separate nose and mouth rows |
| Chin (row 3 of the high-mouth layout) | **7 chin lines (round, square, pointed, cleft, double, soft, jagged)**, a line on skin: ink a **soft skin shade**, lighter than the dark line colour of the eyes and the mouth, so the line does not read as a second mouth; two colours; **drawn 2026-11-25** (`src/portrait/chin.tiles`, `portrait.chin.<chin>.L/.R`). The collar and neck lines first drawn were removed at the maintainer's request (they distracted) | **14** | U+F0E80-F0E8D. Rows 3-10. The face's outline and the backdrop are the jaw parts' business; a collar, if wanted, is the neck cells' |
| Mouth | 19 forms: 14 below and 5 fuller, filled **lips** drawn 2026-11-25 (`full`, `bow`, `cupid`, `smilefull`, `heart`; a filled lip reads as a lip in red or rose, a line does not) (neutral, smile, grin, frown, open, smirk, small, teeth, tongue, pout, bite, fangs, tusks, surprised), two cells each, **drawn 2026-11-25** (`src/portrait/mouth.tiles`); a beard-covered mouth belongs with the accessories | 28 | a 16 x 16 tile; U+F0E00-F0E1B. Ink is the lip, paper the skin; teeth and tongue are outline and ticks, since a third colour cannot share the cell |
| Cheeks (two tiers, rows 1 and 2) | **6 outer face-edge cells** (`w2` `w3` `w4` `w5`, the straight edges at columns 2 to 5, and tapers `t2_4` and `t3_5`; a silhouette, skin on the backdrop) and **7 inner cheek marks** (blush, dimple, freckles, wrinkle, scar, cheekbone, stubble; a line on skin in a soft skin shade), the left side drawn and the right its mirror, **drawn 2026-11-25** (`src/portrait/cheeks.cells`, `portrait.cheek.<id>_a/_b.L/.R`) | **26 named parts, 21 new glyphs** | U+F0D80-F0D94. Five of the straight edges are exactly the existing block-element glyphs (the right half block and the left three-quarters, five-eighths, half and three-eighths blocks), so they are **aliases**: named parts in the sidecar that point at the existing glyph, adding none. Ears are the sides family's
| Jaw (row 3, either side of the chin) | **12 contours drawn 2026-11-25** (round, oval, square, narrow, heart, long, wide, double, jowls, bearded, orc, elf): each a 16 x 16 tile of two cells, an outer half `_a` (column 1 or 6) and an inner half `_b` (column 2 or 5), the left side drawn and the right its mirror; skin on the backdrop (`src/portrait/jaw.tiles`, `portrait.jaw.<form>_a/_b.L/.R`) | **48** | U+F0A00-F0A2F. The contour is the face's lower outline sloping in from the side to the neck, whose sides are the chin tile's edges
| Hair and headgear (row 0, the top of the head) | **8 styles drawn 2026-11-25**: `dome`, `round` (a wide mass), `flat`, `tall` (a crest), `bun`, `bald` (a skin dome: ink is the skin), `hat` (a brimmed cap) and `helm`; each four cells, columns 0 to 3 (`_a` to `_d`), the right half its mirror (`src/portrait/hair.cells`, `portrait.hair.<style>_<a-d>.L/.R`, U+F0F40). Ink is the hair, hat or helm colour, paper the backdrop. A blank cell is not a part, an all-ink cell is the full block, and a cell equal to another style's is an alias of it | **about 46 new glyphs** (54 named parts) | A style is four cells chosen together: their edges join (12 to 41 of 64 pairs per seam), so mixing a dome's centre with a flat top's side is possible where the contours meet. The headgear for the low-eyes layout (rows 0 and 1) is not drawn. Hair hanging beside the face was tried and not pursued |
| Sides (columns 0 and 7, rows 1 to 3): hair styles, not ears (maintainer, 2026-11-25) | **7 hanging-hair forms** (bob, long, wave, straight, curly, puff, flip): `portrait.hairside.<form>_a/_b.L/.R` for rows 1 and 2 and `portrait.hairend.<form>.L/.R` for the bottom corner (`src/portrait/hairside.cells`, U+F1000); the cheek (and, for hair that passes the jaw, the jaw) cells beside them take the hair colour. **Ears were dropped** except the elf's `pointed` ear (and its 12 cheek edges with an ear attachment): an ear's root is as long as the gap to the face edge, so every ear juts out that many pixels more than it is drawn, and the maintainer found them still sticking out. A face with no hanging hair has no ears | **about 42 hair-side glyphs, 4 pointed-ear glyphs, 24 cheek-ear glyphs** | Hair beside the face was approved ("much better with more hair styling") |
| **Total (proposal)** | | **about 440 with the nose-and-mouth, chin, jaw, cheek, side and hair families** | **under the plan's 420 to 610; the eyes count 80 because the right eye is a glyph of its own (the earlier 215 counted the 40 products once)** |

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

## Makeup and the lips (2026-11-25)

The maintainer: more red on the lips, larger doe-shaped eyes and hints of makeup would make the set less masculine. Done: five **fuller, filled lips** (`full`, `bow`, `cupid`, `smilefull`, `heart`), made as
mouth tiles and as nose-and-mouth products with all four noses (20 products, 40 glyphs at U+F1100); four **larger eye layers** (`doe` with a highlight pixel, `doelash`, `cat` with an eyeliner wing, `sparkle`) that
combine with all five brows; and the colour suggestions in `colourRules.makeup` (lip reds and roses, a pink blush). `portrait/lips-sheet.png` shows each lip in the dark line colour, rose, red and berry;
`portrait/lips-in-context.png` shows faces with doe, cat and sparkle eyes, rose or red lips and a pink blush on the cheek marks.

**The limit**: the nose-and-mouth cell has one ink, so the lip colour also colours the nose line. A bright red lip gives a red nose line, which reads oddly; a rose, a berry or a red mixed with the skin tone reads fine.
**Decided 2026-11-25 (maintainer): option 1 for now**; options: (1) keep it and recommend the muted inks (what the sheets use); (2) add noses that are only two nostril dots, so the lip colour touches almost nothing of the nose (the bridge cell above keeps the nose line in
the skin shade); (3) a third layout with the nose in row 1 and the lips alone in row 2, which puts the nose tip close under the eyes.

## Colour rules (2026-11-25)

**Hair must not be too close to the skin tone** (maintainer): hair that is close to the skin stops reading as hair and the head looks very fat, strange, or like a monster.
`data/portrait-slots.json` has `colourRules.hairVsSkin.minDeltaE` (20, CIE Lab delta E 1976 between the hair and the skin of the same portrait), `tools/lib/portraitcolour.mjs` measures it
(`deltaE`, `hairOk`) and can move a hair colour toward black or white until it passes (`fixHair`), and the sidecar carries the rule for the maker. The measured palettes: black, brown, red, blue, green
and grey pass on most skin tones; white on very pale skin (delta E 17 and 13), brown on the darkest (8) and tan on tan (1 to 18) fail. The context sheets apply it (two portraits whose sampled hair was skin
now get dark brown). `test/portrait-colour.test.mjs` covers it. The same rule would apply to a hat or helm colour against the skin, and to any part whose colour is meant to stand apart from the skin.

## Hair beside the face, built (2026-11-25, after the maintainer's remarks)

After the hair tops the maintainer noted that the portraits were getting masculine and that, with no hair falling down, the ears stick out horizontally; the earlier
hair extension test was "weird" because it was blocks. Done: `src/portrait/hairside.cells` draws **hanging hair with outlines**: three forms (`bob`, `long`, `wave`), each a cell for row 1
(`portrait.hairside.<form>_a.L/.R`), one for row 2 (`_b`) and an end in the bottom corner (`portrait.hairend.<form>.L/.R`), U+F1000. The outer contour bulges near the ears and tucks
in below; the hair runs to the cell's right edge where it meets the face. The cheek edge cells beside it take the hair colour as their paper (and the jaw cells too, for hair that
passes the jaw: long and wave), so the hair meets the face with no gap; that colour rule is recorded in the slots (`fills`). A grid cell may now hold more than one kind (an ear
or a hanging hair piece: `["side.L.a", "hairside.L.a"]`). **A close-set ear** (`close`) was added for faces with no hair over the ears. **The overhang limit was raised to 12 pixels**
("hair can be wider than the top of the brow"). In `portrait/builder-in-context.png` the bob, long and wave faces now read very differently from the short-haired ones.

What would still make the set less masculine, not yet drawn: **fuller and bow-shaped lips** among the mouths, **more lash and brow forms** (the lashed and flicked eyes exist), a **fringe**
(hair in row 1 over the brow, which wants the low-eyes layout), a **ponytail or hair tied up** at the side, and **earrings** (a third colour: an accessories part).

## Hair over the face: the overhang rule (added with the hair top, 2026-11-25)

Hair is drawn over the face, so it has the same awkwardness as the jaw the other way: hair narrower than the face under it leaves the face sticking
out. `data/portrait-slots.json` gives the hair family an `overhang` (over the cheeks and sides, at most 12 pixels since the maintainer's note that hair can be wider than the brow): the first ink column of the hair's bottom edge
must be at or before the cheek edge's, by at most 5 (a sideburn or a bouffant); no ink at the bottom edge puts no constraint. It is read from the right on the right
side, tested on synthetic parts, and every hair part must have at least one cheek edge it may sit over. A face wider than the hair above it is what is rejected.

## Hair beside the face: tested (2026-11-25)

`tools/portrait/hair-extension-test.mjs` (`portrait/hair-extension-test.png`) tests whether hair can hang beside the face with the parts that exist.
It can. A cell's colours are free, so (1) the **paper colour of the cheek and jaw edge cells** is set to the hair colour, which turns the backdrop
beside the face into hair with no new glyph, and (2) the **side cells** (columns 0 and 7) are filled with hair (a full block in the hair colour). Four
lengths were tried on faces assembled from parts: none, to the chin line (rows 1 and 2), to the shoulders (row 3 too, ending square) and to the shoulders
tapering. Faces framed by hair (red, black, brown) read well. What hair would still need as parts: the **ends** in the bottom corner cells (a taper, a flick, a curl;
the neck kind in the grids is where they go, silhouette hair on the backdrop, replacing the dropped shoulder wedges) and the **top** (rows 0 and 1: the cap, fringe, hats and
helms), not the sides. The row 3 cells beside the jaw show nothing but the backdrop and hair, so a hair end is one silhouette part per side.

## Parts are checked at each position (added with the ears, 2026-11-25)

A kind can occupy more than one cell with different neighbours: the cheek edge is in rows 1 and 2, beside the upper and the lower ear. The check
therefore tries each part at each grid position where it can sit (its kind matches; an id with `_eu_` sits only at the top of a run of its kind,
`_el_` only below one) and requires, at that position, a partner for every edge that is not flat and meets the same colour model. A part passes if it
works at one position. A plain cheek edge cannot sit beside an ear and an ear-attachment edge cannot sit beside no ear: a test covers both.
`#` comments in the cell and tile files are `# ` (with a space): a row of all ink starts with `#` too, which the first version of the parser skipped.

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
3. **Draw the Eyes and brows layers first** (13 layers, 40 products, 80 glyphs with mirrors): done and approved 2026-11-25; `portrait/eyes-sheet.png` shows all 40 and `portrait/eyes-in-context.png` six hand-drawn portraits with their eyes replaced. The Font Browser's Game glyphs page lists them (U+F0C00 and on).
4. **Nose tiles with their bridges: done and approved 2026-11-25** (`portrait/nose-sheet.png`, `portrait/nose-in-context.png`). **Then mouth tiles, jaw contours, hair and cheeks**, a batch per family, each approved before the next.
5. **The Font Browser Portrait page**, then a Builder-restricted fit against the hand-drawn portraits as the hole check.
