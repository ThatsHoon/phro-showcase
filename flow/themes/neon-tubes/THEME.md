# neon-tubes

Real neon signs on a night street in the rain. Every line is a bent glass tube standing off a painted board: a gas column inside a glass wall, black-painted double-backs between strokes, an electrode cap at each end. Lit tubes are the only strong light; they tint the wall and double in the wet street. Things do not ease in, they strike: flash, dark, flash, dark, then up to full. Ported from Lemo-Opuscar `styles/neon-tubes/demo` (MIT). The demo's street, its signs, its cat and goldfish, the score cues and the end card are not here. The style's own document is `STYLE.md` beside this file: read §2 (what a tube is made of), §5 (the strike and switching) and §9 before drawing.

## Engine

| File | What it gives |
|---|---|
| `lib.js` | Unchanged. `fillet`, `tubeFromStrokes(strokes, { D, z, fil, caps, ties, ends })` (a tube from strokes in metres, y up: joins, sleeves, caps, tie wires), `hanzi(G, ch, x0, top, size, opt)` (tubes from a glyph table on a 10 x 10 grid), `latin`, `track`, `at`, `sub`, easings |
| `gl.js` | Unchanged. `makeGL(canvas, W, H, TOP)`: the WebGL2 back end. It lights the brick, tile or plaster facade from the blurred emission, shades each tube as a glass cylinder, adds the wet street with puddles, ripples and rain, then bloom, tone curve, vignette and grain |
| `engine.js` | Cut out of the demo's `film.js` and `world.js`. `GAS`, `CLEAR`, `tube(strokes, gas, opt)`, `gas(tubes, name)`; switching: `strike`, `offAt`, `hum`, `flicker`, `power(t, { on, off, warm, sd, gate })`, `chase(t, t0, k, n, step)`, `BEAT`; `makeStage(W, H, { scale, top, buildings })` with `cam`, `clear`, `tubes`, `board`, `transformer`, `shopfront`, `paint`, `stencil`, `spark`, `rain`, `frame`, `toFrame`, `boxOf` |

A frame: `stage.clear()`, built things (`shopfront`, `board`, `transformer`), `stage.tubes(c, list, stateOf)` per group, `spark`, `rain`, then `g.drawImage(stage.frame(c, t, uniforms), 0, 0, W, H)`. The camera is `stage.cam({ x, y, k, eye })`: the wall point at the frame's centre in metres, pixels per metre, eye height. Signs face the camera straight on. The wall base is y = 0; a cornice runs at 2.72 to 2.95 m and shopfronts sit under 2.4 m.

The demo's glyph table and pose data are built by Python and are not in the library clone, so `hanzi` and `latin` need a table from the flow.

## Words

Words are tubes. The starter lays Hangul by hand on a 10 x 10 grid (y down), one unit per bent tube, and passes the table to `hanzi`; a new word needs its strokes laid the same way and checked against a font. Tube words are at least 60 px tall. Nothing is drawn on the 2D canvas: report a word with `read(id, text, ...stage.boxOf(c, bb, 0.05))` once its strike has settled (about 0.33 s after `on`); a flashing or chasing sign is not readable. Printed type exists only where the world has paint: `stage.stencil` puts canvas-font type on a shutter or board, lit by the scene.

## Moves

| Move | The picture | It says | Built with |
|---|---|---|---|
| strike = life | a cold tube flashes twice and comes up to full; the wall and the street take its colour | it works, it is live, yes | `power(t, { on })`, `spark` at the first electrode, a short `exposure` lift |
| strike in sequence | signs come on one per beat as the camera passes | a route, a list, steps in order | `on` times a `BEAT` apart, a lateral truck |
| chaser | segments of an arrow fill in 16ths, go dark, start again | direction, progress, work moving from A to B | `chase(t, t0, k, n)` as the `gate` of each segment |
| alternate circuits | two outlines of one object in two gases swap on the beat | two states, before and after, a heartbeat | two tube sets with opposite gates |
| argon warm-up | a blue tube starts dim violet and warms for a second | starting up, loading | `power(t, { on, warm: true })` on an `argon` tube |
| crack and drain | a white flash, a gap in the tube, pale colour, levels going out one at a time | an error, a loss, running out | `tube(..., { caps: [true, false] })` halves, `flicker`, `fill` stepping down, `spark` |
| frame-switched figure | a figure is one tube per pose, switched on the beat, never tweened | a small character doing the job | one tube list per pose, shown by time |
| puddle double | the camera drops and the lit sign stands upside down in the wet street | the result, seen twice; what remains | `cam` with `y` and `eye` falling, `wet` towards 1, `pud1` under the sign |
| one sign left | everything goes off but one tube | closing, the single thing that matters | `off` times on the rest via `offAt` |

The starter shows *strike = life* with a *chaser* before it and the *puddle double* after: 받기 is lit from the first frame, the arrow carries the work while 처리 warms up, the chaser goes dark for a beat, 결과 strikes, and the camera pulls back and down until the street doubles the sign.

## Camera

Straight on, verticals vertical. Macro on cold glass pulling back; a whip or truck along the facade; a locked medium for cause and effect; a slow push on one figure; a crane down toward puddle level; a rise from the reflection to the sign; a pull back to the whole street. Screen direction means something: keep it. For a camera below about 0.6 m eye height give the stage `top: 2` so signs above the frame are still in the mirror.

## Motion numbers

- Strike: full for 50 ms, dark 70 ms, 70 %, dark, then a ramp to full in about 0.1 s. Argon and mercury warm from violet to blue in 1.1 s.
- Switches land on the grid: 120 BPM, beats of 0.5 s, chasers in 16ths (0.125 s).
- Everything lit shimmers by about 3 % (`hum`). Rain falls at 6.5 to 8.5 m/s.
- One beat with nothing switching before the strike that matters.
- Tubes are 1.0 to 1.9 cm thick; corners are filleted at about one diameter.

## What breaks it

Flat glowing lines with no board, no caps and no dark glass when off. A green or blue tube declared as clear glass (only neon red-orange and argon blue are clear). A figure or word that eases, morphs or fades. Double-backs crossing the open face of a letter. A macro on a fully lit figure (the halo floods the frame). Text read while it is still flashing.

Cost: the shaders are heavy for a software renderer. The starter runs the stage at `scale: 0.4` with `top: 0` and no motion blur; its `check` took 1 min 45 s on a busy machine (3 min 42 s at `scale: 0.5`). Keep the camera above puddle level or pay for `top`, and pass the previous camera to `frame` only for a whip pan.

## Fonts

None for the signs: the words are tube strokes. `stage.stencil` takes any installed font (`"Noto Sans KR"` for Korean). The demo's Noto Sans SC skeleton glyphs and Barlow Condensed are not here.
