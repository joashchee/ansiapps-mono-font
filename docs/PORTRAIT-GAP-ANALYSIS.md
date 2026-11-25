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
- **A hand-drawn corpus now exists** (`portrait/hand/`, 12 portraits drawn pixel by pixel as text by
  Claude, not by a generator: varied hair, face shapes, ages, expressions, glasses, an eyepatch,
  a scar, freckles, an earring). The loader is `tools/portrait/hand.mjs`; half a face is drawn and
  mirrored one tone darker unless a row is drawn on both halves. **It is small and it reuses a common
  skeleton of face rows** (the same layout of ears, cheeks and jaw), so it is repetitive, which flatters
  any measure that learns from it. It is still the better test of the generator's corpus, below.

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

| | Generated (120 portraits, 3,840 cells) | Hand-drawn (12 portraits, 384 cells) |
|---|---:|---:|
| Within tolerance 20 (RMS per channel, of 255) | 2,705 (70.4%) | 270 (70.3%) |
| Mean error | 15.5 | 14.5 |
| Shape gaps (two colours would do) | 822 | 89 |
| Colour gaps (three or more colours) | 313 | 25 |
| **Upper bound for any two-colour glyph set** | 3,527 (91.8%) | 359 (93.5%) |
| Tolerance 12 / 30 (generated) | 47.1% / 86.8% | |

- **The two corpora agree on the baseline**: 70% of cells are reachable with what exists, and 92-94%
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

## What the glyphs to draw would buy

Masks are chosen greedily, each the one that brings the most failing cells inside tolerance after the
ones before it. Three counts of how many shape-gap cells a set of masks fixes:

| Masks drawn | Chosen and counted on the generator's first 80 portraits | Counted on its other 40 (unseen) | **Counted on the hand-drawn portraits** | Chosen and counted on hand-drawn portraits (4-fold) |
|---:|---:|---:|---:|---:|
| 10 | 17% | 15% | **1%** | 24% |
| 25 | 31% | 21% | **1%** | 26% |
| 50 | 46% | 35% | **6%** | 34% |
| 100 | 67% | 49% | **8%** | 34% |
| all that help | 90% (279) | 64% | **10%** | |

- **The ranking learned on the generator does not transfer.** The masks it chose fix 10% of the
  hand-drawn shape gaps, against 64% on its own unseen portraits. The generator's contours are the
  generator's. **Do not draw glyphs from the first ranking.**
- **The hand-drawn ranking is not a good answer either**, only a better question: twelve portraits
  that share one skeleton of face rows make a few masks look very good (24% from ten masks) because
  the same cells repeat. It needs more portraits, drawn with different skeletons, before it ranks anything.
- What holds in both corpora: **the first ten or so masks are worth most, and the curve is long-tailed**:
  the plan's 420 to 610 glyphs is not supported by anything measured here.

## The colour gaps

313 generated cells (8%) and 25 hand-drawn ones hold three or more colours; no glyph fixes those. With
ink-only eyes only 87 of the generated colour gaps are eye cells. The other colour gaps are mouth (81),
jaw (55), cheek (37) and nose (28): a lip, the teeth and the skin are three colours. The options are in
the plan: a better split across neighbouring cells, or the Text style.

## What follows from it

- **More hand-drawn portraits with different skeletons** before ranking any glyph: 30 to 40, varied in
  head shape, size and layout (not only the stylised proportions of the plan). That is the next item.
- **Draw nothing from the rankings yet.** The first ten masks look robust in the sense that both
  corpora have a short head to the curve, but their shapes are not established.
- **The eye is the hard cell** (mean error 35 to 43 even ink-only). The Eyes and brows family needs
  a design pass of its own, in glyphs, by looking at the visual check, not by ranking.
- Still to build, per the roadmap: the edge-profile and Seams checks the contours need, the Font
  Browser Portrait page, and a run with the supplementary glyphs in to measure the existing-first rate.
