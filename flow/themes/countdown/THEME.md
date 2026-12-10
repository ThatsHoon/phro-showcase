# countdown

Real time, cut as a split screen. One run of a job with a known zero is shown in cells on near-black: every cell is a capture of the same second, a clock ticks in fixed digit slots, and the number of cells grows as zero nears. At zero the cells slide to their tiles of the full frame and dissolve into one picture, a warm flash goes off and the clock block inverts to orange with a dark T+. The cut is the edit; nothing moves for decoration. Ported from Lemo-Opuscar `styles/countdown/demo/index.html` (MIT): the drawing helpers were cut out of the film page into `engine.js`; the NASA footage, transcript, score, checklist, document and profile cells are not here. The style's own document is `STYLE.md` beside this file; §6 (edit grammar) and §8 (native moves) matter most.

This theme is made of material. A real flow loads the project's own captures (screens of the run, terminal recordings, dashboard frames) with `loadImage` from `/core/flow.js` in `setup` and passes each Image as a cell's source. The starter has none, so it draws plain grey interfaces made of bars, each marked `PLACEHOLDER`: they show where captures go and are not to be shipped.

Load it as `import * as K from '/themes/countdown/engine.js'`. Units are frame pixels (1920x1080, `wide`).

## Engine

| File | What it gives |
|---|---|
| `engine.js` | `C` palette, `F` families, `FONTS` for `defineFlow`; `TR`, `POP`, `MERGE` durations; `grid(cols, rows)` cell rects with 24 px margin and 8 px gutter |
| | `layoutAt(keys, t)`: layout keyframes `[{ t, cells: { id: rect }, dur }]` to rects; staying cells interpolate, new cells open from their left edge, leaving cells close to the left |
| | `cell(g, read, c, src, meta, t)`: one cell with its source, vignette, border, camera chip, sync badge and the orange landing flash |
| | `source(g, src, r, t, focus)`: an Image (graded and cover-cropped) or a function `(g, r, t)` |
| | `clock(g, read, r, M, { strip, hands, over })`: the clock block with control strip, dropping digits, tenths and the ten-segment bar; inverts at `M >= 0` |
| | `chip`, `badge(g, x1, y, 'sync' / 'window' / 'restored')`, `standby(g, r)`, `flag(g, read, id, r, t, t0, ko, en)` |
| | `manyIntoOne(g, t, t0, cells, one)`, `flash(g, t, t0)`, `plateShade(g)` |
| | `placeholder(kind, seed)`: the starter's stand-in screens (`queue`, `log`, `work`, `result`) |

## Words

The control strip carries the story's steps in Korean (`"Noto Sans CJK KR"` 700, 30 px) and registers them. Event flags are 40 px and register once they have slid in. Camera names in chips are 30 px but treated as texture (pass `readName: true` to `cell` when a name must be read). Clock digits are not registered: they change every tenth. Text that is printed in a capture is picture, never our type.

## Moves

| Move | The picture | What it says | Built with |
|---|---|---|---|
| many into one | at zero every cell slides to its tile of the frame and dissolves into one full picture, with a warm flash | everything converged on this result | `manyIntoOne`, `flash` |
| clock inversion | the clock block flips from dark with orange T− to orange with dark T+, the header turns to elapsed time | the moment has passed; now it counts up | `clock` with `M >= 0` |
| control strip | segments in the clock header; the active one fills orange on its hand-over | who or which stage holds the job now | `clock` `strip` and `hands` |
| the grid fills on the count | dashed standby slots open one camera each on a tick | more is happening as zero nears | `standby`, layout keys with `dur: POP` |
| sync badge | a badge on each cell says synced, same window (hatched) or re-timed | this picture is honest about its time | `badge` |
| event flag | an orange bar slides in at the bottom of a cell on its call | this just happened, here | `flag` |
| re-layout on a call | cells interpolate their rectangles in 0.34 s, new ones open from the left | the edit is the layout | `layoutAt` |
| second countdown | after zero a smaller clock counts to the next milestone | what comes next, and when | a second `clock` with its own `M` |

## Camera

There is no camera. Cuts are layout changes, and each lands on a tick or an event of the run. Hard cuts only between full-screen sources. No push-ins on a capture to fake motion, no dissolves except inside many into one, no page turns.

## Motion numbers

- Screen time equals event time: one mapping `M = t − T0` for the whole flow.
- On each whole second the new digits drop 14 px in 0.12 s (ease-out); the sub-second bar empties one segment per 0.1 s before zero and fills after.
- Re-layout 0.34 s `easeInOutCubic`; a grid slot pops in 0.30 s; a new cell flashes a 3 px orange border for about 0.2 s.
- Many into one takes 0.42 s; the flash peaks at `rgba(255,248,236,.7)` and decays with tau about 0.11 s; the clock block flashes white and settles in about 0.4 s.
- Hand-over: the segment fills over 0.3 s with a 0.6 s warm flash on the block. Flags slide in over 0.26 s.

## What breaks it

Time that jumps or runs fast; cells showing different moments without saying so; a layout change that lands on nothing; centred title cards and words filling the cells (that is a slide deck); rounded corners, shadows, 3D; a second accent colour; proportional digits that jitter; a static full screen with nothing new for more than a second or two; placeholder screens left in a shipped flow.

## Fonts

`"Liberation Sans Narrow"` 700 for the clock (the demo's condensed face is not installed), `"DejaVu Sans Mono"` for codes and small English, `"Noto Sans CJK KR"` 500 and 700 for Korean.
