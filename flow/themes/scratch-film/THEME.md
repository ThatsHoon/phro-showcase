# scratch-film

Animation made without a camera: the frame is black emulsion, every bright thing is a line cut through it with a needle, every colour is a transparent dye laid in the cuts, and the whole picture is redrawn with a new tremble fifteen times a second and projected so the cuts glow. Ported from Lemo-Opuscar `styles/scratch-film/demo` (MIT). The demo is four plain scripts that share globals; the marks, the plates, the text cutter and the light pass were cut out of them into one module, `engine.js`. The demo's sea, its animals, its timeline, voice and subtitles are not here. The style's own document is `STYLE.md` beside this file: read §2 (how each mark is made), §3 (one dye per kind of thing) and §9 (what goes wrong) before drawing.

## Engine

| File | What it gives |
|---|---|
| `engine.js` | A frame: `begin(t)` returns `{ g, dn, tq }` (the plate to draw on, the drawing number, the time stepped to 15 a second) and `end(ctx, t)` projects it (halation, dust, corner falloff, flicker, weave, grain). Marks: `scratch(pts, { w, a, col, passes, tail })` the needle line, `dye(pts, { col, w, n, a })` streaky colour along a path, `hatch(poly, col, { gap, ang, a, lw, passes })` zigzag fill, `glow`, `disc`, `fillPoly`, `tipSpark(x, y, dn, r)` the hot point. Paths: `spline`, `partial(pts, u)` (the first share of a path, for a line being cut), `ringPts`, `polyLen`, `MAPF` (draw something in its own units anywhere). Texture: `stars`, `screenSnow`. Words: `txtImg`, `cutText`, `cut(read, id, text, x, y, prog, dn, o)`. Seeds: `rs(seed)`, `rng`, `rr`. Colours `CREAM`, `TEAL`, `BLUE`, `RED`, `YEL`, `GREEN`; maths `lerp`, `seg`, `ss`, `eo`, `ei`, `eio`, `elog`, `h1`; `W`, `H` |

The engine is fixed at 1920x1080 and draws in screen pixels. Before each group of marks call `rs(k + dn)` with its own `k`: the same drawing then always gets the same tremble, and the tremble changes from one drawing to the next. Draw dye first and the cream cuts over it. Use `tq`, not `t`, for everything that moves.

## Words

Words are cut into the dark like any other mark: `cut()` renders the string once as an image with thin skips through it, reveals it left to right behind the hot point, lets it tremble by less than a pixel, and registers it with `read()` when the reveal is complete. Korean and Latin use `"Noto Sans KR"` (`SANS` 700, `HEAVY` 900; `hatch: true` fills heavy letters with diagonal cuts for a title), figures use `"Ubuntu Mono"` (`MONO`). No boxes, outlines or shadows around text.

## Moves

| Move | The picture | It says | Built with |
|---|---|---|---|
| scratch-in | a line or a whole figure appears behind a glowing point that throws chips | this is being made now | `partial` + `scratch`, `tipSpark` at the last point |
| hatching is light | a shape fills with dense zigzag strokes and starts to glow | switched on, done, seen | `hatch` on a polygon that grows, `glow` under it |
| shadow in the light | an uncut shape inside a hatched field, then hatching closes over it | hidden, then gone; exposure | a hatched field, `fillPoly` in black, `hatch` again |
| lights on, one by one | a row of small rings, each blooming in turn with a ray of dye | a sequence, a count, progress | `scratch(ringPts)`, `glow`, `disc`, `dye` |
| one mark to a whole place | one drawn thing shrinks into one of thousands of points in a single pull | this is one of many | `elog` zoom, detail levels swapped by scale, points placed with soft random spread |
| a cut across the frame | the key line of the scene (horizon, road, timeline) cut edge to edge | a start, an end, a divide | `scratch` over a growing run of points |
| dye sweep | colour follows a finished cut along its path | this kind of thing, named by colour | `dye(partial(path, u))` under the line |
| one line, three states | a single cut changes character along its way: tangled, straight, closed | a thing being transformed | three paths joined end to end, one tip |

## Camera

Mostly still while a mark is being cut. Otherwise: one continuous pull from a single mark to a whole place (zoom in log space), travel past a scratched ruler for distance or time, tracking beside a subject with specks streaming past, a view from below into hatched light with the subject as a black shape, a split screen made by cutting a divider. The camera steps on twos like everything else but is eased. A change of shot keeps the subject's place, size and angle; there are no wipes, fades or flashes.

## Motion numbers

- 15 drawings a second at 30 fps; every drawing reseeds the tremble. Grain alone changes every frame.
- Needle line: 2 or 3 passes, width 2 to 6 px for most lines, tremble about 0.7 of the width and never more than 5 px, about 1 % skips.
- Halation: two additive blurred copies, 9 px at 0.4 and 28 px at 0.2. Weave about 1 px. Flicker up to 5 % for one drawing.
- A text reveal takes about 0.3 s. A light blooms in about 0.18 s.
- Anticipation 2 to 4 drawings, a big pose held 4 to 6 drawings.
- Keep blur at 5 px or less on hatching.

## What breaks it

A flat bright fill instead of hatching. A grey ground, or a frame that is mostly light. A clean vector line with no tremble, or a tremble that grows with zoom. Text re-lettered every drawing, or in a box. A dye used for two kinds of thing. Film props as decoration: perforations, frame lines, countdown leaders, long vertical scratches. Stepped bands for large light. Many full figures overlapping. More than a second of empty black with no mark being made.

## Fonts

`"Noto Sans KR"` 700 and 900 for words in any language. `"Ubuntu Mono"` 700 for figures.
