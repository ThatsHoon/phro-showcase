# pen-plotter

A pen plotter on a drafting desk draws the subject one stroke at a time. The machine is in the shot (rails, a moving beam, a carriage with a Z holder and gripper, colour-coded pens in a rack), one warm lamp lights it, and every mark on the cream sheet is a polyline laid down at real machine speed: pen-up travel, drop, ink, lift, pen changes at the rack. Time is saved by jumping machine time between stretches, never by a pen that flies. Ported from Lemo-Opuscar `styles/pen-plotter/demo` (MIT): `plot.js` (the program and its kinematics) is copied unchanged; `engine.js` is the rig, the sheet and the time warp cut out of the demo's film file. The survey room, the props, the DEM map, the lifted relief, depth of field and the post chain are not here. Read `STYLE.md` §2 (strokes are data), §5 (machine time) and §6 (camera) before drawing.

## Engine

| File | What it gives |
|---|---|
| `plot.js` | `buildProgram({ strokes })` turns strokes into machine operations (trapezoidal moves, drops, lifts, pen changes) with `swaps`, `park`, `inkStart`, `inkEnd`; `plotState(G, P)` the pen, holder, gripper and strokes done at machine time `P`; `drawStroke`, `pointAt`, `strokeBox`; `INK`, `NIB`, `RACK`, `HOME`, `PEN` |
| `engine.js` | `createPlotter({ sheet: [w, h], strokes }, { frameW, frameH, scale })` builds the desk, plotter, lamp and sheet (GL picture at 2/3 of the frame); `plot.render(t, P, cam)` poses the machine at machine time `P`, draws the sheet forward and returns `{ canvas, st }` (reused while the 30 fps frame repeats); `plot.wp(x, y)` sheet mm to world; `plot.proj(v)` world to frame pixels; `plot.kOf[i]` a stroke's place in the program; `warp(stretches, stop)` film time to machine time (real speed inside a stretch, jumps between); `number(text, x, y, h, pen)` a hero number in single-line strokes, each traced twice; `sheetMark`; `fastTexts(defineFlow(...), plot)` |

A stroke is `{ p: pen, pts: [x, y, ...] mm with y down, seg, dbl?, txt?, label? }`. `seg: 'pre'` strokes are on the sheet before the flow starts. Pens: 0 black, 1 sepia, 2 grey (70 %), 3 red (the accent). The sheet origin is its top-left corner; the rack sits at x = -24 mm, below the sheet's bottom edge.

## Words

The style's single-line Latin font and its hairline CJK outlines are not available. A word is a stroke with a `label: { text, x, y, size }`: the stroke is its baseline underline, and the word itself is drawn in that pen's ink with `"Noto Sans KR"` 500, revealed up to where the pen is along the line. Register each word with `read()` once its stroke is done, from the projection of its box on the sheet (the starter shows how). Keep words at 12 mm or more on an A4 sheet so they reach 28 px seen from overhead. Figures go through `number()`, which is real single-line stroke data.

## Moves

| Move | The picture | It says | Built with |
|---|---|---|---|
| contours growing outward | levels plotted from the centre out, one jump per beat | something spreading from a source | strokes ordered by level, `warp` jumps |
| hatching as tone | a light pen hatches only where a value crosses a line, a second angle for darker | how much, where it is worse | grey strokes clipped to a region |
| the path in the accent ink | a long lens follows one red line across a quiet base, a mark at each stop | a route, a sequence | red strokes, camera from `plot.wp(st.x, st.y)` |
| the enlarged scale | a box and a dashed callout to a zoomed axis | tiny differences made visible | black strokes drawn before the line that climbs into them |
| the pen change as punctuation | the answer arrives in a new colour after a trip to the rack, on or off screen | the verdict after the evidence | program order by pen, a jump over `swaps` |
| the hero number | a figure written in single line, each stroke twice | the result, the total | `number()` |
| jump-cut time-lapse | inside a stretch the pen moves at real speed; between stretches machine time leaps on the beat | much work, compressed honestly | `warp` stretches 0.25 s apart |

The starter: the black line at real speed, hatching as tone in jumps, the pen change as punctuation (off screen) to red, a ring, the hero number, the word, then the pen parks so nothing covers the result.

## Camera

Macro on the nib (long lens, low, from the open side), overhead pull-back during time-lapse, low across the paper, long lens following the pen, a locked three-quarter on a panel with a slight creep, an insert at the rack, a pull-back to the desk. Frame from the side the beam is not on, or wait until the pen has left: the carriage sits over the line being drawn. Cuts on a beat or a pen drop; no fades.

## Motion numbers

- Pen-down 90 mm/s (125 for a hero number), pen-up 260 mm/s, acceleration 1300 and 2600 mm/s²; drop 0.085 s, lift 0.07 s; a pen change about 2 to 4 s.
- Jumps on the beat (0.25 s at 120 BPM), closer together as the work grows.
- Real-speed stretches long enough to see the pen accelerate and brake (0.6 s or more).
- The sheet, the rack and the desk never move; the camera keeps moving through jumps.

## What breaks it

A pen that flies faster than a plotter can, the carriage over what must be read, fills or gradients, type set as a font where a pen should have drawn it (here only the Korean words, by necessity), lines too thin to survive a wide shot, invented data on a sheet that looks like a survey, more than one accent ink.

## Fonts

`"Noto Sans KR"` 500 for Korean words on the sheet (canvas text in the pen's ink, revealed by the pen); figures in the engine's single-line digits. The demo's single-line SVG font and hatched serif titles are not available.
