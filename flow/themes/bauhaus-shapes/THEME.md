# bauhaus-shapes

An explanation made only of circles, squares, triangles, arcs and straight lines, in flat opaque colour on light matte paper. A shape is an amount drawn to scale: area is the quantity. The shapes carry the meaning and type only names them. Thin construction lines lay out the frame before anything lands and retract when it is built. Ported from Lemo-Opuscar `styles/bauhaus-shapes/demo` (MIT). The demo keeps its kit inside `index.html` and its motion helpers inside the film; `engine.js` is those helpers cut out into one module and made general (any slope, any growth). The film's scenes, numbers, title, subtitles and sound are not here. The style's own document is `STYLE.md` beside this file: read §1 (shapes are amounts and roles), §3 (colour by role) and §9 (moves) before drawing.

## Engine

| File | What it gives |
|---|---|
| `engine.js` | **Frame**: `const g = begin(ctx, read)` first: it lays the paper and returns the context to draw on (a sheet kept in memory); `finish()` last adds the paper tooth and prints the sheet onto the flow's canvas. Without `finish()` nothing shows. |
| | **Colour**: `P` six colours by role: `paper`, `red` (the protagonist, whatever its hue), `blue` (the one large field), `yel` (pivot, base), `tint` (secondary area), `ink` (type and lines), `light` (type reversed on a field). `setPalette('klein' | 'sorbet')`. |
| | **Shapes**: `disc`, `rect`, `poly`, `wedge` (a swept area), `line` (5 px for a path, 2 to 3 px for construction), `arc`, `cross` (a compass mark), `areaR(amount, r1)` the radius for an amount. |
| | **Type**: `text(str, x, y, { size, weight, fam, col, align, rot, track }, id)`, `measure`, `rise` (letters rise out of a slot), `reveal` (left to right); `SANS`, `KR`. |
| | **Grid**: `drawLines(lines, t, tIn, tOut)` draws construction lines from one end and retracts them toward the other. |
| | **Slope and roll**: `makeSlope(A, B)` gives `on(s, r)`, `along` (text set along it), `fromEdge` (a label slides out from under the edge); `makeRoll(slope, { s0, s1, r0, steps, grow })` a ball that rolls without slipping and grows; `roll.at(s)`, `ball(roll, b, colours)`, `pathTo(roll, i)`, `rollTimes(roll, t0, t1)`, `rollU`. |
| | **Camera**: `camSet({ x, y, s })`, `CAM0`, `camLerp`, `camZoomTo` (into a point, for going through a shape). |

## Words

One key number, large; one short line under it. `text` takes Korean with `fam: KR`; give it an `id` and its box (after rotation and camera) is reported to the check. `rise` and `reveal` report only once the text has landed. For a label that slides out from under a slope, pass the id when its slide is done. Type never fades and never types itself.

## Moves

| Move | The picture | It says | Built with |
|---|---|---|---|
| the snowball | a dot rolls up the field-colour slope, gains a ring at each step, draws its arcs and ends as a large disc | growth, step on step | `makeRoll`, `ball`, `pathTo`, `rollTimes` |
| the ruler | the slope swings flat about its corner; ticks rise from it, each to the height the thing had reached | the curve of that growth, measured | the slope's points turned about `A`, `line` ticks, `rect` columns |
| cut and tangent | a compass stroke circles part of a shape; the part slides out leaving a paper hole; two tangents tie hole and piece; an equals sign lands between | this part equals that whole | `arc` drawn on, `disc` in paper colour for the hole, `line`, two `rect` bars |
| the ghost | a finished shape drains to its outline; a second run grows inside it | a comparison with what could have been | `arc` full circle for the outline, a second `makeRoll` |
| the grid sets the type | construction lines left from the last scene become baselines; numbers rise into them; operators are built from bars and dots | a rule to take away | `drawLines`, `rise`, `rect`, `disc` |
| swept area | a lever or a hand turns and leaves a wedge in the secondary colour | how far, how much turned | `wedge`, `line` |
| point, line, plane | the dot draws a line by moving and ends as a plane that fills or leaves the frame | one small thing becoming the whole | `pathTo`, a `disc` grown past the frame, `camZoomTo` |

The starter is the snowball in three steps: the counter in the square rises 1, 2, 3 and each step's name slides out from under the slope as the ball passes.

## Camera

Build on a locked frame and push in slowly once the composition is complete. Move the group, not the camera, when the meaning changes (the slope swings flat and becomes a ruler). Through a shape: push into one colour until it fills the frame and come out of the same colour in the next picture. A whip sideways with long construction lines passing. A grid match cut: the pieces fall away, the lines stay and become the next layout.

## Motion numbers

- Rolling is pure: angle = distance / radius. The roll eases with `rollU` (slow start, long acceleration, short settle); the demo's takes 3.8 s for seven doublings, the starter's 2.4 s for two steps.
- A ring lands at each step, newest outermost, all tangent at the core. Doubling an area is radius × √2.
- Squares slide and lock with a small overshoot (`back`, about 0.65 s); a slope swings up in about 0.8 s; a dot drops and squashes once (about 16%).
- A construction line draws in 0.7 s and retracts in 0.55 s, lines 0.06 s apart.
- Letters rise in 0.3 s, 0.06 s apart; a label slides out in 0.4 to 0.5 s.
- 30 fps in the demo.

## What breaks it

A dark ground or a large ink area; more than one field per frame; a seventh colour; a gradient, a shadow, a glow, an outline on a filled shape, rounded rectangles; areas bent for looks so they no longer match the amounts; text crossing a construction line; concrete objects, screens or faces; two paths in ink over each other (the older one goes to the secondary colour); a frame or rule that measures nothing.

## Fonts

The demo's Jost and Noto Sans SC are not shipped. `SANS` is `"URW Gothic"` (a geometric sans; it has two weights here, so 700 is the heaviest and the demo's 800 and 300 are not available), `KR` is `"Noto Sans KR"` 700 (installed here as `Noto Sans CJK KR`, which the stack also lists).
