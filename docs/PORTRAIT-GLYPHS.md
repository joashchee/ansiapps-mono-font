# Portrait glyphs: a supplementary set for an ASCII portrait maker

**Status (2026-11-26): planned and approved (2026-11-25); about 440 glyphs now drawn and approved (eyes and brows, nose and mouth, chin, jaw, cheeks, sides, hair, lips; see `ROADMAP.md`), the low-eyes layout, headgear and accessories still to do. First gap analysis run 2026-11-25 (`docs/PORTRAIT-GAP-ANALYSIS.md`): it does not argue for all of the estimates below. Decided the same day: portraits are made by the Builder, not the Fitter (`docs/PORTRAIT-PARTS.md`, a proposed part list of about 215 glyphs).** The Plane 15
blocks U+F0A00 to U+F10FF, stylised proportions, the colour model and the
Text style are decided (section 7). Counts are estimates until the gap
analysis (section 5) replaces them with a ranking.

## 1. The constraint that shapes everything

A portrait is **64 x 64 px**. The cell is 8 x 16, so a portrait is
**8 columns x 4 rows = 32 cells**. Every cell holds one glyph, and a
portrait is therefore 32 glyph choices. Two consequences:

- **A cell is a large part of a face.** An eye is about one cell, a nose or
  mouth about two side by side (a 16 x 16 square tile), the face's height
  is four rows. The glyph set is a vocabulary of *face parts*, not of
  texture.
- **Existing glyphs only reach 4 x 4-pixel chunks.** Blocks, quadrants,
  sextants, octants (2 x 4 per cell, so 4 x 4 px each) and shades cover a
  cell in coarse steps. At that resolution a 64 x 64 portrait is really
  16 x 16 "megapixels". Everything finer (a 1-pixel highlight in an eye, a
  thin brow, a jaw line at a slope, a smooth shading ramp) is a **gap**.
  The supplementary set is the 4x-finer detail, and nothing else.

Rows are not free: 16 px per row means the eye line (about half the head's
height) falls on the boundary between rows 1 and 2. Either the style is
stylised (eyes inside row 1, brows in the top part of it) or features come
in vertical phases. **Decided: stylised, eyes in row 1.**

## 2. Existing glyphs first

The maker draws from the font's own Phase 1 and legacy sets before any
supplementary glyph, in this order of preference:

1. **Blocks and shades:** full and eighth blocks, light, medium and dark
   shade (flat fills, backdrop, solid hair).
2. **Quadrants, sextants, octants and braille:** the coarse silhouettes and
   tones. Octants (2 x 4 per cell) are the best existing pixel source; they
   are in Unicode 16 and **not yet on the roadmap**: add them to the
   Symbols for Legacy Computing item (see section 8). Sextants split 16
   rows into 3, which is not even (5, 5, 6 or similar): the maker must read
   each glyph's **real bitmap from the font's pixel source**, never assume
   a theoretical grid.
3. **Box drawing and geometric shapes:** frames, collars, glasses rims,
   mouths as a line, eyes as `o` or a circle.
4. **ASCII and Latin:** text as texture (`o O . - ^ ; : ' " ~ < >`), the
   classic ASCII-portrait look, in a "Text" style where a perceptual match
   (blurred comparison) is used instead of pixel-exact.

A supplementary glyph earns its place only when the solver (section 4)
cannot reach a target cell within tolerance with the existing set.

## 3. The supplementary vocabulary

Drawn clean-room, from the brief and these names, like every glyph
(`CLAUDE.md` rule one). Part names keep a stable ID; the code point is
assigned by the build. Proposed new Plane 15 blocks, one per family
(counts are estimates):

