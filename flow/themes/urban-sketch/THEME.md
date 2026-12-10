# urban-sketch

A sketchbook page drawn on the spot: a thin sepia fineliner line that wobbles, overshoots its corners and skips now and then, with loose transparent watercolour laid over it slightly out of register, on warm cream cold-press paper whose edges break up into dabs. Ported from Lemo-Opuscar `styles/urban-sketch/demo` (MIT). `engine.js` and `poses.js` are the demo's files, unchanged under a credit header; the demo's park (`world.js`), its timeline, sound and fonts are not here. The style's own document is `STYLE.md` beside this file: read §2 (materials), §5 (motion) and §9 (pitfalls) before drawing.

## Engine

| File | What it gives |
|---|---|
| `engine.js` | the pen: `penStroke(pts, o)` builds a fineliner stroke, `drawPen(ctx, st, p, col, alpha, from)` draws it on (`p`) or erases it from the tail (`from`), `rasterPen` bakes it with its draw time into the static layers |
| `engine.js` | the water: `wash(ctx, poly, rgb, o)` (rough edge, glazed layers, dried rim, offset), `reserve` (back to paper), `dab`, `foliage(ctx, crowns, o)`, `LEAF` |
| `engine.js` | the page: `arrivalField(W, H, gw, gh, sources, o)` (when colour reaches each cell) and `compositor(canvas, layers)` → `draw({cx, cy, z, rot}, t)`, a WebGL2 shader that multiplies paper × wash revealed by arrival with a wet front × ink revealed in stroke order |
| `engine.js` | things that move: `drawPrims(ctx, prims, { color, ink })` over knock / wash / ink primitives, `sketchShape(ctx, poly, rgb, o)` for any shape in one call, `figure(look, pose, place, o)`, `hat`, `bike`, `handwrite(ctx, text, x, y, size, p, { font })` |
| `engine.js` | small helpers: `rng`, `n2`, `fbm`, `hex`, `mix3`, `rgba`, `ellipse`, `rough`, `spline`, `resample`, `INK`, `PAPER`, `R3` |
| `poses.js` | `LOOK` (a few people) and poses for `figure`: `sit`, `stand`, `walk`, `run`, `cycle`, `wave`, `dive`, `prone`, `mixPose` |

The page is built once in `setup`: a colour canvas (white = no pigment), two ink layers with their draw-time layers packed into byte arrays, and an arrival field. `compositor` turns them into one WebGL canvas. In the starter that canvas is 2/3 of the frame (`GS = 2/3`; pass `z * GS` as the zoom) and is printed into `#c` with `drawImage`; anything that moves (the one coloured thing, drawn forces, handwriting) is drawn on `#c` afterwards through the same camera transform. Things that boil (wobble and wash seeds changing 12 times a second) are rebuilt once per twelfth of a second and kept in a `Map`. A world of 2560 × 1440 builds in about two seconds; one `check` takes 45 to 55 s here.

## Words

All words are handwriting on the page and move with the camera, written on left to right (`handwrite` clips the reveal). There is no Korean handwriting face on this machine, so Korean that must be read is drawn with `"Noto Serif CJK KR"` 500 in the ink colour `INK` (`#2b2520`), at least 46 px in world units so it is still 28 px or more on screen when the page is shown whole, and registered with `read()` once fully written. Put words in blank paper: in the margin, in a sky without ink, on a light pavement, never across a line. Latin texture (a date, a place) can use `"Liberation Serif"` small and unregistered. `handwrite` defaults to the demo's Caveat, which is not installed: always pass `font`.

## Moves

| Move | The picture | It says | Built with |
|---|---|---|---|
| line before colour | the pen draws the subject in stroke order outward from one point; the wash drops in afterwards | something being noticed and set down | `rasterPen` with a time per stroke from its distance to the origin, window A |
| colour as arrival | watercolour runs out from a source with a darker wet front, painting whatever it reaches | an event that changes a whole place | `arrivalField` source `{x, y, t, v}` read by the compositor |
| the one coloured thing | a colourless sketch with a single tinted object that the eye follows | this one item is the protagonist | dynamic `drawPrims` with `color: 1`, everything else waiting for arrival |
| the page as frame | the camera pulls back until the whole page shows, edges frayed, a title in the margin | the finished whole, a day's entry | camera to `W / pageWidth`, page mask with a blank corner |
| drawn forces | wind as ink curls that draw on and erase from the tail; ink rays at an impact | an invisible push made visible | `drawPen(ctx, st, p, INK, a, from)` |
| carrot people | far crowds as a wash blob, two leg strokes and a head dot | many people, at a distance, cheaply | `wash` + three `penStroke`s |
| hold while the pen draws | the camera stays on one subject while its lines arrive | attention, the act of looking | a slow push with window A running |
| colour withheld | one area keeps its ink only while the rest is painted | what has not happened yet | leave that area out of every source, or give it a late one |

## Camera

A 2D camera over a large page: `{ cx, cy, z }`, world point at the frame centre and pixels per world unit. Push in on a detail, follow a carried object on a lagging spring, crane up to the sky, pull back to the whole page, tilt down into the margin for words, punch in with a short shake on an impact. Designed moves ease in and out and interpolate zoom in log space. Changes of place are camera travel over the page or colour arriving, never a dissolve.

## Motion numbers

- Boil: line wobble and wash seeds change every 1/12 s on things that move; the page itself never boils.
- A stroke draws on in about `length / 1800` s, between 0.05 and 0.35 s; the draw-time windows hold 254 steps.
- Wet front: colour reveals over 0.16 s of arrival time, the band just behind the front 70 % darker (peak 0.07 s, width 0.08 s); the shader jitters arrival by about ±0.25 s, so start a source that much after the event that causes it.
- Arrival speed 900 to 1200 world px/s for a page-wide spread in 1.5 s; field noise amplitude about 170 px.
- Wind curls draw on in 0.3 to 0.4 s and erase from the tail over the next 0.4 s.
- An impact shake lasts about 0.35 s, 4 to 6 px, decaying with a 0.1 s time constant.

## What breaks it

Painting edge to edge, colour in hard straight edges (clip by a rough polygon, never a box), a wash that sits exactly on its line, ink that changes colour, the sky wash running over buildings (reserve them before their own wash), text written across ink, colour snapping on instead of arriving, a figure boiling at the frame rate, a page drawn too finely to feel quick.

## Fonts

`"Noto Serif CJK KR"` 500 for Korean, in `INK`. `"Liberation Serif"` for small Latin notes. The demo's Caveat and Reenie Beanie are not installed and nothing is downloaded.
