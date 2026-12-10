# risograph

A stencil duplicator print that moves. Two or three translucent spot inks on warm paper, each on its own plate; where plates cross the inks multiply into a third colour, mid-tones are halftone dots, solids have pinholes and feed streaks, and no plate ever lands exactly on the others. Ported from Lemo-Opuscar `styles/risograph/demo` (MIT): `riso.js` and `draw.js` are unchanged; the demo's rider, scenes, model sheet, voice and sound are not here. The style's own document is `STYLE.md` beside this file: read §2 (the plate pipeline and the composition rules), §3 (ink recipes) and §5 (what registration may and may not do) before drawing.

The print pass is a WebGL2 fragment shader (no three.js). The flow draws the plate canvas, prints it to an off-screen WebGL canvas, and copies that into the flow canvas with `drawImage`.

## Engine

| File | What it gives |
|---|---|
| `riso.js` | `makeRiso(canvas, W, H)` returns `print(plate, o)`. `o`: `off` (three `[x, y]` plate offsets in px), `rot`, `ang` (screen angles), `inks`, `paper`, `seed` (grain that boils, change it 12 times a second), `sheet` (streaks and blots, change it only at a cut), `boil`, `period` (dot pitch, 7 px), `gate` (is each plate on the machine, 0 or 1), `sweep` (x in px a plate has been rolled on up to; `1e5` = all of it), `grain`, `water` (`{ y, b, amp, t, sep, refl }`: a reflection below a water line with the plates wobbling apart). `INK`, `PAPER` |
| `draw.js` | the plate canvas `plate` (1920x1080) and its context `g`; `ink(b, y, p)` turns three densities into a fill; `clear()`; shapes that take `[b, y, p]`: `rect`, `rrect`, `circle`, `ellipse`, `poly`, `blob`, `line`, `curve`, `ring`, `limb`; `over(fn)` (everything drawn inside only adds ink: an overprint); `layer(fn, halo)` (draws a subject with a paper-white ring knocked out round it); `text(s, x, y, font, c, align, base, track)`; `ik`, `lerp2`, `rot2`; `S.mask` to switch plates off while drawing |

A colour is three densities, `[blue, yellow, pink]`, 0 to 1. Drawing normally knocks out what is underneath on all three plates. `[0, 0, 0]` is bare paper. A density of 0.9 or more prints solid, anything lower prints as dots.

## Words

Words are printed, so they are drawn on the plate canvas with `text()` and go through the shader with everything else: they pick up grain and move with their plate. Korean is drawn with `"Noto Sans KR"` 900 at solid density on the blue plate (blue alone is dark enough to read on paper and on yellow). Register the box yourself with `read(id, text, x, y - ascent, width, height)` from `g.measureText`. A word arrives on a beat or under a roller sweep and leaves on a cut; it does not fade. For the last word, print it twice (pink at an offset, then blue with `over`) for the double hit. Yellow or pink alone is never used for a word that must be read.

## Moves

| Move | The picture | It says | Built with |
|---|---|---|---|
| plates as story | the same picture in one ink, then two, then three | each stage adds something that was missing | `gate` per plate, recipes that keep some blue in every main shape |
| roller sweep | a plate is rolled on from the left, a heavier band at its front edge | work passing over the whole sheet | `sweep[i]` moving from off-frame to past the right edge |
| third colour | two flat shapes of different inks cross; the overlap is a new colour | the result is where two things meet | `over(() => circle(...))` |
| overprint growth | a disc of one ink grows over the frame and changes every colour under it | one thing takes over, or a change of scene | a growing `circle` inside `over` |
| knockout reveal | a shape of bare paper sits in a printed field until its plate arrives | something missing, then supplied | a shape drawn with no blue in its recipe, plus `gate` |
| registration kick | all plates jump apart for a quarter second and ring back | an impact, an accent | `off` plus a decaying cosine |
| drift and snap | plates slide slowly apart during a hold, then snap together | tension held, then released | `off` eased over a second, reset on the beat |
| split reflection | the lower half mirrors the upper, each ink swaying on its own phase | water, glass, heat, an unsure copy | `water` |
| halftone push | the camera goes in until the dots are the shapes | the detail is made of units | scale the drawing; the dot screen stays fixed to the frame |
| it is a sheet | the whole frame shrinks to a print lying on a stack | this was one of many | draw the frame into `layer()` at a smaller transform |

## Camera

Mostly locked: one horizon, one large flat field, one small subject. A lateral track with a small figure and a wide empty sky; a subject crossing a still frame; a low angle with big foreground shapes; straight down with long shadows; a push into a tint until dots become shapes; a pull back that shows the paper edge. The dot screen is fixed to the paper, so a pan slides the picture under the dots. Changes of scene are sweeps, overprint growths, matches on a flat shape, or hard cuts. No dissolves.

## Motion numbers

- Subjects move on twos (12 steps a second); the camera and the registration move on every frame.
- Fixed plate offsets of 1 to 4 px for a whole shot. A kick is 8 to 14 px and dies in about 0.25 s with a little ringing. A drift is up to about 25 px over a held moment.
- A roller sweep crosses the frame in 0.7 to 1 s.
- Dot pitch 7 px at 1080p; screen angles 15, 0 and 75 degrees; about a third of the grain re-rolls on each print.
- Stepped tints: about 20, 40, 60 and 100 percent.

## What breaks it

Three halftones on one area (mud): two plates at most, one of them a tint. Offsets that change every frame (flicker). A main shape with no blue in it, which floats loose in the one-ink stage unless that is the planned reveal. Outlines, gradients, fades. Dots of a strong ink on a pale surface. Changing `sheet` inside a shot. Small text in a tint: the dots eat it.

## Fonts

`"Noto Sans KR"` 900 for Korean (falls back to the installed Noto Sans CJK KR), `"Liberation Sans"` 700 with wide tracking for small Latin marks. The demo's Bricolage Grotesque and Jost are not installed.
