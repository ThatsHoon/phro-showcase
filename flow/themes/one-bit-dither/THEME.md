# one-bit-dither

A small 3D world shown in exactly two inks. three.js renders an ordinary lit scene at 960×540; a second pass writes each surface's normal, depth and a Bayer threshold pinned to the object itself; a third pass turns every pixel into ink or paper and draws one-pixel outlines where depth or normal breaks. The result is scaled up nearest-neighbour, so tone is only ever dot density and the pattern rides on the surfaces when the camera moves. Ported from Lemo-Opuscar `styles/one-bit-dither/demo` (MIT); `pipe.js` and `noise.js` are unchanged, `kit.js` only names installed fonts. The demo's sets (moon, telescope, room, town), its photographs, timeline, words and sound are not here. Read `STYLE.md` §2 (passes, anchoring) and §5 (motion) before drawing.

## Engine

| File | What it gives |
|---|---|
| `pipe.js` | `RW, RH` (960×540); `new Pipe(renderer)`, `pipe.target()`, `pipe.render(scene, camera, rt, { lo, hi, exp, gam, cell, edge, edgeK, lineLum, focus, ap, maxCoc })`; `new Present(renderer, ink, paper)`, `present.draw(a, b, mix, invert, mode, block)` (mode 0 ordered dissolve, 1 block dissolve, 2 fax-scan wipe); layers `L_EDGE`, `L_FLAT` (no outline: sky, glows), `L_SCREEN` (screen-locked threshold: big plain planes) |
| `kit.js` | `grey(v)`, `glow(v)`, `add`, `box`, `cyl`, `rod`, `V`; `canvasTex`; `printMat(tex, { text, bias, hook, uniforms, decl })` printed paper that stays crisp when magnified; `halftoneMat(tex, cells)` a 45° newspaper screen; `paperCanvas(w, h, draw)` text canvases that return each line's rectangle; `atkinson`, `grayOf`, `bitsCanvas` for error-diffused prints; `screenBox(mesh, corners, camera, W, H)` a printed rectangle in frame pixels |
| `noise.js` | seeded value noise `n2`, `n3`, `fbm2` and the matching GLSL `GLSL_NOISE`, for terrain and rough shapes |

Set up: a WebGL renderer on its own 960×540 canvas (`antialias: false`, `preserveDrawingBuffer: true`, PCF shadows, linear output, no tone mapping). Each frame: move things from `t`, `pipe.render`, `present.draw`, then `g.imageSmoothingEnabled = false; g.drawImage(glCanvas, 0, 0, W, H)`. The starter keeps rendered frames by time, because `check` asks for the same times more than once.

## Words

All words are printed on objects (a sheet, a card on a machine, a stamp) with `paperCanvas` and `printMat({ text: true })`, then dithered with the world. Nothing is drawn over the picture. Register each printed line with `read()` through `screenBox`, only while its box is inside the frame. Korean must-read text is heavy (900) and at least 22 internal pixels tall, which is 44 px in the frame; keep it on a pale card or an unprinted part of the page, never on a mid-tone surface.

## Moves

| Move | The picture | It says | Built with |
|---|---|---|---|
| print line by line | a head or drum writes a picture onto blank paper, one row at a time | something arriving, assembled from a signal | `printMat` with a `hook` that blanks rows past a `uRow` uniform |
| change of dot | the camera passes from the world (ordered dots) to a print (error diffusion) to a page (halftone) | the same thing carried from one medium to another | `printMat` on an `atkinson` print, `halftoneMat` on a page |
| fall through the dots | push into one printed dot until it fills the frame; the next scene resolves from coarse cells | going inside a picture, a map, a record | `pipe.render(..., { cell: 32 → 1 })` in powers of two, block dissolve |
| inversion strike | ink and paper swap for one frame | an impact: a stamp, a verdict, a flash | `present.draw(rt, null, 0, true)` for 1/30 s |
| rim in the dark | a dark object on a dark ground keeps a paper outline | revelation by silhouette | backlight, `lineLum` low |
| density time-lapse | a window, wall or sky thins from dense to sparse dots during a held move | hours passing, a level draining or filling | animate the light or the material value over a few seconds |
| fax-scan wipe | the next picture replaces this one row by row under a two-row inverted bar | one record replacing another | `present.draw(a, b, p, false, 2)` |
| stamp landing | a stamp impression pops in with a two-frame scale and an inverted frame | a decision taken | an `alphaMap` plane, `scale 1.35 → 1`, inversion |

## Camera

Smooth, eased, never a velocity cliff (the whole pattern jumps at once). Macro locked to a surface, ride a print head, low glide over a surface, orbit to backlight, exponential pull-back keyed on log distance from rest, locked frame for verdicts. Keep turns under about 3° per frame. No cross-fades: a hard cut, a block dissolve, a fax-scan wipe or an inversion.

## Motion numbers

- Internal frame 960×540, scaled ×2 nearest-neighbour.
- Stamp: visible from its frame, scale 1.35 for two frames (2/30 s), then 1; one inverted frame on landing.
- Pull-back: from rest, keyed on log distance, peak about 15% per frame; the starter goes ×2.8 in 1.0 s.
- Coarse resolve: cells 32, 16, 8, 4, 2, 1 px, about four frames per level.
- Threshold window `lo 0.1, hi 0.8` gives solid ink in shadow and open paper in the lamp's pool.

## What breaks it

Grey anywhere (anti-aliased text drawn on the frame, a cross-fade, a blur, lossy frames), a threshold locked to the screen on a moving object (the pattern swims), thin repeating structure that crawls, a frame with no solid ink and no open paper (it reads as noise), small text on a busy dither, a third colour, a velocity cliff in the camera.

## Fonts

`"Noto Sans KR"` 900 (falls back to `"Noto Sans CJK KR"` here) for Korean stamps, headers and cards; `"Courier 10 Pitch"` 700 with a light stroke for typewriter labels. The demo's own font files (Noto SC, LXGW WenKai, Architects Daughter, Newsreader, Anton) are not used.
