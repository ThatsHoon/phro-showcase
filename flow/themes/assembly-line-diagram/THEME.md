# assembly-line-diagram

A process drawn as a factory cut open and seen flat from the front. A silhouette on paper holds a dark inside; in it sit rooms with coloured frames, each room one work station with a machine, a numbered plaque and small faceless workers. Coloured pipes carry the goods, and a pipe's colour is the legend. One piece of cargo travels the line and every station starts when it lands. Ported from Lemo-Opuscar `styles/assembly-line-diagram/demo` (MIT). The demo emits an SVG string per frame from global scripts; `engine.js` is the reusable part of `lib.js`, `body.js` and `film.js` rewritten as one module that draws to the flow's canvas (same path data, same weights and colours). The demo's body, rooms, sandwich, running figure, subtitles and sound are not here. The style's own document is `STYLE.md` beside this file: read §2 (rendering), §3 (colour) and §8 (moves) before drawing.

## Engine

| File | What it gives |
|---|---|
| `engine.js` | **Frame**: `begin(g, read)` first (lays the paper), `view({ x, y, z }, fn)` draws the world through the camera and sets the ink weight for that distance, `grain()` last. `group({ x, y, rot, sx, alpha }, fn)`, `detail(lo, hi, fn)` fades a group in by camera scale, `toScreen(cam, x, y)`. |
| | **Colour**: `C` the palette by meaning (`paper`, `ink`, `ground`, `wall`, `blush` the body colour, spot colours `red`, `sun`, `teal`, each with `D` and `L`), `setPalette('A' | 'B' | 'C')`. Every spot colour is printed on its own plate, a pixel or so out of register. |
| | **Shapes** (SVG path data): `R` rectangle, `E` ellipse, `PL` polyline, `rpoly` rounded polyline; `shape(d, fill, sw)` flat fill and ink outline, `fillOnly`, `line` (keeps its printed weight), `gline` (scales with the camera), `shadow` the flat offset shadow, `dot`. |
| | **Signs**: `num(cx, cy, n, on, pop)` the station circle, `plaque(x, y, 'MACHINE', '한글', { n, on, pop, id })`, `tag(x, y, en, kr, colour)` the legend chip, `callout` the right-angle leader, `txt`, `tw`. |
| | **Plant**: `pipe(pts, w, colour, light)` with `flange` and `chev`; `room` (returns its inside and floor line), `slab`, `shell(d, wall)` the cut-away silhouette, `hatch` a break in the wall; `belt(a, b, k, phase)`, `trestle`, `gear`, `gauge`, `lamp`; `worker(x, y, { s, coat, cap, front, back, sit, walk, lean, flip, prop })`. |
| | **Time**: `pulse(t, a, d)` one stroke, `steps(keys, t)` a value that rests on every key, and the easings of `/core/lib.js` (`seg`, `ss`, `eio`, `track`, ...). |

World coordinates are frame pixels at camera scale 1. Draw back to front: ground line, `shadow` and `shell`, rooms, pipes, machines, the belt, the cargo, plaques.

## Words

A plaque carries both names: the machine in Latin capitals, the real thing in Korean after a rule. Give the plaque an `id` and its Korean line is reported to the check while it is whole inside the frame; the same goes for `tag`, `callout` and `txt`. Latin on a plaque is not reported. Keep to about seven pieces of text in a frame and let the colours say the rest. Text and workers are not drawn below camera scale 0.2.

## Moves

| Move | The picture | It says | Built with |
|---|---|---|---|
| station starts | cargo lands, the machine makes its stroke, the worker acts, the number fills and pops | one step of a process, done | `steps` for the cargo, `pulse` for the stroke, `plaque` with `on` and `pop` |
| apart into colours | one lump goes into a sorter and leaves as three streams, each into its own pipe, a tag dropping over each | one input split into kinds | three `pipe`s in the spot colours, `tag`, small parts in the same colours |
| gatekeeper | a worker raises a STOP sign, lets one portion pass, raises it again | a limit, a queue, a valve | `worker` with a `prop`, cargo released by `steps` |
| warehouse and clock | goods on shelves, a clock hand spinning, lamps off, a worker sitting | stored, waiting, time passing | `room`, `gauge` or a drawn clock, `lamp(…, false)`, `worker({ sit })` |
| porthole | a circular view of the outside shows the event that sets the line going | a trigger from outside | a clip circle with an ink ring, drawn after the world |
| follow the colour | the camera leaves the floor and rides one pipe to where it ends | where this one output goes | `view` along the pipe's points, `chev` running in the pipe |
| light the whole line | pull back to the full silhouette; numbers fill in order from intake to output | the summary, the ending | `view` with a falling `z`, `num` with staggered `on` |
| the cut-away | a silhouette on paper, a thick wall, dark inside, rooms with a gap of dark around them | this is what is inside | `shell`, `hatch`, `room` |

The starter is `station starts` three times on one belt, then the pull-back: ochre is the raw piece, vermilion the finished one.

## Camera

Always a flat front view: pan, tilt, push and pull in the plane, never perspective. Truck with the cargo; push through a door shape to go inside; tilt down a chute with slabs passing; pull back from a part to the floor; follow one colour; a circular porthole; a whip along a pipe; the great pull-back to the whole silhouette. Changes of place happen inside the drawing, with no fade to paper.

## Motion numbers

- The belt never stops; cargo moves at an even speed and eases into each station (`steps`).
- A press stroke is about 0.22 s down and up; machines repeat on a 0.5 s grid (120 BPM in the demo).
- A number circle fills on the frame the cargo lands and bounces once (scale up to 1.28 and back in 0.3 s).
- Workers do one two-pose action per station. A sign drops and bounces once; a second sign follows half a beat later.
- Ink weight follows the camera: about `z^-0.6` when pulling back, `z^-0.75` when pushing in. Misregistration is 1 to 1.6 px per plate.
- 24 fps in the demo.

## What breaks it

Perspective or isometric views; gradients, soft shadows or glow; a spot colour that changes meaning; rooms filling the cut edge to edge so the silhouette is lost (keep 30 px of dark); more than about seven pieces of text; leaders on everything; cartoon faces on workers; a walk through stations with no cargo to follow; hairlines and unreadable labels in a pull-back (use `view`, which thins the ink, and `detail`).

## Fonts

The demo's Big Shoulders Display, Archivo and Noto Sans SC are not shipped. `FONT.en` is `"Liberation Sans Narrow"` bold (a condensed grotesque, plainer than the demo's painted-wall face), `FONT.sans` `"Liberation Sans"`, `FONT.kr` `"Noto Sans KR"` 700 (installed here as `Noto Sans CJK KR`, which the stack also lists).