| Block | Family | What it fills | Est. glyphs |
|---|---|---|---:|
| U+F0A00 | **Contours** | face, jaw, hairline and shoulder edges at slopes (1:4, 1:2, 1:1, 2:1, 4:1) and arcs (radius 8 and 16), both polarities, in **phase variants so a line continues across a cell edge** | 100-130 |
| U+F0B00 | **Tone** | ordered-dither fills at fine coverage steps (about 16 levels, for low-contrast colour pairs), 4-step gradients in four directions, light hatching in four directions | 40-60 |
| U+F0C00 | **Eyes and brows** | brow band x eye shape per cell (see below) | 80-120 |
| U+F0D00 | **Nose and cheek** | nose forms (bridge, tip, nostrils, shaded side), cheek and dimple marks, freckles | 40-60 |
| U+F0E00 | **Mouth and chin** | left and right fragments of 16 x 16 mouths (neutral, smile, grin, frown, open, smirk, teeth, tongue), chin and cleft | 60-90 |
| U+F0F00 | **Hair, ears, neck** | fringe, parting, curls, hat brim, ear forms, neck and collar joins | 60-90 |
| U+F1000 | **Accessories** | glasses lenses and bridge, beard and moustache fragments, earring, scar, patch | 40-60 |
| | | **Total** | **about 420-610** |

### Flexible by construction: layers, then products

The set is **authored as layers and emitted as products**. A brow-and-eye
cell is five brow bands times eight eye shapes; the designer draws 13
parts, the build emits the 40 cross-product glyphs (and the right eye as
the mirror of the left, flagged `mirror` so it is checked, not redrawn).
Drawing effort is the sum of the parts, glyph count the product, so range
grows faster than work. The build:

- fails if a product collides with an existing glyph (a duplicate bitmap)
  or breaks a design rule (no merged strokes, one-pixel bearing, rows 0 and
  15 only for joiners);
- lists every product for the maintainer's approval as a batch per part,
  not glyph by glyph, with one provenance entry per part set.

### Edge profiles: how cells join

Each supplementary glyph carries **edge profiles** for its four sides (the
pixel pattern along the top and bottom, 8 px each, and the left and right,
16 px each). Two cells may sit next to each other only when the touching
edges are compatible, the same idea as the seam test, widened from "joiners
join exactly" to named profile classes (`flat`, `slope_1_2_phase_2`, `eye_clear`, ...).
The maker's solver and the Seams page of the Font Browser both use them.

### Where the data lives

Slot, family, edge profiles, mirror partner, tone level, style tags and the
default colour roles of a slot (for example face cell: background skin, ink
shade; hair cell: ink hair) are
a **sidecar `portrait-glyphs.json`** beside the font, generated by the
build, never inside the font's tables (`CLAUDE.md`: no hidden data in any
table). The font stays one cell per character, no ligatures, no contextual
substitution.

## 4. The portrait grid and the two ways to use it

Proposed layout, 8 columns x 4 rows (each cell a slot type):

```
col:   0        1        2         3     4      5         6        7
row 0  hair     hair     hair      hair  hair   hair      hair     hair      contours, fringe, tone
row 1  ear/side cheek    brow+eye  bridge bridge brow+eye  cheek    ear/side  eyes at cols 2 and 5
row 2  ear/side cheek    cheek     nose  nose   cheek     cheek    ear/side  nose is a 16 x 16 square tile
row 3  neck     jaw      jaw       mouth mouth  jaw       jaw      neck      mouth is a 16 x 16 square tile
```

**Builder (exact).** A person (or generator) picks one option per slot
family, and the solver only checks edge-profile compatibility; the portrait
is exactly what was picked. Range is the number of compatible combinations,
which the layers-and-products design multiplies.

**Fitter (approximate).** Any 64 x 64 monochrome target (a Builder render or a
hand-drawn portrait; **never a photo**, see section 6) becomes 32 cells by minimising per
cell:

```
cost = pixel_error(cell, glyph)
     + lambda_class(glyph)      # 0 existing, rising for supplementary
     + edge_penalty(neighbours) # incompatible profiles
```

with a small search (iterated conditional modes over 32 cells and about 1,500
glyphs; trivial). `lambda_class` is what implements **existing first**: a
supplementary glyph wins a cell only when it beats the best existing glyph by
more than its penalty. The same engine serves both modes.

