# shadow-puppet

Chinese shadow theatre: flat puppets cut from translucent dyed hide, carved like lace, pressed against a cotton screen and lit from behind by oil lamps. Colour arrives by transmitted light: dyes glow like stained glass, cut holes shine brightest, overlapping pieces go darker. Pieces swing on rivets and tremble on their rods; the screen flickers with the lamp, and the number of lamps lit is the brightness of the world. Ported from Lemo-Opuscar `styles/shadow-puppet/demo` (MIT); the carving kit, the WebGL compositor, the stage, backstage and scenery pieces are here, the demo's hero, suns, story, shots and score are not. The style's own document is `STYLE.md` beside this file: read §2 (rendering), §5 (motion), §6 (camera) and §9 (pitfalls) before drawing.

Everything is carved in code; no material is needed.

## Engine

`import { Screen, camM, ap, put, press, lampI, exposure, drawRods } from '/themes/shadow-puppet/screen.js'` and the carving kit from `/themes/shadow-puppet/carve.js`. Units are cloth pixels: the cloth is 1920x1080 and the camera `[cx, cy, z]` looks at it.

| File | What it gives |
|---|---|
| `screen.js` | `new Screen({ scale })` in `setup`; `scr.show(g, opts, paint, key)` runs `paint(tr, fr)` (call `scr.begin()` first), composites lamp field x hide transmission x cloth weave with bloom and warm vignette at 2/3 size and prints it into the frame, cached by `key`. `camM(cam, mir)` camera matrix, `ap(C, x, y)`, `put(tr, C, piece, x, y, { s, r, blur, alpha })` draws a piece multiplied into the cloth, `press(t, tin, tout)` the press-on / lift-off curve, `lampI(t, on, off, k)` flare and snuff, `flicker`, `exposure(lamps)`, `drawRods`. Cut from the demo's `main.js` and `houyi.js` |
| `carve.js` | `piece(box, draw, { seed, ss })` a hide sprite with texture; `fill`, `cut`, `cutLine`, `ink`, `within`; patterns `scales`, `scalesOpen`, `lattice`, `coin`, `cloud`, `beads`, `beadLine`, `plum`, `waves`, `meander`, `strata`, `flameTongue`, `cutTaper`; `rivet`; `DYE` (the dyes); `smooth`, `poly`, `canvas` |
| `gl.js` | `makeGL(canvas).render(tr, front, opts, lightMap)`: the screen compositor (lamps `[[x, y, I, core]]`, `sigB`, `sigC`, `amb`, `expo`, `haze`, `cloth`, `mir`, `fade`, `bloom`, `vign`, `sat`, `contrast`) |
| `stage.js` | `drawFrame(fr, C, spill)` the lacquered frame with lit inner edges, `drawAudience(fr, a, t)` blurred heads, `drawPillar(fr, x)` foreground wipe, `plaque(w, h, lines, seal, seed)` a hide plaque with the words cut out so they glow |
| `backstage.js` | `silhouette(g, draw, { dir, k, rim })` rim-lit dark shapes, `fistHand`, `pinchHand`, `lampBody`, `flame`, `smoke`, for the view from behind the screen (`camM(cam, -1)`, `mir: -1`) |
| `scenery.js` | `buildScenery()`, `drawLand(tr, C, { burn, flames, river, canopy })`: carved mountains, ground strip, tree, hut, river strip and fire pieces, `groundY(x)` |
| `hud.js` | `drawSub(fr, text, a, slide, seal)` the storyteller's placard (dark lacquer, gold line, vermilion seal) |

## Words

Words are puppets: cut them out of a dark hide `plaque` so they glow with the lamp, carry it on two rods, press it onto the cloth and lift it off. Korean in `"Noto Serif CJK KR"` 900, 100 px or more inside the plaque. Register the cut text with `read()` at its box through `ap(C, ...)` while the plaque is sharp (`press(...).sharp`). A narration line can use the placard `drawSub` on the front layer.

## Moves

| Move | The picture | It says | Built with |
|---|---|---|---|
| the light is the world | lamps flare behind the cloth one by one; the screen bleaches; snuffing them brings colour back | load, heat, a system powering up or down | lamps array with `lampI`, `exposure` |
| press on / lift off | a piece arrives huge and blurred and snaps sharp; leaves growing, blurring, fading | something arrives or is dismissed | `press`, `put` with `s`, `blur`, `alpha` |
| piece swap | one carved piece on a rod replaced by another on a beat | a change of state | two `piece`s, swapped at a time |
| carved and translucent | holes glow, overlaps darken; an open-cut piece against a solid one | inside made visible; good against bad | `cut`, `lattice`, `scalesOpen`, multiply |
| hand-held | low-frequency tremor, harder under tension; tassels and plumes swing | nerves, effort, something alive | `vnoise` jitter, damped pendulum on a `rivet` |
| crash zoom | a few frames of zoom on a percussion hit, then settle | the beat that matters | camera keys around the hit, clamped to the cloth |
| go behind the screen | the mirrored view: lamps, rods, rim-lit hands | how it really works | `camM(cam, -1)`, `mir: -1`, `backstage.js` |
| strip lift-off | a band of scenery is lifted away to show another below | layers, before and after | separate strip pieces with `press` |
| cut-word plaque | a title carved out of hide carried on rods | the name of the thing | `plaque` |

## Camera

Audience seat (the whole stage, frame and heads), a push through the frame onto the cloth, lateral pans across a wide cloth, a locked wide to count changes, a crash zoom of a few frames on a hit, close on a carved detail, the truck round to the back, a pull back into the dark room. When zoomed in past 1, keep the view on the cloth (no black bars); push on frame centre. Transitions are lamps dimming, a pillar wipe, a piece lifting off, a flash to warm white.

## Motion numbers

- Puppets and camera at 24 fps; swapped effect pieces (fire, water) step at 12.
- Tremor about 3 px and 0.018 rad, x1.8 under tension.
- Arrival: scale 2.6 to 1, blur 34 to 0 px over 0.55 s. Exit: scale x1.9, blur +30 px, fade over about 0.9 s.
- A lamp flares to about 1.5x over 0.3 s; a snuffed lamp gutters out over 0.35 s.
- Exposure 1.75 / sqrt(lamps lit); lamp lobe sigma about 700 px, hotspot 120 px; flicker about 6 % at 7 Hz plus a 23 Hz sine.
- A freeze pose on a gong holds about 1 s while loose parts still quiver.

## What breaks it

Flat clip-art pieces (no hide texture, little carving); black silhouettes with no colour; pale thin pieces that vanish on a bright cloth (make rods, shafts and words dark); radiating shapes that read as saw blades; grey corners when overexposed; particles for fire or smoke; a digital crossfade between scenes; a zoom that shows the black beyond the cloth.

## Fonts

`"Noto Serif CJK KR"` (700 and 900) for cut words, seals and the placard. The demo's Cormorant Garamond and Ma Shan Zheng are not installed.

## Performance

The compositor renders at 2/3 of the frame (1280x720) and is scaled up; the hide sprites are cut once in `setup`. Canvas `blur` filters (press-on, rods) cost much in software, so keep few pieces blurred at once. One `check` of the starter took about 60 s on the shared render machine (up to two minutes under load).
