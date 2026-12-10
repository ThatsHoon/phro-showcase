# paper-lantern

A paper-cut lightbox: a shallow box holding a stack of cut card sheets, lit from behind. Each sheet is one flat colour, pale and translucent at the back, nearly black at the front, and that ladder of values is the depth. A warm source glows through the paper, windows and lamps burn through holes, and a spot from above throws soft shadows from each sheet onto the next. Ported from Lemo-Opuscar `styles/paper-lantern/demo/src` (MIT) on three.js 0.170 (`/vendor/three`); `paper.js`, `stage.js`, `post.js` and `lib.js` are the demo's files with a credit line on top (in `post.js` the depth-of-field gather takes 32 taps instead of 96), `engine.js` holds the motifs and the frame printer cut out of the film's shot files. The night train, its track, its stations, the timeline, voice and subtitles are not here. The style's own document is `STYLE.md` beside this file: read §2 (materials), §3 (colour ladder) and §5 (motion) before drawing.

## Engine

| File | What it gives |
|---|---|
| `paper.js` | `sheet({ U, w, h, draw, glowDraw, glow, glowCol, trans, z, x, y, ax, ay, shadow, recv, finish, ppm })`: one lit paper layer in metres (y up) with per-sheet uniforms in `material.userData.u` (`uGlowLit` switches its windows, `uGR` lights windows only inside a radius, `uTrans` how much backlight passes). `skyPanel`, `moon` + `setMoon`, `burst`, `text`, `paint`, `finish`, `PPM` |
| `stage.js` | `stage({ light, lightR, lightCol, key, keyCol, keyPos, keyTarget, amb, floor })` returns `{ scene, U, cam, add }`: the box with its top spot (VSM shadows) and the shared backlight uniforms (`U.uLit` is the master switch). `aim(cam, [px,py,pz, tx,ty,tz], t)` points the camera with a hand-held drift |
| `post.js` | `Pipe`: depth of field from the depth buffer, bloom, and the final grade (`expo, vig, sat, contrast, lift, gain`), every key falling back to its default each frame |
| `lib.js` | `seg`, `ss`, `eio`, `eo`, `ei`, `lerp`, `mulberry`, `vnoise`, `track`, `env` |
| `engine.js` | `PAPER` + `tint(mesh, hex)` (sheets are cut grey and coloured by material), `cut(x, fn)` for holes, motifs `peaks`, `firs`, `fir`, `band`, `glowDisc`, `lampPost`; `lightbox(W, H, scale)` → `print(g, { S, post }, grade)` renders the box and copies it into the flow canvas (shadows drawn once, see Rendering cost); `toFrame(cam, p, W, H)` |

A flow builds its sheets once in `setup` (`lightbox(W, H, scale)` there too), then in `draw` sets positions and uniforms from `t`, calls `aim`, `print`, and draws its words on `g` last.

## Words

Words in this medium are paper: a cream strip with a lit top edge and a dark lower edge that grows out from one end and casts a soft shadow. The starter draws them on the 2D canvas after the print (`lightLabel` in `starter/flow.js`), in `"Noto Serif CJK KR"` 700 with dark ink, and registers each one with `read()` once it has fully grown. One red seal on the strip that carries the result is the stack's single accent. Keep every lamp, window and the source glow clear of a strip.

## Moves

| Move | The picture | What it says | Built with |
|---|---|---|---|
| the lamp turns on | the source swells, then each sheet lights back to front, then the windows | something wakes; work begins | `U.uLit`, per-sheet `uTrans` in a stagger, `uGlowLit` |
| windows spread | the windows of a village light outward from one house | one thing reached many | `uGR` with a growing radius |
| light carried in | a small lantern travels a road and goes into a house, which flares | an input arriving and being taken in | a small `sheet` with a glow pane, `glowDisc`, `burst` |
| depth as distance | ranges stacked into the box; travel moves each at its own speed | far away, a long way to go | sheets at several `z`, a lateral `aim` |
| paper that writes itself | a strip grows from its anchor edge on the beat | a term, a name, a line of a recipe | a strip on `g` clipped to `w * p`, or a `sheet` scaled on x with its map repeat |
| two windows, one light | two lit places share one source between them | two parties joined by one thing | two glow sheets, `uLight` placed between them |
| burst from an opened thing | a lid lifts and an analytic glow spills out | a discovery, a delivery | `burst(w, h)` with its `k` |
| locked frame, only light | nothing moves but the light; windows go out one by one | waiting, a day ending, a process winding down | `uGlowLit` falling per sheet, camera held |

## Camera

Short moves, because the lens is small and the box shallow: a slow dolly in nearly frontal, a slow pull out, a rack of focus between sheets (`post().focus` is the camera distance to the sheet in focus), lateral travel with parallax, a tilt up or down the stack. Box edges are either fully out of frame or clearly in it, never half. No whip pans, no digital zoom; changes of place are dissolves, a light going off and on, or a near sheet wiping across.

## Motion numbers

- A light cue: the source first, then the sheets back to front about 0.2 to 0.4 s apart, then the windows. Flicker is `1 + 0.06·sin(7.3t)·sin(3.1t)`.
- Backlight translucency `trans` runs from about 0.85 at the back to 0.04 at the front.
- Hand-held drift about 0.6 mm at 0.35 Hz (the `aim` default).
- Bloom strength 0.3, radius 0.5, threshold 1.1 to 1.15; depth of field aperture about 9 to 10, `maxCoc` 8 to 10 px.
- Units are metres: sheets from z −0.142 (sky) to −0.03 (front); camera at z 0.4 to 0.46, fov 26°.

## What breaks it

A pale front sheet (it flattens the box), more than one warm colour or more than one accent, a glow or lamp under a word, shadows switched off, a sheet bent, squashed or morphed, a sheet wider than the box in a framed shot, a radial-gradient texture used as a glow (its square edge shows: use `glowDisc` or `burst`), and a whole sheet lighting at once where a stagger was meant.

## Fonts

`"Noto Serif CJK KR"` 700 for Korean words on the paper strips (the demo's Noto Serif SC and Cormorant files are not here; `"Noto Serif KR"` is not installed on this machine, the CJK KR cut is). Latin, if any, in `"Noto Serif"`.

## Rendering cost

The render browser draws WebGL in software, and `check` renders about 65 frames. The starter renders the box at 2/3 of the frame (`lightbox(W, H, 2 / 3)`, drawn up to the frame; the lens blur hides it, the Korean strips are drawn at full size on top), with a 1024 shadow map and about eight sheets. `lightbox` draws the soft shadows once and keeps them, because the sheets stand still; a sheet that moves (the starter's lantern) has `castShadow = false`, or set `box.still = false` to redraw shadows every frame at about twice the cost. `check` takes several minutes on a shared machine. Each extra full-width sheet, a larger scale or a larger `maxCoc` costs time in every frame.
