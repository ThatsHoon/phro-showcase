# blueprint

One sheet of cyanotype paper on a dark drafting table. Everything is pale line work on uneven Prussian blue, drawn in the order a draughtsman works, with the drawing's own conventions (centre lines, hidden lines, hatching, dimensions, balloons, a title block) doing the telling; the camera reads the sheet from above. Ported from Lemo-Opuscar `styles/blueprint/demo` (MIT): `paper.js` and `draw.js` are the demo's files (`draw.js` with its font table changed), `sheet.js` is cut out of the film's sheet furniture. The film's machine, timeline, notes, revision cloud, rain, voice and sound are not here. The style's own document is `STYLE.md` beside this file: read §2 (line weights, painter's order), §5 (drafting order) and §9 before drawing.

## Engine

| File | What it gives |
|---|---|
| `draw.js` | the drafting engine on three canvases (`inkC` white = line, `fxC` shadow / wet / stamp channels, `ovC` overlay). `setCam({ x, y, z })` and `proj.k` (0 flat elevation, 0.5 oblique) set the view; `clear()` starts a frame; `S(x, y, d)` is sheet point to screen. `line(pts, { w, dash, closed, u, d, v })` strokes a polyline up to draw-on progress `u` with a glowing nib; `solid(pts, { th, d0, u })` fills with paper first so it hides what is behind, and extrudes along the depth axis; `hatch`, `dim(p1, p2, off, label, { u })`, `balloon(from, to, n)`, `arrow`, `text(str, x, y, { size, u, align, font })`, `nibs()`; shapes `rect`, `circ`, `ell`, `xf`, `gearPts`; `LW` the four line weights; `fxShadow`, `fxWet`, `fxUnshadow` |
| `paper.js` | `makePaper(canvas, w, h)` (WebGL2) returns `comp(inkC, fxC, ovC, { sheet: [SW, SH], cam, seed })`: procedural paper in sheet coordinates, folds, bleached edges, ink bleed, wet stains, shadows, the stamp colour, the table around the sheet; `roll` unrolls the sheet |
| `sheet.js` | `SW`, `SH` the sheet size; `border(u)`; `titleBlock({ title, by, date, no, scale, sheet, status, u })`; `table(title, head, rows, u)`; `wrap`; `handShadow(x, y, a)`; `stamp(x, y, s, a, word)` (returns its screen box); `textBox(str, x, y, o)` the screen box of lettering, for `read()` |

A frame: `setCam`, set `proj.k`, `clear()`, draw back to front, `nibs()`, `comp(...)`, then print the WebGL canvas into `g`. The starter runs the paper pass at three quarters of the frame and scales it up, which keeps one `check` near two minutes in software; pass `cam` with `z` multiplied by the same factor.

## Words

Lettering is `text()` on the ink canvas, in sheet units, revealed left to right by `u` with the nib at its head, so it is part of the drawing and takes the paper's softness. It is `"Noto Sans KR"` (the demo's hand-lettering font is not installed), so Korean and Latin share one face. Register it once `u` reaches 1: `read(id, str, ...textBox(str, x, y, o))`. Screen size is `size * cam.z`: at `z` 0.66 a label needs `size` 44 or more to pass 28 px, a main line 68 or more. Title-block fields use `"Liberation Sans"`. The stamp word is registered with the box `stamp()` returns.

## Moves

| Move | The picture | It says | Built with |
|---|---|---|---|
| drafting order | centre lines, then outlines, detail, hatching, dimensions, labels, a layer per beat | this is how it is built | `u` per layer on `line`, `solid`, `hatch`, `dim`, `text` |
| projection as camera | the flat elevation gains depth and the thing stands up from the paper | from plan to object | `proj.k` 0 to 0.5, `solid` with `th` |
| live dimension | a dimension line follows a moving part and its number changes | how far, how much, measured | `dim` between moving points with a computed label |
| hidden line | a part that goes inside a housing turns into short dashes | what happens inside | `line(..., { dash: 'hidden' })` after the `solid` that covers it |
| exploded view | parts leave along the depth axis one after another and click back | what it is made of | `d0` per part animated, balloons riding with them |
| section sweep | a cutting-plane line crosses a housing and hatching follows it | inside against outside | `line` with `dash: 'phantom'`, `hatch` with `u` |
| stepping mechanism | gears advance one tooth per beat and really mesh | it runs | `gearPts` with a stepped angle and a computed phase |
| fig. rewrite | "FIG. 1" is struck through and "FIG. 2" lettered beside it | the next stage | `text` with `u`, a `line` through the old one |
| the stamp | one red word lands on the status field with a small bump | the verdict | `stamp`, a 7 px camera bump decaying in 0.06 s |
| hand revises | the shadow of a hand and pen crosses the sheet and a line appears under the nib | a person changes the design | `handShadow` following a `line` head |

## Camera

Straight down on the sheet, never tilted. A medium on the figure with empty sky on one side for lettering; a track along the path of force; a cut to a close-up twice as near; a locked frame while something is revised; a pull back until the title block is in frame; a lateral pan from one figure to the next. Zoom in log space. Keep the figure about `960 / z` units from any sheet edge that will be framed, or the table shows.

## Motion numbers

- Line widths in sheet units: 3.2, 2.0, 1.25, 0.9; on screen they scale with `z^0.65`.
- A layer draws on in 0.4 to 0.9 s, items inside it staggered; lettering in about 0.3 s.
- Gears step one tooth at a time with an ease-out over the first third of the step.
- Depth turns in about 0.55 s. A part settles with one small overshoot.
- Failure is slow (about 1.5 s of sagging); joy is a snap with an overshoot.
- The stamp arrives 1.5 times too large and settles in two frames.

## What breaks it

A second hue besides the stamp; shaded or rendered 3D; lines of one weight; outlines stroked without paper fill first (everything shows through); line widths not scaled with zoom; the figure against a sheet edge; lettering over a line; the stamp used more than once; fades instead of draw-on.

## Fonts

`"Noto Sans KR"` 400 for lettering and numbers, `"Liberation Sans"` 700 for title-block fields and the stamp, `"Liberation Mono"`, `"Liberation Serif"` for a signature.
