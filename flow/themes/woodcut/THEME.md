# woodcut

A relief print that carves itself. The frame is a black wood block inside a paper margin, and light exists only where a knife has removed wood: bright is many wide cuts, dark is wood left alone. Pictures do not fade in, they are cut stroke by stroke, coarse gouges first. There is at most one colour plate, and it shows only inside the cuts, for the one thing that burns. Ported from Lemo-Opuscar `styles/woodcut/demo` (MIT): the five engine files are the demo's `engine/` folder with only their import paths changed, `trans.js` is unchanged, `stage.js` is the demo's stage with its world import and font removed. The demo's valley, figures, hands, workshop, shots, voice and sound are not here. The style's own document is `STYLE.md` beside this file: read §2 (knife classes and the hatching grammar), §3 (the one colour) and §9 before drawing.

The print pass is a WebGL2 fragment shader (no three.js). The flow draws a mask canvas (black wood, white cuts) and a colour plate canvas, prints them, and the result is copied into the flow canvas with `drawImage`.

## Engine

| File | What it gives |
|---|---|
| `index.js` | the public API, import this one. `canvas()`; `shape(polys, o)` (a carved solid: black silhouette, white halo, hatching that follows the form; returns `{ draw(g, t), strokes, halo, reg }`); `cutAlong(path, o)` (a path as separate hand cuts); `rays(cx, cy, o)` (a burst of carved light; `a0`, `a1` limit the fan); `flecks(pts, o)` (stab cuts: snow, sparks); `plate(c, polys, a)` (paint the colour plate); `fillPoly`, `offsetPoly`, `ellipse`, `rect`; re-exports everything below |
| `knife.js` | `mkStroke`, `drawStrokes(g, strokes, { t, color, tips })` (cuts with a reveal time are carved live up to `t`; `color: '#000'` inks wood back in), `spline`, `resample`, `xform`, `chip` |
| `hatch.js` | `Region(polys or drawFn, { res, bbox })`, `hatch(region, { dir, tone, sp, wmax, lo, hi, seg, gap, reveal })`, `lines`, `light(x, y, z)`, `reliefTone`, `dirAngle`, `dirRadial`, `dirRing`, `dirContour` |
| `print.js` | `makePrinter(W, H).render(mask, plate, { mode: 'print' or 'block', seed, inkSeed, plate: '#hex', reg: [dx, dy], edge, ink, paper, sheen, wetX })` returns a canvas |
| `filter.js` | `woodcutFilter(image, { rect, sp, black, white, gamma, region, reveal })`: turns an image or a sculpted height field into cuts that follow its light |
| `stage.js` | the plate: `IMG` (the printed area, 36, 36, 1848x912), `M`/`m` and `C`/`c` (mask and plate canvases), `begin(cam, { full, mirror })` with `cam = { x, y, z, r }`, `end()`, `caption(text, a, { size, font, weight })` (letterpress in the bottom margin, returns its box), `print(g, o)`, `SERIF` |
| `trans.js` | `curl(g, front, back, xf, r)` and `peelState(u)`: a sheet peeling off the block on a cylinder. Not used by the starter |

A reveal is `{ t0, t1, key(x, y) -> 0..1, speed }`: `key` orders the cuts (0 first), `speed` is the knife in px per second. Build shapes once, in `setup`; `Region` and `hatch` are too slow to run per frame.

## Words

A caption is letterpress in the paper margin under the plate, never over the image: `caption()` with `"Noto Serif KR"` 700 at 52 px, in ink, printed through the same pass. It returns its box; pass that to `read()`. Ink comes up at once and is replaced on a cut. A title may be carved instead: text drawn white on the mask inside `begin`/`end`. The demo's IM Fell English is not installed.

## Moves

| Move | The picture | It says | Built with |
|---|---|---|---|
| light is carved | a fan of wide gouges bursts from one point across uncut black | it works now; the moment of result | `rays` with a reveal, then `hatch` on what the light reaches |
| carving is time | a form's hatching appears cut by cut, outline first, fine lines last | patient work, a build | `shape` with `reveal`, the halo cut before the hatching |
| the one colour | colour floods the cuts at the peak, then withdraws to one small shape | the single thing that matters | `plate` on a growing shape, then only on the core |
| stab cuts | white flecks over black; they can stop, or be inked back until the black is clean | noise, weather, errors clearing | `flecks`, re-cut on twos; `drawStrokes(..., { color: '#000' })` to ink back |
| mirrored block, true print | a backwards word on glossy wood; the sheet is pulled and it reads true | put right; the proof | `begin(cam, { full: true, mirror: true })`, `mode: 'block'`, then `curl` |
| new impression | a hard cut with two frames out of register | next plate, next state | `reg: [9, 5]` for two frames, a new `inkSeed` |
| frame in a frame | a door or window of carved white inside the black plate | waiting outside, a boundary | a `white: true` shape with black cuts |
| filtered sculpt | a close object whose cuts wrap its volume | touch, a tool, a hand | a height field drawn on a canvas, through `woodcutFilter` |

## Camera

The camera moves over the plate; the paper margin never moves. Follow the knife tip or the brightest cut. A continuous pull-back while cuts spread (a line becomes a world), a locked plate held for reading, a slow push on a close object, a snap zoom and hold, hard cuts on a beat. Scene changes are a hard cut (a new impression) or the peel. No dissolves.

## Motion numbers

- Figures and falling flecks on twos (12 steps a second); knife, camera and light on every frame.
- One cut takes 0.08 to 0.35 s; the knife moves about 500 to 1400 px a second.
- Cuts are 30 to 160 px long; knife 1 to 2 px wide, V-gouge 2 to 8, U-gouge 10 to 22, stabs 3 to 8 radius.
- A new impression: two frames of misregistration, then back to the fixed 3 px.
- The colour floods in about 0.35 s and withdraws over about 0.5 s.

## What breaks it

White marks on white (flecks need black behind them). Hatching on every surface (it turns to fur): light grazes, a few cuts on the lit edge. Grey on grey: black masses on carved white or white on uncut black. Anything fading in. Colour laid over black, where it cannot be seen, or used as decoration. Text over the image. Building shapes inside `draw`.

## Fonts

`"Noto Serif KR"` 700 for captions (falls back to the installed Noto Serif CJK KR).
