# ipad-sketch

A cream drawing canvas seen while someone sketches and explains on a tablet. Grainy graphite goes down first, flat chalky colour comes after, shifted down-right off the line with a ragged edge and sometimes left half done; the whole page is pinched, panned and turned like a sheet under two fingers, and a clean white stylus rides whatever mark is being made. Ported from Lemo-Opuscar `styles/ipad-sketch/demo/index.html` (MIT): the brush, colour blocks, occlusion, grain composite, gesture camera and stylus are cut out of that film file into `engine.js`; the film's page, voice, subtitles and sound events are not here. The style's own document is `STYLE.md` beside this file.

## Engine

| File | What it gives |
|---|---|
| `engine.js` | `init({ x0, y0, w, h, scale, seed })` the page and its buffers (call first in `setup`); `PEN(pts, o, t0, d)` a pencil stroke on layer `light`, `graph` or `coral`; `BLOB(poly, colour, o, t0, d)` an offset colour block coloured back and forth, with `holes`, `cuts`, `stop` (half done) and `replace` (re-register); `OCC(poly, t0)` an object in front clears what is behind; `WRITE(text, x, y, size, o, t0, d)` pencilled lettering; `circleStroke`, `arrow`; `camera(keys)` and `cam(t)`, `toScreen`, `toWorld`; `dyn(t0, t1, draw)` for screen actors such as a colour flood; `frame(g, t)` draws one frame with the stylus; `texts(read, t)` registers finished lettering; `C` the palette; geometry `ell`, `bez`, `spline`, `rotP`, `along` |

Marks are declared once in `setup` with their own start time and duration; `frame(g, t)` replays every mark due by `t` (finished marks are cached for speed only, so any `t` renders the same in any order). A mark with a negative start is already on the page at frame 0. `PEN`, `BLOB` and `arrow` return their end time, so strokes chain; `WRITE` returns the element.

## Words

The demo wrote Caveat and Long Cang glyph by glyph along skeletons (`glyphs.json`), which are not in the clone. Here `WRITE` sets the word in `"Noto Sans CJK KR"`, reveals each glyph left to right as the stylus crosses it, and pushes it through the same paper-grain threshold as the pencil, so it reads as pencilled in graphite. Notes 56 to 70 world units with a short pencil leader to their object, placed in the empty paper beside it; the title about 120 to 130 with a mustard block under it and a coral underline, written last.

## Moves

| Move | The picture | What it says | Built with |
|---|---|---|---|
| line, then colour | a group drawn white, then coloured as a separate pass | something being built up part by part | `PEN` then `BLOB` |
| re-register a block | the line stays, its colour block is wiped and replaced | a state change: raw to done, before to after | `BLOB` with `replace: true` |
| still drawing | a block left half coloured, a construction line left in | live work, not a finished poster | `BLOB` with `stop`, `PEN` on `light` |
| holes as layers | stacked blocks with holes cut show a cross-section | what is inside, layer by layer | `BLOB` with `holes` |
| colour flood | push into a block until it fills the frame, sweep a new colour, shrink it into the next object | one thing becoming the next | camera key `i` then `c`, and a `dyn` actor |
| shatter a block | a block's colour breaks into small offset chips that fly elsewhere, leaving the empty line | splitting, spreading out | `dyn` chips plus `OCC` on the old block |
| magnified match cut | push into a small drawing, cut to a big copy elsewhere on the page, then draw the magnifier | a close look inside one part | camera keys `i` then `c` with matching zoom |
| swatch strip | a row of chips recording each colour a thing has had | a timeline of states, a chart | small `BLOB`s with `WRITE` labels |
| whole page | pinch out to 1x, level, the title written last | the answer, the summary | camera key `g` to `z: 1, r: 0` |

## Camera

Two fingers on the glass: an extreme push (2 to 2.7x) on a line being made, pinch out to reveal, a two-finger turn of a few degrees, pan along the page to the next idea, follow the stylus, a short punch-in (about 0.15 s) on an event, a match cut between a small and a magnified copy, and the whole page at the end. Gestures start quick and settle in 0.7 to 0.9 s; the page sits 1 to 4 degrees off level until the whole-page view. No fades, wipes or hard cuts.

## Motion numbers

- A long line 0.3 to 1.4 s (slow only when close), short strokes 0.03 to 0.1 s, a block 0.05 to 0.45 s.
- Colour offset 5 to 13 units down-right; shadow block one step darker at about 42%.
- Construction lines at 55% opacity, first and fast; outlines next; colour last.
- The stylus lifts in an arc between marks and leaves the frame when the next mark is more than 1.1 s away.
- Buffer scale 1.5 (grain stays clean to about 2.3x); scale 2 for longer, deeper pushes. The starter checks in about 20 s.

## What breaks it

Lines that boil or jitter (that is the sketchnote); colour on top of the line or a perfect fill; grain drawn in screen space; the stylus parked over a note; a device bezel, toolbar or hand; too many drawings on one page; a fade between two places on the same page.

## Fonts

`"Noto Sans CJK KR"` 500 for notes, 700 for the title, through the pencil threshold. The demo's Caveat, Long Cang and LXGW WenKai are not installed and were not downloaded.
