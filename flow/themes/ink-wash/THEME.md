# ink-wash

Ink painting on rice paper, painted while you watch. Black ink in five tones on warm paper, one vermilion for the seal, and most of the sheet left empty. There are no outlines and no flat fills: a form is a loaded brushstroke whose dark edge is its contour, a wet wash that bleeds into the paper, or a fast dry stroke where the paper shows through the bristle tracks. Things are painted into existence in stroke order; nothing is cut to or eased like a shape. Ported from Lemo-Opuscar `styles/ink-wash/demo` (MIT). The demo's swordsman rig, its face, its written character 水, its river scenes, shots, voice and score are not here. The style's own document is `STYLE.md` beside this file: read §2 (tones, the stroke model, the two layers), §5 and §9 before drawing.

## Engine

| File | What it gives |
|---|---|
| `ink.js` | Unchanged. `TONE` (jiao .96, nong .82, zhong .6, dan .34, qing .16). `mk(points, { w, tone, dry, wet, prof, darkDir, side, brWet, body, nb, seed })` builds a stroke; `draw(L, stroke, p, alpha)` draws it up to `p`; `drawSeq(L, strokes, p)` draws a group in writing order; `mass(ctx, polygon, alpha, jitter, seed, gradient)`; `blot(ctx, x, y, r, alpha, rot, squash, seed)`; `qpts`; `reseed` |
| `comp.js` | Unchanged. `layerSet(W, H)` gives a picture's three canvases (`wet`, `dry`, `col`), `L.ink` for `draw`, `L.clear()`, `L.xf(s, tx, ty)` for the camera. `makeComp(canvas)` returns `comp(A, B, { bleed, rim, paper: [-tx, -ty, s], trans, rev, shake, flash, fade, vig, warm })`: the WebGL2 rice-paper compositor (wet bleed, pigment pooled at edges, paper tooth on dry ink, the paper itself, an ink-bloom transition from picture A to B, an ink-bloom reveal of A) |
| `land.js` | Unchanged. `ridgeFn(peaks, base, seed, rough)`, `mountainLayer({ W, H, ridge, depth, tone, rim, mist, seed, xmask })` (a cached mountain body that sinks into mist), `cun` (texture strokes and moss dots along a ridge), `cliff`, `pine`, `reed`, `ripple` (an open ink ring) |
| `wave.js` | Unchanged. `wave(L, { x, y, s, rise, curl, t, seed, am })` and `waveShape`: one large gestural wave, a pale body with loaded strokes along its face |
| `seal.js` | `seal(ctx, x, y, size, alpha, seed)`: the vermilion square seal, its lines knocked out, with paste speckles. Draw it on the `col` layer. `VERM` (moved here from the demo's figure rig) |
| `inscribe.js` | From the demo's `subs.js`. `inscribe(L, text, x, y, alpha, { size, font, k })`: an inscription in the empty paper with a small vermilion square at the start of the line; it appears wet and dries sharp, and returns its box for `read()`. `FONT` |

A frame: `A.clear()`, `A.xf(s, tx, ty)`, draw washes and cached layers into `A.cw`, strokes through `A.ink`, vermilion into `A.cc`, then `comp(A, null, { bleed: 5 * s, rim: 1, paper: [-tx, -ty, s] })` and print the compositor's canvas into `g`. Passing the camera to `paper` keeps the paper fixed to the world. The layers and the compositor may run smaller than the frame (the starter uses 0.5; its `check` took 1 min 46 s on a busy machine, 2 min 43 s at 0.6): build `layerSet` and the canvas at that size and fold the factor into `s`, `tx`, `ty`.

Build strokes once (outside `draw`) with fixed seeds, and animate only `p`: a stroke rebuilt with a new seed every frame makes the flying-white gaps crawl.

## Words

Words are inscriptions: small serif type in burnt ink, set in the empty paper of the shot, at most two short lines, each starting with a small vermilion square. Korean is set in `"Noto Serif CJK KR"` 600 (the demo used Cormorant Garamond italic, which is not installed, and traced brush calligraphy from a font skeleton that is not in the clone). Register a line with `read()` from the box `inscribe` returns once its alpha reaches 0.9. Never red type; the only red is the seal and the line marks.

## Moves

| Move | The picture | It says | Built with |
|---|---|---|---|
| one stroke is everything | a drop or a single line lands on blank paper and the picture grows out of it | a beginning; the whole job from one input | `blot` into the wet layer, then strokes drawn from that point |
| painted into existence | a mountain appears as its ridge stroke travels, the wash and texture following the brush | work being done, in order | `draw(L, stroke, p)`, a clip that follows the stroke's front for `mountainLayer` and `cun` |
| flying white | after a hold, one fast dry stroke crosses the frame in about four frames | a decision, a cut, the moment of the result | `mk(..., { dry: .8, nb: 40+, prof: 'nail' })`, `p` from 0 to 1 in 4 / 30 s |
| emptiness is matter | ink is lifted and paper white appears where something opens | a gap, a door, something removed | `destination-out` on the layers, or `rev` in `comp` |
| ink bloom | the next picture grows inside a spreading blot with a dark tide-line | one state passing into another | `comp(A, B, { trans: [cx, cy, radius, 1] })` |
| the handscroll | one long painting panned right to left, then seen whole | a process as one continuous thing | a wide world, `A.xf` moving along it, a pull-back |
| splitting a mass | a dark mass is cut; one half rises and fades, one slumps | a barrier broken, one thing made two | two clips either side of the cut stroke, each with its own transform |
| the seal | a vermilion square comes down slightly large and presses flat | done, signed, accepted | `seal` on `A.cc`, size 1.25 to 1 in 0.12 s |
| rings on water | open ink rings widen and fade on blank paper | a consequence spreading | `ripple` with radius and alpha from `t` |

The starter shows *one stroke is everything* through to *flying white*: a drop lands (받기), a mountain is painted out of it (처리), the sheet holds still, one dry stroke crosses it, and only then the rings spread and the seal comes down (결과).

## Camera

The sheet is the stage. A locked frame while something is painted; a right-to-left pan along a handscroll; a vertical tilt down a hanging scroll; lateral tracking with lead room and slow far parallax; a high wide with one small mark in blank paper; a slow push-in during a hold; a pull-back until a mark joins the whole; a return to an earlier framing. Keep 60 to 80 % of the frame empty. The only hard cut is to an extreme close-up. Transitions are blooms, pans or mist, never a dissolve.

## Motion numbers

- Figures and hand-drawn things step at 12 fps; the camera, blooms, ripples and spatter move on ones.
- A hold before the decisive stroke with at most a 5 % push-in; the stroke crosses in about 4 frames; consequences start after it ends.
- Wet bleed is about 5 px at scale 1 (`bleed: 5 * s`); rim (edge pigment) 0.8 to 1.
- An inscription goes from wet to dry in about 0.35 s. The seal lands in 0.12 s.
- Paper `#F2ECDE`, vermilion `#B02E22`.

## What breaks it

Closed outlines and flat fills. A second colour. Dry brush that looks like a dashed line (keep `dry` under about .85 and let the load fall along the stroke). Parallel pale strokes for a body (use one mass and two loaded strokes). A frame filled edge to edge with ink. Tweened shapes. Text in boxes. Strokes that change seed between frames.

## Fonts

`"Noto Serif CJK KR"` 600 for Korean inscriptions, `"Liberation Serif"` italic for Latin. The demo's Cormorant Garamond and Ma Shan Zheng are not installed.
