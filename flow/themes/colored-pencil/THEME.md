# colored-pencil

A science plate in coloured pencil on warm toothed paper. The world is a real three.js cutaway (landscape above a ground line, the cut face of the soil below it) that is re-pencilled every frame: a soft side-of-the-lead fill, local-colour hatching, cool cross-hatching in the shadows, sepia accents, and a wobbling graphite contour. Surfaces are drawn in while you watch, so blank paper becomes a finished plate. Ported from Lemo-Opuscar `styles/colored-pencil/demo` (MIT): the demo is one film file, and `engine.js` is its drawing machinery cut out of it; the film's trees, fungus, shots, voice and subtitles are not here. Read `STYLE.md` §2 (the four layers), §5 (why strokes stick) and §6 (camera) before drawing.

## Engine

| File | What it gives |
|---|---|
| `engine.js` | `createPencil({ frameW, frameH, scale })` makes the renderer (GL picture at 2/3 of the frame, printed into `#c`); `pen.mat(opts)` the G-buffer material; `pen.add(geo, mat)`; `pen.render(t, { main, inset, iris }, key)` returns the GL canvas, reused while the 24 fps frame repeats; `pen.camFor(x, y, d)` a camera centring a cut-face point; `pen.proj(v)` world to frame pixels; `pen.boil(t)` the contour's drawing number |
| | `fastTexts(defineFlow(...), pen)`: `TEXTS` skips the GL passes (the boxes depend on the camera only) |
| | Geometry: `Builder` (per-vertex colour, stroke direction, occlusion, reveal time), `tube`, `append`, `chaikin`, `horizon(upper, lower, x0, x1, zBack)` |
| | 2D pencil marks on the frame: `pline` (jittered two-pass pencil line drawn to a length), `curve`, `ring` (the magnifier's circle), `tag` (cream paper tag, words written in), `leader` (line with a paper halo and an open head) |
| | `PAL`, `rgb`, `mulberry`, `vn2`, `fbm1`, `ease5` |

Material options: `id` (0 sky, 1 to 5 landscape, 6 to 10 soil horizons which carry a faint line from the start, 11 to 21 grown things that arrive half coloured, except 14 16 17 19), `kind` (0 plain, 1 soil, 2 bark, 3 foliage, 4 ground, 5 stone, 6 white pencil), `dir` (0 a fixed `angle`, 1 along the tangent, 2 around the form), `rev: [start, dur]` with `sweep: [x0, span]` (a left-to-right colouring of a whole surface), `disc: 1` (absent until its vertex reveal time: growth), `tip`, `wind`. A view is `{ pos, ref, focus: { id: 0..1 }, hide: [ids], redraw: { t, cx, cy, k } }`; keep `ref` fixed for a whole shot.

## Words

There is no Korean handwriting face here, and the demo's glyph skeletons are not in the clone. Must-read Korean goes on a paper `tag` in `"Noto Sans KR"` 500 at 44 px in graphite `#33241C`, revealed by a ragged left-to-right front, one per thing named, with a `leader` to it. `tag` registers the words with `read()` once written. One tag per subject; never a column of labels.

## Moves

| Move | The picture | It says | Built with |
|---|---|---|---|
| the blank half | a finished meadow, the ground below still paper with faint horizon lines | something hidden is about to be shown | soil `mat` with `rev` later than t = 0 |
| horizon sweep | layers coloured in left to right, one after another, as the camera sinks | building up an understanding, layer by layer | `rev` + `sweep` per horizon, staggered starts |
| growth drawn outward | a root, stem or cable appears from its base, tip first, already coloured | a process reaching somewhere | `tube` with `rvfn`, `disc: 1`, `tip` |
| white over dark | fine white threads spreading across dark soil | a network, a connection made | `kind: 6`, ids in 11..21, reveal by distance |
| the magnifier | a pencilled circle round a detail; inside, a closer view drawn from blank paper; the circle grows to fill the frame | zoom in on this one thing | `ring`, a second view as `inset` with `redraw`, `iris` radius growing |
| focus by drawing | one part goes from pale wash to all four layers | this is the subject now | `focus: { id: 0.3 → 1 }` |
| a grain on a thread | an amber grain travels along a structure, the camera trucking beside it | one item carried through | a small mesh moved along a polyline, accent colour |
| the plate | the wide cutaway with everything drawn | the whole system, finished | a wide view after every reveal has run |

The starter: the blank half, a sink with the horizon sweep, the root drawn outward with the grain on its tip, and at the turn focus by drawing on the bulb plus white over dark.

## Camera

Orientation is fixed (a slight downward pitch); the camera only translates: sink (crane down through the ground line), push and pull along z, truck beside a moving thing. To change scale or angle, go through the magnifier. Keep one `ref` per shot so strokes stay glued to surfaces. Interpolate distance in log space.

## Motion numbers

- A surface's four layers arrive over about 1.15 s after its reveal (fill from 0, local colour from 0.1, shading from 0.3, accents from 0.5); grown things finish about twice as fast.
- A horizon sweep takes 0.7 to 1.2 s; horizons start 0.2 to 0.45 s apart.
- The contour boils every 2 frames over 3 drawings, about 1 px; wind and other moving things go on twos (12 a second); the camera on ones.
- The magnifier ring draws in about 0.45 s, then the circle grows to the frame in about 1.25 s.
- A tag pops in 0.18 s, its edge pencils in about 0.3 s, its words write in about 0.4 s.

## What breaks it

Rotating the camera inside a shot (strokes stretch), a blank area waiting more than about a second with no front moving, growth tips that start as white sticks on dark soil, more than one label per subject, glow, blur, translucency or drop shadows, lines thinner than about 1.5 px in a wide view, two accent colours meaning the same thing.

## Fonts

`"Noto Sans KR"` 500 for Korean on tags. The style's own handwriting (LXGW WenKai with glyph skeletons) is not available; do not draw Latin titles in a substitute face pretending to be handwriting.
