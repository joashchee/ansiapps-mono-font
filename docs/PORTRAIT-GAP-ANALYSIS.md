# Portrait gap analysis (first run 2026-11-25, second the same day)

The measurement of `docs/PORTRAIT-GLYPHS.md` section 5, run with `npm run portrait`
(`tools/portrait/`). Data: `portrait/gap-report.txt`, `portrait/gap-analysis.json` (each ranked
mask has a thumbnail), `portrait/corpus-sheet.png` (40 generated portraits), `portrait/visual-check.png`
(six hand-drawn and six generated portraits, each beside the same portrait drawn with the existing
glyphs: **look at this one**) and the hand-drawn portraits in `portrait/hand/`.

## Decisions and what changed in the second run

- **Eyes are ink-only (decided by the maintainer, 2026-11-25):** a dark lid line and a dark pupil on
  the skin, no white and no iris colour. The generated corpus was changed to draw eyes that way; eye
  colour gaps fell from 216 to 87 cells and the share of eye cells within tolerance rose from about
  0% to 10 and 18%. Eye cells still mostly miss tolerance: skin tones, the brow and the lid are more
  than two colours, and the fitted eyes in the visual check are the weak point (an eye is a few
  pixels, and the best glyph in its cell blurs or drops it).
- **A hand-drawn corpus now exists** (`portrait/hand/`, **25 portraits** drawn pixel by pixel as text by
  Claude, not by a generator: the first 12 share a skeleton of face rows; the next 13 were drawn to
  differ in layout on purpose: a small head with much backdrop, a face cropped by the frame, a long narrow
  face, a wide squat head, a three-quarter view, a bald elder, a baby, an afro, a knight's helm, an elf,
  an orc, a hooded figure, a dwarf with a beard to the bottom of the frame). The loader is `tools/portrait/hand.mjs`; half a face is drawn and
  mirrored one tone darker unless a row is drawn on both halves. **It is still small** (25), and half
  of it still draws a face on the plan's grid; it is the better test of the generator's corpus, below.

## Approved targets (2026-11-25)

The maintainer looked at `portrait/visual-check.png` and found the portraits on the left (the
originals) far better than their fitted counterparts on the right, and approved the portraits as targets:
the hand-drawn set in `portrait/hand/` and the generated corpus. The fitted side is the measure of what
the existing glyphs cannot do.

## Caveats

