# spy-titles

The opening titles of a 1960s spy film that was never made. Four flat inks on paper, every shape cut by hand with scissors, figures reduced to profile silhouettes, and credits that are not captions but the set itself: plates, pillars, steps. Things land on a beat and stop dead. Ported from Lemo-Opuscar `styles/spy-titles/demo` (MIT). The demo's film (its locations, title lettering, timeline, voice, subtitles and sound) is not here. The style's own document is `STYLE.md` beside this file: read §2 (materials), §5 (motion) and §6 (camera) before drawing.

## Engine

| File | What it gives |
|---|---|
| `paper.js` | The demo's paper engine. `C` (inks: `ink`, `paper`, `red`, `mus` and darker `redD`, `musD`, `paperD`, `inkL`), `clear(col)` (ground colour; also the colour of cut gaps), `piece(polys, col, opt)` (one cut piece: gap, paper shadow), `rough` / `roughC(key, fn, seed, amp, step)` (scissor edge, cached so a moving piece keeps its edge), shapes `rectP`, `circP`, `ellP`, `arcP`, `smooth`, `xf`, `silhouette(fn, opt)` and `slit` (a figure merged into one outline with joint slits), `paperFinish()` (paper texture; call last), `S` (scene state: `S.bg`, `S.gap`). One change from the demo, in `silhouette()`: see Fonts and rendering below. |
| `chars.js` | The demo's rigs, unchanged: `agentSide(x, y, s, pose, opt)` (returns `{ wrist }`), `agentFront`, `courierSide`, `courierFront`, poses `AGENT_POSE` (`stand`, `flatten`, `skid`, `overShoulder`, `leap`, `reach`), `COURIER_POSE`, cycles `runPose(p)`, `walkPose(p)`, `coRunPose(p)`, the object of the chase `key(x, y, s, rot)` and `keyholeP`. Scale 1 is a figure about 540 px tall, origin between the feet. |
| `type.js` | Cut letters. `layout(str, size, { track, face })`, `drawLine(lay, x, y, { col, seed, jit, amp, gap, shadow, each })`, `cutLetter`, `FONTS` (pass to `defineFlow`), `FACE`. Written for this port in place of the demo's `glyph.js`: see Fonts. |
| `stage.js` | Cut out of the demo's scene and film files: `cam(cx, cy, s)`, `view()`, `toScreen(x, y)`, `CAM`; `beats(bpm)` giving `BEAT`, `BAR`, `B(bar, beat)`; `twos(t)` (12 fps for puppets); `land(t, tl, d)` (slide in, stop dead on `tl`); `CUT_ANG`, `DIR`, `NRM`, `gridField(prog, opt)` (the diagonal grid); `snapshot(key, fn)` and `strips(img, p, opt)` (shatter into diagonal strips); `blendPose(a, b, u)`. |

A frame is drawn in this order: `cam(...)`, `clear(ground)`, background props in a darker ground colour, credits, figures, the object, `paperFinish()`. `paper.js` draws on the page's canvas `#c` through its own `g`; the `g` that `defineFlow` passes is the same context.

## Words

Words are cut paper: `layout` + `drawLine`, never canvas text. Korean and Latin go through the same scissors. When letters sit on a plate, set `S.bg` to the plate's colour while drawing them (pass `gap: 0` for small type) and set it back to the ground afterwards, or the cut gap shows in the wrong colour. Register a credit with `read()` once it has landed, with a box from `toScreen` and `CAM.s`, and only while that box is inside the frame. One credit per place; small Latin lines are texture.

## Moves

| Move | The picture | It says | Built with |
|---|---|---|---|
| type is the set | a credit is a plate, a pillar, a step or a carriage, and the figure acts on it | the stages are places you can stand on | `piece` + `drawLine`, figure coordinates taken from the credit's box |
| credits are rhythm | each credit slides in along a line and stops dead on a beat | a list, a line-up, steps in order | `beats`, `land` |
| graphic match cut | a circle keeps its centre and size across a hard cut and becomes another thing | this is like that; speed | two scenes switched on a beat, `circP` at one position |
| diagonal grid | one 30 degree cut multiplies into a grid, and pieces fly back along it | many parts, one plan | `gridField`, `DIR`, `NRM` |
| silhouette puppets | profile cut-outs whose acting is outline and timing, on twos | someone carries the job | `agentSide`, `courierSide`, `runPose`, `twos` |
| stop-time | on the stab everything freezes, also the background | the moment that counts | hold `u` at the stab; a hard pose change |
| hero circle | the figure against one giant cream circle | arrival, the result | `circP` behind the figure, cut in on the stab |
| shatter | the finished picture leaves in diagonal strips | the old state is gone | `snapshot`, `strips` |
| the object is the title | what was carried becomes the last piece put in place | the result is the thing itself | `key` (or your own piece on a black backing) |

The starter shows type is the set with credits are rhythm: three plates form a stair, the agent takes the key, climbs, and holds it up against the circle on the stab.

## Camera

Flat and decisive, on ones. Open wide on a whole credit or truck in on it, track sideways in one screen direction, cut hard on a stab, lock on a single shape, pan down a column of type, push into a letter until it fills the frame. Diagonals near 30 degrees, large flat grounds, small figures against big type. No dissolves, no perspective.

## Motion numbers

- 132 BPM, a beat is 0.4545 s. Landings, cuts and pose changes sit on beats or half beats.
- Figures, hands, landing letters: on twos (12 fps). Camera, sliding credits, growing grid: every frame.
- A credit slides in over about 0.2 s with an ease-out and stops dead.
- A run cycle is two beats (one step a beat), lean 0.3 rad, the tie flying back. A walk is one step a beat.
- Stop-time lasts about two beats.
- A shatter takes 0.75 s per strip, strips 0.02 s apart, alternating directions.

## What breaks it

A gradient, a glow, a soft shadow larger than the paper shadow, a fifth colour. Edges that crawl (cut in screen space instead of cached local space). Black background props, which read as letters: use a darker ground colour. A figure whose parts are each outlined (use the silhouette layer). A credit that is only ever seen in part. The object in the same ink as its ground without its black backing. A stepped camera. Canvas text for a credit.

## Fonts and rendering

The demo cut League Gothic outlines read with opentype.js; neither the font nor the library is used. `type.js` draws each glyph once with an installed font on an offscreen canvas, traces its outline from the pixels and cuts that outline with the same rough edge, rotation and baseline jitter. Latin is `"Liberation Sans Narrow"` 700, Korean `"Noto Sans KR"` / `"Noto Sans CJK KR"` 900 squeezed to 84 % width so it sits beside the condensed Latin. Change `FACE` to use other installed faces.

`paper.js` differs from the demo in `silhouette()` only: the two layer canvases are software canvases and the figure's paper shadow is composed on one of them before it is pasted. With the demo's code the same frame did not always render to the same pixels in the GPU-backed headless browser (blocks appeared at the joint slits), which `check` rejects.
