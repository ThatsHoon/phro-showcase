# crayon-world

A small world built in 3D and drawn again in wax crayon twelve times a second, as a child would draw it: outlines in one dark crayon, bowed scribbled rows of colour that spill past the line, white things left as paper. The 3D render is never shown; it only tells the crayon where each shape is, so the camera can fly or walk through the place with real depth while every frame stays a drawing on the same sheet. Ported from Lemo-Opuscar `styles/crayon-world/demo` (MIT; style and demo by 2nd1st): `npr.js`, `crayon.js` and `gl.js` are the film's engine, unchanged; the frame loop, the camera helpers and the child's shape builders are cut out of the film's `film.js` into `engine.js`. The film's village, garden, people, butterfly, words, score and sign-off are not here. The style's own document is `STYLE.md` beside this file: read §1, §2 (a region is a drawing recipe), §6 and §9 before drawing.

## Engine

| File | What it gives |
|---|---|
| `npr.js` | `region(o)` a drawing recipe (`col`, `p` pressure, `ang` hatching angle, `gap`, `w`, `over`, `ow` outline width or 0, `grp` bg / ch / fg, `shade` a denser pass on the dark side, `cross`, `nofill`); `mesh(geo, reg, side)`; `makeNPR`, `snap` (the hidden half-size render: region id, light, depth), `shapes` (marching-squares rings per region), `silhouette`; at most 255 regions |
| `crayon.js` | the stroke engine on Canvas2D pressure layers: `fill` (scribbled rows anchored to the object, `hand`, `cross`), `line`, `dab`, `text`, `ellipse`, `handCircle`, `bez`, `smooth`, `xf` |
| `gl.js` | `makeComp(canvas)`: the WebGL2 compositor where wax sticks to the paper tooth (`begin`, `knock`, `crayon`, `finish`; also `wash`, `wet`, `image`, `quad`, unused here) |
| `engine.js` | `makeWorld({ scale })` → `frame(scene, cam, t, { pose(q), band, doodle, line, paper, vig, key })` draws one crayon drawing and returns it as a 2D canvas, `step(t)`; `cr(keys, t)` Hermite camera spline at rest at both ends, `ease`, `follow` (a lagged direction); `project(cam, p)`; builders `house`, `tree`, `flower`, `box`, `cyl`, `sph`, `put`, `grp`; `BOX` the film's twelve crayons, `PAPER`; `words(g, read, id, str, x, y, reveal, o)` |

Everything is drawn at 1920×1080 (the engine's constants). Pose the scene inside `pose(q)`, where `q` is `t` stepped to twelve drawings a second, so the camera and the drawing step together. `band: { regs, edge, thin }` keeps the listed regions (fills and outlines) below a ragged line across the frame and leaves the paper above it blank: that is where the words go.

Software rendering: the strokes are drawn at full size, but the starter composites the wax at two thirds (`makeWorld({ scale: 2/3 })`, the paper grain kept at its screen size) and scales it up; each group with nothing in the drawing is skipped (every layer is a full-frame upload); and each drawing is kept by its step, since a drawing depends on the step alone (pass `o.key` when one step draws two pictures, as in a cut). Without these one `check` ran past the page's time limit.

## Words

Printed on the page in the outline colour, written in a character at a time on a patch of paper the scene leaves blank (`band`), never in a bubble, a box or over colour. `words` draws them on the flow canvas after the drawing and registers them once fully written. No handwriting face with Korean is installed, so Korean is set in `"Noto Sans CJK KR"` 500 with the engine's per-letter hand jitter turned off; a flow that has a Korean handwriting face should use it.

## Moves

| Move | The picture | It says | Built with |
|---|---|---|---|
| the camera is someone | a first-person flight or walk; we are never shown, only what the world does around us | this is from the thing's own point of view | `cr` keys with a bob, gaze through `ease` or `follow` |
| passing, not pointing | clues slide by at the speed of the shot, never stopped at | the history, the context, without a lecture | props placed along the camera path |
| arrival at rest | the spline comes to rest at the destination, which fills a third of the frame | it got there; this is where | the last `cr` key, a hold |
| a thing answers | at the stop, one prop reacts once with an overshoot (a flag up, a door open, a light on) | the result | `back`/spring on a mesh's rotation in `pose` |
| cut to the other's eyes | a hard cut to another person's view, showing what the first camera was | the reveal; the reply | a second camera, a cut on a step |
| blank paper for words | colour stops at a ragged line, the words are written on the paper above it | the line that matters | `band`, `words` |
| wind | flowers sway from the base, washing swings, clouds drift | the held frame is alive | rotations in `pose` from `q` |
| rising over the place | the camera climbs until the place is seen whole | leaving, or the whole map | `cr` keys rising, a wider look |

## Camera

First person is native: the gaze leads, lags a little behind a moving subject, skims low over grass or roofs, rises over the place, rides something that sways. Paths are splines in time that start and end at rest, the gaze is smoothed as a direction, never as a look-at point near the lens. Changes are cuts or camera moves; no dissolves and no motion-blurred whips. Keep a held subject at least a quarter of the frame height and the paper free where the words will go.

## Motion numbers

- Twelve drawings a second; a still object keeps its strokes (no boil, `BOIL.amp` 0), it changes only when it or the camera moves.
- A gaze follows with a lag of about 0.3 to 0.38 s (`follow`, `tau`).
- In the film a line of words was written in over about 1.1 s, the second line 1.4 s after the first, each held at least 1.8 s.
- Repeated actions use two key drawings (wings, steps); wind sways of a few hundredths of a radian.

## What breaks it

Shading gradients, fog or a smooth toon look; a black outline or more than about a dozen crayons; hatching recomputed every drawing (heavy boil); the camera passing inside a hill or a roof; a smoothed look-at point near the camera whipping the view; outlines along the frame edge; words in a box or over colour; uncoloured outlines left floating on blank paper; anything too small to trace flickering in and out (draw it as a 2D doodle instead).

## Fonts

`"Noto Sans CJK KR"` 500 for Korean. The film used Long Cang (Chinese) and Patrick Hand (Latin), which are not installed.
