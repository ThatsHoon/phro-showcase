# transit-map

A metro schematic printed on a sheet of paper that lies on a dark table. Lines keep to eight directions, stops are white discs, an interchange is a black-outlined capsule, water is a flat blue band. Lines are drawn on by glowing pen tips while a perspective camera moves over the paper with depth of field: it rides a tip, drops low where a line dives under water, holds when two lines meet, and rises until the sheet's edge shows. Ported from Lemo-Opuscar `styles/transit-map/demo` (MIT); the Shanghai network, the film's timeline, counter, panels and score are not here. The style's own document is `STYLE.md` beside this file: read §2 (marks in G), §5 (motion), §6 (camera) and §10 (data and hooks) before drawing.

## Engine

| File | What it gives |
|---|---|
| `map.js` | `makeNet({ ST, LINES, WATER, LINKS })` builds the network (route helpers `pt`, `sid`, `expand` from the demo's `net.js`); `makeMap({ NET, DATA, w, h, frame })` builds the map once (in `setup`, after fonts: labels are placed on the finished network) and returns `draw(g, t, read)` plus helpers (`basis`, `toScreen`, `toPlane`, `pointAt`, `subPath`, `PATHS`, `SNODE`, `PH`, `LINE`, `F`, `INK`, `stopDot`, `capsule`, `roundel`, `train`) |
| `gl.js` | `makePlane(canvas, paper)`: the WebGL2 pass that lays the inked region on a plane, prints it on procedural paper under one raking light, adds the sheet edge and table, depth of field and vignette |

Units: world = 100 per grid step G. `ST`: `id: [x, y, native, second, tier]` in G (tier 1 hub, labelled at every zoom; 2 interchange; 3 named stop; 4 unnamed). `LINES`: `{ id, color, route, branch?, mode?: 'metro' | 'light' | 'bus' | 'ferry', bullet?, ink? }`; a route item is a station id, `[id, dx, dy]` (a parallel offset) or `[x, y]` (a bend); `'/'` makes the next bend diagonal-first. `WATER`: `{ line, outer, inner, tunnel? }` bands or `{ area, tunnel? }` outlines, in G.

`DATA` is the direction: `DUR`, `SHEET [x0, y0, x1, y1]` (world), `PHASES` (`{ path, a, b, t0, t1 }` or `keys: [[t, station], ...]`; give finished lines negative times so they are drawn at frame 0), `camera(t) -> { x, y, z (px per world unit at 1080), tilt, head, ap }`, and any hook from `STYLE.md` §10: `drops` (interchanges that fall), `trains`, `annotations`, `furniture`, `overlay`, `veil`, `highlight`, `labelOnly`, `hubLabelScale`, `roundelPos`, `noRoundel`, `WARP`. `draw` renders the WebGL picture at `w x h` (two thirds of the frame is enough), prints it into `g`, draws `overlay` in 1920-wide screen space, and passes every readable label to `read`.

## Words

Printed on the sheet in `"Noto Sans CJK KR"`: station names come from `ST` (native above, second below; an empty second line is fine) and are placed automatically once. A label is reported to `read` only while it is fully in frame, at least 26 px tall and half opaque, so keep a must-read name in view and large (`hubLabelScale`) for its reading time; tilt shrinks it. A cartouche or a callout is drawn in `furniture` or `annotations`; register must-read ones with `regW`.

## Moves

| Move | The picture | It says | Built with |
|---|---|---|---|
| the pen tip | a glowing tip draws a line, stops pop behind it | building, one step after another | a `PHASES` entry with `keys` |
| the interchange that falls | when a second line first reaches a stop, its capsule drops onto the paper with a shadow and shock rings in both colours | two things meet; a hand-off | `drops: { id: true }` |
| the tunnel under the water | the line turns dashed with an ink casing inside the river band; the camera drops low | crossing a boundary, going under | `WATER` with `tunnel: true`, camera tilt 40 to 60 |
| levels of detail | pulling back, minor stops and names fade, hubs stay and grow | scale arriving, how big it is | camera `z` from 1.5 down to 0.5, `hubLabelScale` |
| you are here | the network under a paper veil, one segment lit, a pulsing dot | origin, the part that matters | `veil`, `highlight` |
| trains on finished track | white capsules running on every built line | the system is live | `trains` with `train()` |
| the odometer | rolling drums in an enamel plate that land only on true values | a count, a year, a total | `overlay` (draw your own; the demo's is film content) |
| rise to the sheet | the camera lifts until the paper's edge and the table show | the whole, the object | camera to `tilt` 0 to 30, `z` about 0.4 to 0.6 |

## Camera

A 32° pinhole over the paper: aim `x, y`, zoom `z` in px per world unit at the aim, `tilt` from straight down (0 to 65), `head` (no roll), `ap` aperture for depth of field. Ride a tip aiming about 1.5 G ahead (tilt 15 to 30, z 1.3 to 2.6, ap 16), drop low at water (tilt about 60, ap 26), pull back with level-of-detail changes (tilt to 0, z 0.8 to 0.5), low oblique sweep over the densest knot (tilt 57 to 62), locked top view for reading. Keep tip speed times zoom under about 500 px/s. Ease zoom in log space.

## Motion numbers

- Stops pop from 0.6x with a small overshoot in about 0.28 s, a ring in the line colour spreading over 0.6 s.
- An interchange scales from 2x in 0.22 s with an ink ring; a falling one drops for 0.42 s from 3.4x with a blurred shadow, then rings spread over 0.9 s.
- Trains about 2 G/s, one per 4 G of track each way, only on finished track.
- A line leaving a stop already on the map makes it an interchange as the tip leaves: start that tip 0.5 s after the first line reached it.

## What breaks it

A segment off 0/45/90°, a line that wiggles, two lines sharing a corridor without the ±0.10 G offset, labels over lines or labels that move, a flat top view for the whole flow, paper texture loud enough to look like plaster, mode told by colour instead of line form, a counter that shows invented numbers, a real network with unchecked names, dates or colours.

## Fonts

`"Noto Sans CJK KR"` (weights 400 to 800) for every printed word; the demo's Inter and Noto Sans SC are not installed.
