# one-line

One ink line on warm white paper, and the pen never leaves it. Whatever is shown (a thing, a place, a step, a graph) is that same line still being drawn; one picture turns into the next because the last stroke of one is the first stroke of the other. Besides ink there is only the paper and the soft shadow of a pen that is never seen. Ported from Lemo-Opuscar `styles/one-line/demo` (MIT): `geom.js`, `paper.js`, `cam.js` and `hands.js` are unchanged, `ink.js` lost its lookups of the film's chapters, `words.js` is cut out of the film's subtitle file; the film's drawing (`face.js`), camera keys, story, voice and sound are not here. The style's own document is `STYLE.md` beside this file: read §2 (ink), §5 (timing), §6 (camera) and §9 (pitfalls) before drawing.

Units are paper units; `BASE` (0.85) is pixels per unit at zoom 1 in a 1920x1080 frame, so zoom 1 shows about 2260 x 1270 units.

## Engine

| File | What it gives |
|---|---|
| `geom.js` | `buildPath(segs)`: samples each segment's SVG path strings by arc length, joins parts and segments with tangent-continuous connectors, gives every point a time (the segment's window `t: [t0, t1]`, slower in turns by `slowK`, `marks` to pin a point to a time, `holds` to stop the pen). `headAt(P, t)`, `posAt(P, head)`. Needs the page's DOM (it measures paths with an SVG element) |
| `ink.js` | `prepare(P)` then `drawLine(g, P, head, M, k)`: the line as a filled shape with pressure from speed, bleed, pooling, tremble and dry-brush breaks; `drawBlots` for the blot where a `hold` stops the pen; `STY` voices or a segment's own `style: { w, a }`; per segment `accent: [f0, f1]`, `tremble`, `dry`, `wobble`; `setAccent([r, g, b])`; `PAPER`, `INK` |
| `paper.js` | `makePaper()`, `drawPaper(g, paper, cam, W, H)`, `makeTooth()`, `drawTooth(...)`, `vignette(g, W, H)`: texture fixed to the paper, moving with the camera |
| `cam.js` | `camAt(P, keys, t, W, H)` from keys `{ t, x, y, z, r, f }` (every key needs all six; `f` 0 is a composed frame, 1 is locked on the nib), `worldToScreen(cam, W, H)` returns `M(x, y)`, `BASE` |
| `hands.js` | `penShadow(g, tipScreen, dir, k, { lift, alpha })`, `handShadow(...)` for a hand that takes the pen |
| `words.js` | `written(g, text, x, y, { size, t0, t, read, id })`: a line of words written on left to right behind a paper halo; `FONTS` for `defineFlow` |

A frame is: `drawPaper`, `drawLine`, `drawTooth`, `vignette`, words, `penShadow`, all from one `cam` and its `M`.

## Words

The demo's handwriting faces are not installed, so words are set in `"Noto Sans KR"` 300, a light face of one stroke weight, in the ink colour at 84 percent, written on with `written`. Place a label on the paper with `M(x, y)` and scale its size by `cam.k` so it stays with the drawing; keep it on empty paper, away from where the line will pass. `written` registers the line once it is fully written.

## Moves

| Move | The picture | It says | Built with |
|---|---|---|---|
| the pen never lifts | one line runs through every stage without a break | this is one continuous thing | one `buildPath` of several segments |
| transformation | the last stroke of one figure goes on to become the next | this turns into that | parts of a segment, joined by the automatic connector |
| the line is time | the stroke gets heavier, shakier or drier along the way | age, strain, a change of mood | `style` per segment, `tremble`, `dry`, `wobble` |
| the stop | the nib halts, ink pools into a sagging blot, then the line goes on | a pause, a doubt, a decision | `holds: [{ f, t, dur }]`, `drawBlots` |
| one accent stretch | a part of the line is in colour, once | the thing that matters | `accent: [f0, f1]`, `setAccent` |
| scale reveal | close views of separate figures, then a pull-back shows them as one picture | it was all one thing | camera keys ending at `z` near 1, `f: 0` |
| line as graph | the line climbs and falls like a chart and still draws things | a series over time | a path whose heights are the data |
| handoff | a second hand's shadow takes the pen and a new, different line begins | passing it on | `handShadow`, a last segment with its own `style` |

## Camera

One continuous move, no cuts: follow the nib (high `f`) for travel, a composed frame (low `f`) for a figure that must read whole, a macro on the nib for a first touch, a hold with a slow push for a stop, a continuous pull-back for the reveal, a few degrees of roll with a loop. Zoom is interpolated in log space by `camAt`; the nib is kept inside the middle of the frame.

## Motion numbers

- The follow point averages the nib from 0.55 s behind to 0.4 s ahead; the nib stays within 72 x 66 percent of the frame.
- Pressure: width x (0.66 + 0.8 exp(-v / 300)); travelling lines 300 to 700 units/s in a film, small details 50 to 150. A 4 second flow runs faster (about 1200) and wants a heavier voice, `{ w: 4.4, a: 0.95 }`.
- Time in turns: `slowK` 1.2 to 3.2 (higher lingers more in corners). A stop lasts 1.5 to 3 s in a film; in a flow it is the turn.
- Width never drops under the width at zoom 1.3, so a wide view keeps its weight. Ink pools under 45 units/s.
- Words: 0.2 s plus 17 ms per character to write.

## What breaks it

A second line or a lifted pen; fills, shading or a second colour; extra connectors that read as marks in the final picture (fix where each segment enters and leaves, not the drawing: a closed figure is entered and left at its odd corners); lines so close that they merge once they have width; a round blot; words where the line will cross; camera keys without `r` (the frame goes blank).

## Fonts

`"Noto Sans KR"` 300 (and 500) for all words. No handwriting or script face is installed.