- **The corpus is synthetic.** 120 stylised 64 x 64 true-colour portraits made by a seeded generator
  (`tools/portrait/corpus.mjs`): cel-shaded pixel art, light from the upper left, eyes and brows
  inside the cells of the plan's grid (columns 2 and 5 of row 1), nose and mouth inside the 16 x 16
  tile at columns 3 and 4. Every contour in it is one that generator draws, so the **shapes
  it asks for are the generator's, not a person's**. It is original (no photograph, no real
  person, no other font's data) and the same seed gives the same portrait, but it is not
  hand-drawn portraiture. The hand-drawn corpus (above) is the better measure and is too small to replace it yet.
- **Tolerance is a choice**: a cell is within tolerance at an RMS colour error of 20 (of 255) per
  channel. Looser or tighter changes every share (below).
- Not tested with any person: whether a fitted portrait is recognisable at 1x is untested.
  The existing-first rate and edge penalties need supplementary glyphs, which do not exist yet.

## What the existing glyphs do

Every cell of every portrait is fitted with the best of 1,631 existing glyphs (text, symbols, blocks,
shades, quadrants, sextants, octants, braille, box drawing) and its best foreground and background
colour (the mean over the glyph's ink pixels and over its paper pixels).

| | Generated (120 portraits, 3,840 cells) | Hand-drawn (25 portraits, 800 cells) |
|---|---:|---:|
| Within tolerance 20 (RMS per channel, of 255) | 2,705 (70.4%) | 558 (69.8%) |
| Mean error | 15.5 | 14.1 |
| Shape gaps (two colours would do) | 822 | 188 |
| Colour gaps (three or more colours) | 313 | 54 |
| **Upper bound for any two-colour glyph set** | 3,527 (91.8%) | 746 (93.3%) |
| Tolerance 12 / 30 (generated) | 47.1% / 86.8% | |

- **The two corpora agree on the baseline**: 70% of cells are reachable with what exists, and 92-93%
  is the most any glyph with two colours could reach.
- **The letters add three cells in 3,840**: the existing set is, in effect, blocks, shades, quadrants,
  sextants, octants and braille.

## Where the cells fail (generated corpus, share within tolerance, mean error)

| Row | Columns 0 to 7 |
|---|---|
| 0 hair | 97% . 83% . 63% . 82% . 81% . 72% . 81% . 95% |
| 1 | side 91% . cheek **29%** . **eye 10%** . bridge 72% . bridge 64% . **eye 18%** . cheek 48% . side 91% |
| 2 | side 94% . cheek 47% . cheek 73% . nose 82% . nose **46%** . cheek 85% . cheek 76% . side 93% |
| 3 | neck 97% . jaw 91% . jaw 52% . **mouth 48%** . **mouth 45%** . jaw 55% . jaw 96% . neck 98% |

The hand-drawn set shows the same places (its eye cells 8% within tolerance, the cheeks beside them
25 and 33%, mouth and jaw 25-58%); hair edges, backdrop, sides and neck are fine in both.

## What glyphs to draw would buy

Five ways of choosing glyphs, each counted as the share of the hand-drawn corpus's shape-gap cells
(188 of 800) that end within tolerance. Only rows 2 to 5 are tests on portraits the glyphs were not chosen on.

| Glyphs drawn | Chosen on the generator's portraits | Chosen on hand-drawn (4-fold) | The plan's vocabulary, chosen on 3 folds (4-fold) | Same vocabulary, chosen and counted on all |
|---:|---:|---:|---:|---:|
| 10 | 1% | 10% | 12% | 19% |
| 25 | 1% | 13% | 13% | 28% |
| 50 | 4% | 15% | 16% | 33% |
| 100 | 7% | 24% | 18% | (saturated at 62 cells, 33%) |
| 200 | 7% | 24% | 18% | |

The vocabulary is 1,219 candidates made from geometry, learned from no portrait: straight edges at slopes
(1:4, 1:2, 1:1, 2:1, 4:1 and the mirrors) in every half-pixel position, thin lines, discs and rings of radius 4, 8
and 16, and ordered-dither fills. Of the cells it fixes on the corpus, edges give 50, discs 7, lines 5, rings none.

- **Nothing learned on one corpus carries to another.** The generator's ranking fixes 8% of the hand-drawn
  shape gaps (64% of its own unseen portraits). The first 12 hand-drawn portraits gave 24% from ten masks;
  with 25 portraits of different layouts the same test gives 10%, so the earlier figure was leakage from a shared skeleton.
- **No set of 100 to 300 glyphs, learned or systematic, fixes more than about a quarter of the shape gaps** on
  portraits it has not seen. That is about 45 of 800 cells: **about 5 points of cells within tolerance, from
  70% to 75%**, for 100 glyphs. The shape gaps are mostly contours specific to a cell (a nose's side, a cheek
  against a collar, a mouth corner), not a short list of slopes.
- **What this does and does not say.** It says the *Fitter* (approximate: take any 64 x 64 image and
  find glyphs) cannot be made good by a modest set of supplementary glyphs; its error is spread over
  too many different cells. It does not say the *Builder* (exact: pick one part per slot and compose) is
  pointless: a part set drawn as designed parts, with edge profiles so they join, is a different job, and no
  measurement here tests it. Nor does it say the existing glyphs are enough: the visual check shows what they lose.
- **The plan's 420 to 610 glyphs has no support from this analysis for fitting.** Any glyph count should come
  from the Builder's design (how many brows, eyes, noses, mouths a maker needs), not from gain.

## The colour gaps

313 generated cells (8%) and 25 hand-drawn ones hold three or more colours; no glyph fixes those. With
ink-only eyes only 87 of the generated colour gaps are eye cells. The other colour gaps are mouth (81),
jaw (55), cheek (37) and nose (28): a lip, the teeth and the skin are three colours. The options are in
the plan: a better split across neighbouring cells, or the Text style.

## What follows from it

- **Decide Fitter or Builder before drawing a glyph.** If portraits are made by the Fitter from any image, the
  supplementary glyphs buy about 5 points at 100 glyphs and the plan should say so. If they are made by the
  Builder from parts (the plan's section 4 and the part-picker of section 6), the parts are designed, not
  ranked, and the first piece of work is the part list and the edge profiles, with the corpus used to check
  that every portrait in it can be assembled. A decision for the maintainer.
- **Eyes and the cells beside them stay the weak point** in both corpora (eye cells 8 to 24% within
  tolerance, cheeks beside them 25 to 56%). The Eyes and brows family needs a design pass of its own, by
  looking at `portrait/visual-check.png`.
- **More portraits help the baseline and the colour-gap count, not the ranking**: the ranking has no stable
  head to learn from. 25 is enough to say that; 40 would not change it.
- Still to build, per the roadmap: the edge-profile and Seams checks the parts need, the Font Browser
  Portrait page, and a run with supplementary glyphs in to measure the existing-first rate.
