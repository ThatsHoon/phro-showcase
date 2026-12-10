# pop-art

A sixties screen print that tells something. Four plates on paper (red, yellow, blue and a black key), every middle tone a round Ben-Day dot, flat primaries used big, a heavy black line, and plates that sit a little off each other. The dots belong to the paper: go closer and they grow, pull back and they melt into a flat tint. The frame is always one whole print or a wall of prints. Ported from Lemo-Opuscar `styles/pop-art/demo` (MIT): `pop.js` is the demo's `engine/pop.js` unchanged; `slips.js` holds three helpers cut out of the film file. The demo's banana, wall, shots, subtitles, voice and sound are not here. The style's own document is `STYLE.md` beside this file: read §2 (the three layers), §3 (how colours are overprinted) and §9 before drawing.

The print pass is a WebGL2 fragment shader (no three.js). The flow draws in page units, calls `present`, and copies the result into the flow canvas with `drawImage`.

## Engine

| File | What it gives |
|---|---|
| `pop.js` | `createPop(canvas, { W, H })` returns the printer. `begin(cam, { desk })` with `cam = { x, y, zoom, rot }` in page units (`desk: null` for no table colour); `fill(shape, ink)` (opaque, knocks out what is under it); `over(shape, ink)` (adds ink to what is printed); `black(shape)`; `line(shape, width, { taper, tmin, weight, closed })` (a key line, heavier away from the light); `outline`; `shape` (fill and outline); `ribbon(points, width)` (a tapered brush shape to fill); `knock`, `spot`, `shade`, `unblack`; `save`, `restore`, `translate`, `rotate`, `scale`, `clip`; `text(str, x, y, { size, font, weight, fill, outline, shadow, align, rot, read })`; `measure`; `toScreen`; `reads` (boxes of every text drawn with `read`); `present({ cell, off, offMax, mask, age, rough, seed })` prints the frame. Also `T` (ink presets: `red`, `yellow`, `blue`, `white`, `orange`, `green`, `purple`, `sky`, `shadow` ...), `INK`, `rectPts`, `ellipsePts`, `parsePath`, `toPath` |
| `slips.js` | `makeSlips(pop)` returns `screen(fn)` (draw in frame pixels instead of page units), `label(x, y, lines, p, o)` (the paper slip with a black frame and an offset colour block; `p` 0 to 1 prints it in), `printType(str, x, y, o, p)` (a headline: colour lands from an offset, then the key snaps on). `FONT` |

A shape is an SVG path string, a `Path2D` or a list of points. An ink is `{ r, y, b }` densities: 1 is solid, 0.05 to 0.95 is dots, nothing is paper. `cell` is the dot pitch in page units; the dots fade to a flat tint when a cell is under about 3 px on screen, so choose `cell` so that `cell * zoom` is 5 or more wherever dots should be seen.

## Words

Words are printed slips: `label()` inside `screen()`, top-left corner, tilted 2 degrees, one at a time. Korean is `"Noto Sans KR"` 900 in the black key, 100 px or more, on the slip's paper. After drawing, take the last box of `pop.reads` and pass it to `read()`. A slip is printed in over about 0.3 s with its words (never an empty slip first) and is replaced by the next; nothing fades. A word may also be printed on the page beside the subject with `pop.text`, and then the camera or later copies carry it away.

## Moves

| Move | The picture | It says | Built with |
|---|---|---|---|
| dot pull | coin-sized dots; the view pulls back until they are the shading of one print | this is made of units; scale | `begin` with `zoom` from 15 down to 1.5, eased in log space |
| stamped copies | one print stamped again in rings round the first, faster each time, until a wall | many of the same; intake; output | a tile per cell, each with its own stamp time and a scale from 1.12 to 1 |
| plate by plate | the print arrives yellow, red, blue, then the key | assembled from parts; a release | `present({ mask })` and `off` sliding to rest |
| dots as data | a front crosses the prints; behind it the dots grow | spread, load, a rising amount | `over` with a density that depends on distance behind the front |
| card turn | a tile narrows to a line and comes back as another print | a substitution; before and after | `scale(|cos|, 1)` on the tile, new face from the midpoint |
| colour wave | one tile turns to another colourway, then the turn runs across the wall | a change that spreads; variety | a turn time per tile from its ring distance |
| one left different | a wall of copies and a single tile in another colourway | the one that passed, the exception | the same tile drawn with other inks |
| through a letter | the camera goes through the hole of a printed 0 or O into the next print | into a number, a year, a chapter | a counter cut from a type sheet drawn in `screen` |
| mosaic | far back, each tile is one cell of a larger picture | the many add up to one | tile grounds chosen by a point-in-shape test |

## Camera

The camera moves over the page: long eased pulls and pushes with the zoom interpolated in log space, a small rotation that settles, a lateral track along a long print. Pull from dots to one print, from one print to a wall; push into one tile until it fills the frame and turn it. At the key moment one print is at least a third of the frame height. Changes of scene are a stamp, a turn, a push through a shape, a plate-by-plate print. No dissolves, no fades.

## Motion numbers

- A stamp lands in 0.14 s, from scale 1.1 to 1, with the colour plates sliding into register.
- A card turn takes 0.3 s; the new face shows from the midpoint.
- The gap between stamps shrinks as copies multiply (the nth of N stamps at `(n / N) ^ 0.55` of the span).
- A slip prints in 0.3 to 0.5 s.
- Plate offsets of 1 to 2 page units, at most about 7 px on screen; each copy's fill sits a few units off its key line, differently per copy.
- Dot pitch 5.6 page units in the demo; the starter uses 11 because its wall is seen at zoom 0.4 to 0.65.

## What breaks it

Panels, speech balloons or sound words (it becomes a comic). Dots fixed to the screen. Gradients, soft shadows, transparency. A colour on itself with no key line or paper between (red on red). A black fill used for darkness: darkness is red and blue dots growing. A dirty, aged sheet when nothing is meant to be old. More than one slip at a time. An empty sheet waiting for its first plate.

## Fonts

`"Noto Sans KR"` 900 for everything (falls back to the installed Noto Sans CJK KR). The demo's Anton and Archivo Black are not installed; `pop.text` still defaults to Anton, so always pass `font` (the helpers in `slips.js` do).
