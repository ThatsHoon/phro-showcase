# instruction-manual

A printed assembly manual. One sheet of off-white paper seen square-on, black line art in true isometric, flat white parts in three shades, and the manual's own signs doing the explaining: big step numbers, counts, dotted guide lines, flat arrows, turn arrows, a magnifier circle, a red cross and a blue tick. The part added in a step is yellow and turns white once it is fitted; nothing else is yellow. Ported from Lemo-Opuscar `styles/instruction-manual/demo` (MIT): five engine files are copied as they are (one font line changed in `page.js`); the demo's crib model, its ten-step film, the check sheets, voice, subtitles and score are not here. The style's own document is `STYLE.md` beside this file: read §2 (rendering), §5 (motion) and §9 (pitfalls) before drawing.

## Engine

| File | What it gives |
|---|---|
| `iso.js` | `makeView({cx, cy, s})` (world centimetres, y up, to screen; `v.P(p)`, `v.flush(g)` draws the queued items back to front; `v.grow` 0..1 traces them one after another). Solids: `box(v, a, b, pal, {xf})`, `cyl`, `prism`, `blob`, `poly3`. Signs: `planeArrow` (an arrow lying in a world plane), `turnArrow`, `arrow2`, `dashed`, `dashed3`, `cross`, `tick`, `clickMark`, `roundRect`. State: `PAL`, `setLW`, `setFillOverride` (paper fills, for line art first), `setGhost`, `rotAbout`, vector helpers |
| `page.js` | `paper(g, W, H)`, `stepNum(g, n, x, y, size)`, `partsBox`, `magnifier(g, spot, cx, cy, r, drawInside)`, `FONT` |
| `rig.js` | `person(v, pose)`: a faceless figure at real proportions with two-bone limbs; `mixPose`, `walkFeet`, `ik`, `rot` |
| `poses.js` | `stand`, `handsOnHips`, `scratch`, `read`, `kneel`, `sitCross`, `sitLaugh`, `leanOn`; `lp` places a point in a figure's own frame |
| `hand.js` | `hand(v, o)`: a hand in close-up (relaxed, flat, point, press, grip, pinch) with its sleeve run to the frame edge |

Draw every picture of the object from one function that takes a state, so step 3 holds exactly what steps 1 and 2 added. A `PAL.part` or `PAL.neu` palette is `{top, z, x}`; fade between them for the yellow-to-white change. Line weight is set in screen pixels: under a camera scale `z` call `setLW(2.6 * z ** 0.55 / z)`.

## Words

The style prints only numbers and counts. A flow needs a few words, so each step's name is printed beside its step number like a caption on the sheet: `"Noto Sans KR"` 700 in ink, 60 px at page scale, wiped on left to right and registered with `say()`. Keep to one short word per step; everything else stays a sign.

## Moves

| Move | The picture | It says | Built with |
|---|---|---|---|
| arrow-driven assembly | a flat arrow appears, then the part follows its dotted guide and lands with a small settle | this goes there | `planeArrow`, `dashed3`, a `box` with an offset |
| new part yellow | the part of this step is yellow, then turns white | what changed in this step | `PAL.neu` fading to `PAL.part` |
| line art grows | the drawing is traced in ink on paper fills, then its colours come in | a step being set up | `v.grow`, `setFillOverride(PAL.paper)` |
| parts explosion | a box opens and its parts fly out along dotted lines to a counted list | what it is made of | `dashed3`, counts in `FONT.num` |
| magnifier circle | a small ring on the spot, a leader, a big circle with the detail and a hand | a tightening, a press, a latch | `magnifier`, `hand`, `turnArrow` |
| do / don't box | one rounded box in two halves, a red cross and a blue tick | the mistake and the right way | `roundRect`, `cross`, `tick` |
| push through a shape | the camera dives into the tick cell or a magnifier and comes out in the next picture | into the detail | camera scale about the shape's centre |
| the whole page | the pull back that shows every step on one sheet | the full procedure | camera to scale 1 |

The starter uses arrow-driven assembly with new part yellow in steps 1 and 2, line art grows for steps 2 and 3, and ends on the whole page with one part still yellow.

## Camera

A 2D camera over the sheet: push, pan, whip, tilt to the next row, pull back. The isometric angle never turns and the paper has no perspective. A step is held still long enough to read its count and its arrow.

## Motion numbers

- A part travels its guide in 0.45 to 0.5 s, eases in and overshoots once (`back` with about 1.4); then a beat of stillness.
- The arrow is drawn first, 0.2 to 0.25 s before the part moves.
- Yellow to white takes about 0.3 s, after the part has landed.
- A drawing's line art grows in 0.3 to 0.5 s, colours right after.
- Line weight 2.6 px at scale 1, following the zoom as `z ** 0.55`.
- The pull back to the whole page takes 0.8 s here.

## What breaks it

A second view angle or any perspective; gradients, cast shadows, more than three shades on a part; yellow on anything that is not the new part; sentences on the page; a part drawn half-built or floating with no guide; separate drawings per step that do not add up; faces or cartoon figures; brand names or product codes.

## Fonts

`"URW Gothic"` Demi stands in for the demo's Inter in step numbers and counts (Inter is not installed); `"Noto Sans KR"` 700 for Korean.
