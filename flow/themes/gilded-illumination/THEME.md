# gilded-illumination

One painted miniature that fills the frame. Shapes are flat mineral pigment with a darker band inside a firm ink line, white lead sits on them as strokes, pearls and dot triads, and gold is real leaf: laid in squares with seams, dark and warm until a light inside the picture crosses it. The sky stays deep ultramarine; the picture gets brighter only because more of its gold is lit. Ported from Lemo-Opuscar `styles/gilded-illumination/demo` (MIT): the demo's three scripts were tangled with its film, so the reusable drawing kit, painters and light pass were cut out into one `engine.js`; the film's world, its girl, shots, subtitles and sound are not here. The style's own document is `STYLE.md` beside this file: read §2 (materials), §6 (camera) and §9 (pitfalls) before drawing.

## Engine

| File | What it gives |
|---|---|
| `engine.js` | everything, as `import * as G from '/themes/gilded-illumination/engine.js'` |

| Export | Use |
|---|---|
| `init()` | once in `setup`: builds the leaf, speck, grain and ultramarine textures and the offscreen frame |
| `begin(cam, dim)` | starts a frame, returns the context to paint on, already under the camera `{x, y, z, r}`; `dim` 0..1 is how dark all gold lies |
| `finish(g, { lights, amb, night, glow, lamps })` | grain, night, then light on gold only, then the frame onto the flow's canvas. Lights are in world units: `{type:'r', x, y, r, a}` a lamp, `{type:'b', x, y, nx, ny, w, a}` a band, `{type:'o', x, y, rad, w, a}` a ring |
| `WW`, `WH`, `BRD`, `WHOLE`, `camMatrix` | the picture is 4800 x 2700 units with a 120-unit border; `WHOLE` is the camera that shows all of it |
| `leaf(g, path, box, o)`, `gold`, `leafCord(g, path, w)`, `gpush(x, y, r, k)` | gold leaf filled into a path (also written into the light mask), a gold cord, a point that throws a star flash when lit. `o.dim` darkens one piece |
| `paint(g, path, fill, rim, rimW, lw)`, `shape`, `rimShade`, `ink`, `hiLine` | the pigment recipe: fill, inner darker band, ink line, white-lead stroke. `paint` also covers gold behind it |
| `triad`, `pearls`, `pearlLine`, `star8` | white-lead dots and the eight-pointed star |
| `P2`, `polyPath`, `catmull`, `tubePath`, `arclen`, `alongPath`, `spirePts` | paths |
| `drawSky(g, wtri)`, `drawStar(g, s)`, `drawCloud(g, c)` | the ultramarine ground, a raised gold star, a scalloped cloud |
| `cluster(out, R, cx, by, h, w, n, cols)`, `mesa`, `drawSpire(g, s)`, `PALE`, `MIDP` | stepped leaning rock in clumps, far (pale) and middle palettes |
| `drawMeadow(g, top, humps)`, `drawPath(g, pts)`, `drawTree(g, T, front)` | green ground with flowers, a pale road, round trees with gold fruit and cypresses |
| `roundel(g, cx, cy, R, k, o)`, `drawSun(g, S, o)` | a gilded disc in a vermilion ring; the great sunburst with `o.dim`, `o.rayDim(k)`, `o.glory`, `o.ring` (a lit region spreading from a point) |
| `drawLantern`, `drawLampGlory` | a small lamp and its painted rays |
| `drawBorder(g, k)` | the patterned border growing from the four corners |
| `scroll(g, cx, cy, hw, open, k)`, `inscribe(g, read, id, text, cx, cy, size, wipe)` | a vellum speech scroll and brown-ink words wiped on by the pen |
| pigments | `ULTRA`, `VERM`, `VERD`, `VERDI`, `ROSE`, `AZUR`, `LILAC`, `WHITE`, `INK`, `VELL`, each with `_D` / `_L` where it has them |

Sizes inside the kit (leaf squares of 100 units, pearls, line weights that follow the zoom) are made for the 4800 x 2700 picture seen whole at zoom 0.4. Lay out in those units and move the camera.

## Words

Words live inside the picture, on a vellum scroll. `inscribe` draws them in `"Noto Serif KR"` (installed here as `"Noto Serif CJK KR"`) 600 in brown ink, wiped on left to right, and registers them with `read` once complete, at their place on screen. A size of 110 units is 44 px in the whole picture. The demo's display faces (Uncial, a Gothic, an old-style roman) are not installed and are not imitated.

## Moves

| Move | The picture | It says | Built with |
|---|---|---|---|
| lit by a lamp | a small light travels; gold brightens only near it and sinks behind | something that changes what it passes | a `'r'` light that follows `drawLantern`, pieces drawn with `dim` near 1 |
| the touch | a flame meets a large dark leaf; two thin gold rings spread, squares and rays light in turn | the moment it starts working | `drawSun` with `ring` and `rayDim`, two `'o'` lights |
| gold laid, then lit | gold is in the picture dark; later a band crosses and each square flashes | a finished thing revealed, a list of treasures | `begin(cam, dim)` high, then a `'b'` light and falling `dim` |
| into the material | the frame opens inside leaf squares and seams and pulls out to the picture | where a thing comes from | camera zoom from about 10 down, log interpolated |
| continuous narration | the same figure stands at several places of one painting | a journey with stations | `roundel` behind each, one road from `drawPath` |
| through the frame | a framed close-up; the camera pushes through the frame into the world | introducing a hero, a new chapter | a `leaf` frame drawn in screen space, zoom |
| painted in layers | a thing appears as it is made: gold and its flash, colour, rim, ink, white lead | a reveal, a signature | draw the layers with staggered alphas, never one fade |
| holy card | one object centred on a gold ground in a painted frame, its name on a scroll | one tool, one result | `leaf` ground, `drawBorder`, `scroll` |
| whole painting | the pull back to everything at once, the border growing from its corners | it was one picture all along | camera to `WHOLE`, `drawBorder(g, k)` |

The starter uses lit by a lamp, then the touch, and ends on the whole painting.

## Camera

A flat camera over the painting: centre, zoom (interpolate its logarithm), a little roll. Follow along the road, pull back to the whole picture, hold still while light rakes. Framing changes by continuous zoom, a push through a frame, a foreground rock or cloud crossing, or a hard cut on a circle. No page turns, slides or dissolves.

## Motion numbers

- The touch is short: rings spread for about 0.75 s, the second 0.18 s after the first; rays light one after another about 0.02 s apart.
- Words are pen-wiped in 0.3 to 0.55 s; a scroll unrolls from its middle in about 0.3 s.
- The border grows from the corners over 0.6 s here (2.3 s in the demo's long ending).
- `night` 0.55 for the dark picture, about 0.3 once the light is back; `amb` no higher than about 0.45. Lit leaf is capped below white by the light pass.
- Small things appear with one spring (`popS`); the painting and laid gold never move, only light, the traveller and the camera.

## What breaks it

A soft gradient that models a form; hairline outlines; plain yellow standing in for leaf; gold lit from the first frame, so nothing is left to reveal; a white flash or a wide glow at the climax; a sky that turns pale when the light returns; spires in an even row; words outside a scroll or plaque; a scroll that moves or changes size. Heavy to render: every frame reads the canvas back for the light pass, so keep one picture per flow.

## Fonts

`"Noto Serif KR"` / `"Noto Serif CJK KR"` 600 for all words.