**Colour (decided; true colour expected):** the output is, per cell, **one
glyph ID plus a foreground and a background colour**, each a palette role
and ramp step resolved to **24-bit RGB**. Export keeps the RGB and can
quantise to the 256 and 16-colour ANSI palettes for terminals and displays
that lack true colour (the same solver, with the palette as a constraint). The glyph's ink is the
foreground, its paper the background; the font stays monocolour. Consequence
to design for: a cell has only two colours, so a skin-coloured cell with a
brow and an eye gets one ink colour for both (hair colour or a neutral dark),
and the maker's palette picks skin as the background of face cells, hair as
the ink of hair cells, and a backdrop colour for outside the head. True colour changes three things the plan must respect:

- **Tone moves into colour.** A flat cell in any RGB needs no dither glyph,
  so shading across cells (cheeks, forehead, jaw) is done by colour, and
  the Tone family shrinks its hatching. What colour cannot do is shade
  *inside* a cell, and a dither or gradient glyph with foreground and
  background close in colour is a smooth sub-cell ramp, so the Tone family
  keeps **fine coverage steps** (more levels, fewer hatch styles).
- **The fitter solves for colour.** For any glyph the best foreground is the
  target's mean over the glyph's ink pixels and the best background its
  mean over the paper pixels, in closed form; cost is colour error, not
  bit error. That makes existing sextants and octants far more capable, and
  moves the dominant gap from "shape too coarse" to "needs a third colour in
  the cell" (next paragraph and section 5).
- **Fractional scaling seams.** Adjacent cells with different backgrounds
  show hairline gaps or blends at non-integer scales. The maker and the
  Font Browser render at integer scales only, and the browser tests it.

Parts
that need a third colour in one cell (a coloured iris in an eye cell) are
split across neighbouring cells in the design, or left to the Text style.

**Styles (decided):** *Pixel* (exact bitmaps, the default) and *Text*
(letters as texture, `o O . - ^ ; : ' " ~ < >`, matched perceptually). Both
use the same slots, grid and colour model; Text simply prefers ASCII over
the supplementary glyphs and draws from fewer slot options.

## 5. Filling the gaps by measurement

The set is chosen by measuring the existing one, not by guessing:

1. **Corpus:** a set of original 64 x 64 **true-colour** portraits drawn for
   this project
   (stylised, varied in age, face shape, hair, expression, accessories).
   Original art only: no real person, no photo, no other font's data. It
   gets a provenance entry like any batch.
2. **Baseline:** fit every portrait with the existing glyphs only (optimal
   foreground and background per cell); record the
   residual error per cell and which cells fail tolerance.
3. **Rank:** cluster the residual patches, split into *shape* gaps (detail
   finer than 4 x 4 px) and *colour* gaps (a cell needing three colours,
   which only a better-split glyph or neighbouring cells can fix); for each candidate gap (a slope, a
   brow shape, a shading step) compute the total error removed if a glyph
   for it existed. The ranking is the order in which to draw.
4. **Draw:** the designer draws the top families, from the names and the
   brief, not from the corpus pixels (the clusters say what is missing, the
   designer decides the shape).
5. **Repeat** until the next family's gain falls under a threshold; report the
   existing-first rate (the share of cells filled by existing glyphs),
   mean error, and the worst cell.

