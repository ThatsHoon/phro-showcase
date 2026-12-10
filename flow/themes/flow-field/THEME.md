# flow-field

Warm chart paper covered by thousands of thin ink streamlines, each one computed from a field the flow writes as a function. Darker strokes run along the lines at the local speed, the lines take colour from one ramp as the magnitude crosses thresholds, and they bend where the field meets ground. Under them a printed world (paper, sea tint, umber land, a double coastline) is seen by a perspective camera. Ported from Lemo-Opuscar `styles/flow-field/demo` (MIT). The demo's typhoon, its track, its map of the South China Sea, voice and subtitles are not here. The style's own document is `STYLE.md` beside this file: read §2 (how the lines are made), §5 and §9 (what makes them flicker) before drawing.

## Engine

| File | What it gives |
|---|---|
| `camera.js` | `makeCam({ tx, ty, dist, tilt, head, fov, roll }, W, H)`: a camera over the ground plane with `project(x, y, z)`, `ray`, `footprint`, `rowAt`, `ppkRef` (pixels per world unit at the target). Unchanged from the demo |
| `wind.js` | `drawLines(g, cam, field, o)`: the streamline engine (world-fixed seeds per level of detail, fixed-step integration, running strokes, batched drawing). `makeRamp([six thresholds])`, `stepOf(ramp, v)`, `rgb`, `RAMP_COLS`. `makeClock(camAt, dur)` gives `phiAt(t)`, the flow clock that keeps strokes at one screen speed while the camera changes height |
| `field.js` | Parts of a field and `compose(...)`: `stream({ u, v })`, `vortex({ x, y, vmax, rmax, B, rout, inflow, spin })` (the Holland profile: calm centre, strongest at `rmax`), `sink({ x, y, pull, r0 })`, `ground(grid, { drag, steep })` (land slows the flow and high ground turns it aside; put it last). Parts read plain objects, so change the numbers from `t` before drawing |
| `chart.js` | The printed world. `makeGrid(x0, y0, x1, y1, cell, h)`, `hills(seed)`, `heightAt`, `slopeAt`, `contour(grid, level)`. `makeGround(W, H, grid, scale)` is the WebGL2 pass (paper, depth tint, land wash, hill shading, hatching); print its `canvas` into `g`. `coast`, `relief`, `graticule` are vector layers; `haze(g, cam)` hides the horizon; `makeFibre(W, H)` and `finish(g, fibre)` lay paper fibre and a vignette over the finished frame |
| `overlay.js` | `makeOverlay(g, read)` each frame: `stext` (screen text with a paper halo), `ptext` and `plane` (text printed on the ground), `pin` (a ring on a ground point, a leader, lines of text), `cartouche` and `panel` (paper fill, double rule), `symbol` (the mark at a centre). `FONT`, `FONTS`, `INK`, `VERM` |

The demo's files were changed as their header comments say: the field is passed in instead of imported, the ground takes one height grid in world units built in code (the demo's ETOPO1 grids are not in the library clone), and text is reported through the flow's `read`.

Order of a frame: ground, graticule, relief, coast, `drawLines`, `haze`, printed and pinned text, `finish`.

## Words

Korean and Latin are set in installed serif fonts, in ink, and live in the world: a name is pinned to a ground point with a leader, a reading sits beside what it measures, a legend is a cartouche. Give `id` to text that must be read; it is registered once its alpha reaches 0.9. Text over strong lines needs the halo (`halo: 6` or more) or a place beside the feature.

## Moves

| Move | The picture | It says | Built with |
|---|---|---|---|
| the field organises | parallel lines start to turn round one point, tighten into a spiral, climb the ramp, and a calm core opens | scattered work pulled into one process; something forming | `vortex` with `vmax`, `rmax`, `B` rising with `t`; `mask` fading the core |
| ground twists the lines | lines kink at a shore, slow over land, part round high ground | a flow meeting a rule, a limit, a blocked path | `ground(grid)` last in `compose`; `coast`, `relief` |
| the ramp crosses a threshold | lines change colour exactly where the magnitude enters the next step; the legend has the same colours | a level reached, a limit passed | `makeRamp` with thresholds that mean something; a `panel` legend with a pointer |
| beads on a track | a dashed path draws on with one bead per record | a history, a route, one record per stop | canvas dashes through `cam.project`, beads coloured with `stepOf` |
| the printed verdict | a cartouche prints row by row, holds, a pointer climbs and stops on one row | a measurement judged against a scale | `cartouche` or `panel`, `ptext`, a pointer eased to the row |
| the grazing pass | the camera skims the surface and the strongest lines stream past in front | force, contact, being inside it | `tilt` near 66, small `dist`, `lift` in `drawLines`, `haze` |
| the field relaxes | the spiral opens, the core fills, colour drains back to ink | load falling, a job finished, calm after | the vortex numbers falling; `bright` towards 0 |
| two fields, one chart | two centres on one sheet, the lines between them deciding which way to go | competition, routing, a hand-over | two `vortex` or `sink` parts in one `compose` |

The starter shows *the field organises*: a calm stream past a coast (받기), a centre that spins up while the lines turn vermilion (처리), and a core that opens with the result marked in it (결과).

## Camera

A real perspective camera over the plane, always moving a little. High oblique push over a calm field (scale), orbit while descending (something organising), pull-up to the whole sheet with north up (the path), near-nadir lock with a slow creep (reading), dive to a grazing pass (force), top-down follow of a moving feature, long pull-back (the whole story). Tilt up to about 66 degrees and call `haze`. Changes of place are camera moves, never fades. Print text on the plane only for near top-down views; on low cameras pin it.

## Motion numbers

- Strokes run at 60 to 300 px/s; `makeClock` holds about 95 px/s at the target.
- Seed spacing about 36 px (the starter uses 40) and a half-length of 4 spacings give lines about 6 px apart.
- Rotate the camera slower than 20 degrees per second; line widths stay at 1 px or more.
- Every change is continuous in `t`: the field, level weights, fades, the camera. Story time may run fast but never backwards.
- During a hold the camera keeps creeping and the strokes keep running.

## What breaks it

Anything discrete that changes with `t` flickers: seeds placed in screen space, a step count that varies, lines stopped by collision, a level switched on or off. A vortex placed by eye with no model behind it reads as decoration. Convergent fields pile lines into black knots: fade the calm core with `mask` and keep `HL` moderate. A rainbow ramp or any glow turns the engraving into a weather app. Text across the strongest lines is lost. A hard horizon line.

Cost: one frame integrates several thousand lines in JavaScript and runs one full-screen WebGL pass. The starter renders the ground at half size (`makeGround(W, H, grid, 0.5)`) and its `check` took 1 min 46 s on a busy machine; a flow with a wider or more tilted view should raise `spc` before it adds lines.

## Fonts

`"Noto Serif CJK KR"` 600 and 700 for Korean, `"Liberation Serif"` roman and italic for Latin and water names, `"Liberation Mono"` 700 for readings. The demo's Noto Serif SC, Newsreader and IBM Plex Mono are not installed.