This tool lives in this repo (`tools/`, in the build's language, run on the
maintainer's Mac, permissive and few dependencies) and its numbers feed a
**Portrait page** in the Font Browser (`docs/FONT-BROWSER.md`): the corpus
fitted with each glyph source colour-coded (existing, supplementary), the
residual map, the gain ranking, and the Builder's compatibility matrix.

## 6. Where things live

- **This repo:** the glyphs, `portrait-glyphs.json`, the corpus, the fitter
  and gap-analysis tool, the Font Browser page.
- **The portrait maker itself** (UI, saving, export, palettes, sharing) is
  its own app and repository, as the game is. It consumes the font and the
  sidecar; nothing in the font repo depends on it. **It does not convert
  photos**: portraits are built from parts and tuned, not traced from a
  person's image, so no likeness or privacy question arises. Its working
  model is a layered part picker (below).
- The maker's own screen follows the text-mode rules if it is an ansiapps
  app (48 x 25, KEYBOARD and PANELS bottom window).

### The reference: a layered part picker

The maker should work like *Pixelart Portrait Maker* by aamatniekss (itch.io,
a paid Windows tool; facts below are from its public listing, unverified
beyond that, read 2026-11-25). **It is a feature reference only. None of its
art, assets or extracted data is used, copied or traced** (its licence
forbids AI use of its assets in any case, and `CLAUDE.md` rule one applies):
the parts here are drawn from the brief. What is taken is the interaction:

| Reference feature | Here |
|---|---|
| Part categories: ears, hair, jaw, eyes, eyebrows, nose, mouth, beard and moustache, misc (scars, freckles, glasses, horns), skin colour, background colour | The same categories map onto the families in section 3: ears and hair -> Hair, ears, neck; jaw -> Contours; eyes and brows -> Eyes and brows; nose -> Nose and cheek; mouth -> Mouth and chin; beard and misc -> Accessories; skin, hair, eye and backdrop colour -> palette colours per cell |
| A position slider for ears, eyes, brows, nose and mouth | **Cell steps only in v1** (stylised, no vertical phases): eye spacing and a nose or mouth shift by whole cells where the grid has room. Pixel-level positions need phase variants, deferred (below) |
| Full random and soft random | Full random picks every slot; soft random changes a few and keeps the rest; both respect edge-profile compatibility, and a lock per category (the reference lists this only as a future idea) |
| Export, scaling in whole multiples | Export as a text and ANSI file (glyph, fg, bg per cell), and PNG at integer scales of 64 x 64 |

Where the reference has 14 to 28 options per category, the plan's counts
(40 eye-and-brow products, 60 to 90 mouth and chin fragments) are in the same
range; the gap analysis, not the reference, decides the real numbers.

## 7. Decisions (approved by the maintainer, 2026-11-25)

1. **Blocks U+F0A00 to U+F10FF approved** for the seven families in
   section 3, after the game's U+F0000 to U+F09FF.
2. **Stylised proportions:** eyes inside row 1, a 4-row head, no vertical
   phase variants in v1. Pixel-level position sliders are therefore out of
   v1; if the corpus shows the lack, phases (roughly doubling the eyes,
   brows and nose families) are a later, separately approved batch.
3. **Colour model:** one glyph plus a foreground and a background palette
   colour per cell.
4. **No photo conversion.** The maker builds from parts.
5. **Text style allowed:** letters as texture, alongside the Pixel style.
7. **The Builder, not the Fitter, makes portraits** (2026-11-25): a person picks one designed part per slot; the Fitter stays a checking tool. The measured gain of supplementary glyphs for fitting is small, and the part list is sized from the slots instead (`docs/PORTRAIT-PARTS.md`). Ink-only eyes (the same day).
6. **True colour is expected** (2026-11-25): the font stays monocolour (see
   below) and colour is the app's; the maker's cells hold RGB, quantised on
   export.

**No colour-font tables.** The font ships no COLR, CPAL, SVG or bitmap
colour tables: true colour is applied by the renderer to a one-bit mask, so
the font stays small, reproducible, and free of hidden data. The renderer
draws the font with smoothing and anti-aliasing off.

## 8. Dependencies and changes to the roadmap

- **Phase 1 and the legacy set come first:** the maker's "existing first"
  claim is only as good as the blocks, shades, sextants, braille and box
  drawing it can use. **Add octants (Unicode 16) to the Symbols for Legacy
  Computing roadmap item**; check the code points in the coverage report
  rather than trusting this note.
- The Seams and edge-profile checks must exist before contour glyphs are
  drawn.
- Everything here is **untested**: no portrait has been fitted, no glyph
  drawn, and legibility of any face at 1x needs real viewers (roadmap).
